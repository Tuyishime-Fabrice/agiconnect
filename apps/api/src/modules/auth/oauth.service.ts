import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { PrismaService } from '../../common/prisma.service';
import { SessionService } from '../../common/session.service';
import { SettingsService } from '../../common/settings.service';
import { AnalyticsService } from '../../infra/analytics.service';
import { randomToken, sha256 } from '../../common/crypto';
import { config } from '../../config';
import { M } from '../../i18n/messages';

interface ProviderDef {
  authUrl: string;
  tokenUrl: string;
  userInfoUrl: string;
  clientId?: string;
  clientSecret?: string;
}

function providers(): Record<string, ProviderDef> {
  const c = config();
  return {
    google: {
      authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenUrl: 'https://oauth2.googleapis.com/token',
      userInfoUrl: 'https://openidconnect.googleapis.com/v1/userinfo',
      clientId: c.GOOGLE_CLIENT_ID,
      clientSecret: c.GOOGLE_CLIENT_SECRET,
    },
    linkedin: {
      authUrl: 'https://www.linkedin.com/oauth/v2/authorization',
      tokenUrl: 'https://www.linkedin.com/oauth/v2/accessToken',
      userInfoUrl: 'https://api.linkedin.com/v2/userinfo',
      clientId: c.LINKEDIN_CLIENT_ID,
      clientSecret: c.LINKEDIN_CLIENT_SECRET,
    },
  };
}

/** Google and LinkedIn sign-in with OpenID Connect (IAM-02). Only verified emails are accepted. */
@Injectable()
export class OAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionService,
    private readonly settings: SettingsService,
    private readonly analytics: AnalyticsService,
  ) {}

  enabled(): string[] {
    return Object.entries(providers())
      .filter(([, p]) => p.clientId && p.clientSecret)
      .map(([k]) => k);
  }

  private def(name: string): ProviderDef {
    const p = providers()[name];
    if (!p || !p.clientId || !p.clientSecret) throw new NotFoundException({ title: M.auth.oauthNotConfigured });
    return p;
  }

  private redirectUri(name: string) {
    return `${config().API_PUBLIC_URL}/api/auth/oauth/${name}/callback`;
  }

  async start(name: string, next: string | undefined) {
    const p = this.def(name);
    const state = randomToken(24);
    const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/home';
    await this.prisma.oneTimeToken.create({
      data: { kind: 'oauth_state', tokenHash: sha256(state), meta: { provider: name, next: safeNext }, expiresAt: new Date(Date.now() + 10 * 60_000) },
    });
    const u = new URL(p.authUrl);
    u.searchParams.set('client_id', p.clientId!);
    u.searchParams.set('redirect_uri', this.redirectUri(name));
    u.searchParams.set('response_type', 'code');
    u.searchParams.set('scope', 'openid email profile');
    u.searchParams.set('state', state);
    return u.toString();
  }

  async callback(name: string, code: string | undefined, state: string | undefined, req: Request, res: Response): Promise<string> {
    const p = this.def(name);
    const app = config().APP_URL;
    if (!code || !state) return `${app}/login?error=oauth`;
    const st = await this.prisma.oneTimeToken.findUnique({ where: { tokenHash: sha256(state) } });
    const meta = st?.meta as { provider?: string; next?: string } | null;
    if (!st || st.kind !== 'oauth_state' || st.usedAt || st.expiresAt < new Date() || meta?.provider !== name) return `${app}/login?error=oauth`;
    await this.prisma.oneTimeToken.update({ where: { id: st.id }, data: { usedAt: new Date() } });

    const tokenRes = await fetch(p.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: this.redirectUri(name),
        client_id: p.clientId!,
        client_secret: p.clientSecret!,
      }),
    });
    if (!tokenRes.ok) return `${app}/login?error=oauth`;
    const tok = (await tokenRes.json()) as { access_token?: string };
    const infoRes = await fetch(p.userInfoUrl, { headers: { Authorization: `Bearer ${tok.access_token}` } });
    if (!infoRes.ok) return `${app}/login?error=oauth`;
    const info = (await infoRes.json()) as { sub: string; email?: string; email_verified?: boolean | string; given_name?: string; family_name?: string; name?: string };
    const verified = info.email_verified === true || info.email_verified === 'true';
    if (!info.email || !verified) return `${app}/login?error=oauth_unverified`;
    const email = info.email.toLowerCase();

    let identity = await this.prisma.authIdentity.findUnique({ where: { provider_providerUserId: { provider: name, providerUserId: info.sub } } });
    let userId = identity?.userId;
    let isNew = false;
    if (!userId) {
      const existing = await this.prisma.user.findUnique({ where: { email } });
      if (existing) userId = existing.id;
      else {
        const explorer = await this.prisma.membershipTier.findUnique({ where: { key: 'explorer' } });
        const version = await this.settings.get('privacy.wordingVersion');
        const [first, ...rest] = (info.name ?? email.split('@')[0]).split(' ');
        const u = await this.prisma.user.create({
          data: {
            email,
            emailVerifiedAt: new Date(),
            profile: { create: { firstName: info.given_name ?? first, lastName: info.family_name ?? (rest.join(' ') || '') } },
            consents: { create: [{ purpose: 'terms', version, granted: true }, { purpose: 'privacy_notice', version, granted: true }] },
            memberships: explorer ? { create: { tierId: explorer.id, source: 'signup', startAt: new Date() } } : undefined,
          },
        });
        userId = u.id;
        isNew = true;
        await this.analytics.track('signup', u.id, { method: name });
      }
      identity = await this.prisma.authIdentity.create({ data: { userId, provider: name, providerUserId: info.sub } });
    }
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.status === 'suspended' || user.status === 'deleted') return `${app}/login?error=suspended`;
    if (!user.emailVerifiedAt) await this.prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } });
    if (user.totpEnabledAt) {
      // Accounts with two-factor finish signing in with their code.
      return `${app}/login?error=use_password_with_code`;
    }
    await this.sessions.create(user.id, req, res, { mfaVerified: false });
    return `${app}${isNew ? '/onboarding' : meta?.next ?? '/home'}`;
  }

  assertProvider(name: string) {
    if (!['google', 'linkedin'].includes(name)) throw new BadRequestException({ title: M.auth.oauthNotConfigured });
  }
}
