import { Injectable } from '@nestjs/common';
import type { Request, Response } from 'express';
import { permissionsFor, STAFF_ROLES, type Entitlement, type Role } from '@agi/shared';
import { PrismaService } from './prisma.service';
import { SettingsService } from './settings.service';
import { config } from '../config';
import { hmac, ipHash, randomToken, safeEqual, sha256 } from './crypto';
import type { AuthContext } from './auth.types';

export const SESSION_COOKIE = 'agi_session';
export const CSRF_COOKIE = 'agi_csrf';
const MEMBER_IDLE_MS = 30 * 24 * 3600_000; // IAM-08: 30 days of inactivity
const STAFF_IDLE_MS = 12 * 3600_000; // IAM-08: 12 hours for admins

export function newCsrfToken() {
  const r = randomToken(18);
  return `${r}.${hmac('csrf:' + r)}`;
}

export function validCsrf(cookie?: string, header?: string): boolean {
  if (!cookie || !header || !safeEqual(cookie, header)) return false;
  const [r, sig] = cookie.split('.');
  return !!r && !!sig && safeEqual(sig, hmac('csrf:' + r));
}

/**
 * With COOKIE_DOMAIN (for example .growthinsightafrica.com), sign-in is shared by www and the AGI Learn subdomain.
 * Cookies set before that, without a domain, are cleared at the same time so the browser never holds two copies.
 */
export function cookieDomain(): { domain?: string } {
  const d = config().COOKIE_DOMAIN;
  return d ? { domain: d } : {};
}

function clearHostOnly(res: Response, name: string) {
  if (config().COOKIE_DOMAIN) res.clearCookie(name, { path: '/' });
}

export function setCsrfCookie(res: Response, token = newCsrfToken()) {
  clearHostOnly(res, CSRF_COOKIE);
  res.cookie(CSRF_COOKIE, token, { httpOnly: false, secure: config().COOKIE_SECURE, sameSite: 'lax', path: '/', ...cookieDomain() });
  return token;
}

@Injectable()
export class SessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
  ) {}

  async isStaff(userId: string): Promise<boolean> {
    const roles = await this.prisma.userRole.findMany({ where: { userId } });
    return roles.some((r) => STAFF_ROLES.includes(r.role as Role));
  }

  async create(userId: string, req: Request, res: Response, opts: { mfaVerified: boolean }) {
    const token = randomToken(32);
    const isStaff = await this.isStaff(userId);
    const idle = isStaff ? STAFF_IDLE_MS : MEMBER_IDLE_MS;
    await this.prisma.session.create({
      data: {
        userId,
        tokenHash: sha256(token),
        userAgent: (req.headers['user-agent'] ?? '').slice(0, 200),
        ipHash: ipHash(req.ip),
        mfaVerified: opts.mfaVerified,
        isStaff,
        expiresAt: new Date(Date.now() + idle),
      },
    });
    await this.prisma.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } });
    clearHostOnly(res, SESSION_COOKIE);
    res.cookie(SESSION_COOKIE, token, {
      ...cookieDomain(),
      httpOnly: true,
      secure: config().COOKIE_SECURE,
      sameSite: 'lax',
      path: '/',
      maxAge: idle,
    });
    setCsrfCookie(res); // rotate on sign-in
    return token;
  }

  clearCookies(res: Response) {
    clearHostOnly(res, SESSION_COOKIE);
    res.clearCookie(SESSION_COOKIE, { path: '/', ...cookieDomain() });
    setCsrfCookie(res);
  }

  async revoke(sessionId: string) {
    await this.prisma.session.updateMany({ where: { id: sessionId, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  async revokeAll(userId: string, exceptSessionId?: string) {
    await this.prisma.session.updateMany({
      where: { userId, revokedAt: null, ...(exceptSessionId ? { NOT: { id: exceptSessionId } } : {}) },
      data: { revokedAt: new Date() },
    });
  }

  async resolve(token: string): Promise<AuthContext | null> {
    const s = await this.prisma.session.findUnique({ where: { tokenHash: sha256(token) } });
    if (!s || s.revokedAt || s.expiresAt < new Date()) return null;
    const user = await this.prisma.user.findUnique({
      where: { id: s.userId },
      include: { roles: true, profile: true },
    });
    if (!user || user.status === 'deleted') return null;
    const idle = s.isStaff ? STAFF_IDLE_MS : MEMBER_IDLE_MS;
    if (Date.now() - s.lastSeenAt.getTime() > 60_000) {
      await this.prisma.session.update({ where: { id: s.id }, data: { lastSeenAt: new Date(), expiresAt: new Date(Date.now() + idle) } });
    }
    const { entitlements, tierKey, isPaid } = await this.entitlementsFor(user.id);
    const roles = user.roles.map((r) => ({ role: r.role as Role, scopeType: r.scopeType, scopeId: r.scopeId }));
    // Scoped roles grant their permissions only within scope; global permission checks use unscoped roles.
    const globalRoles = roles.filter((r) => !r.scopeId).map((r) => r.role);
    if (roles.some((r) => r.role === 'pillar_lead')) globalRoles.push('pillar_lead');
    return {
      userId: user.id,
      email: user.email,
      // While email confirmation is switched off (A-26), unconfirmed accounts can use the platform too.
      emailVerified: !!user.emailVerifiedAt || !(await this.settings.get('auth.requireEmailConfirmation')),
      phoneVerified: !!user.phoneVerifiedAt,
      status: user.status,
      roles,
      permissions: permissionsFor(globalRoles),
      entitlements,
      tierKey,
      isPaid,
      sessionId: s.id,
      mfaVerified: s.mfaVerified,
      totpEnabled: !!user.totpEnabledAt,
      isBreakGlass: user.isBreakGlass,
      firstName: user.profile?.firstName ?? '',
      onboarded: !!user.profile?.onboardingCompletedAt,
    };
  }

  async entitlementsFor(userId: string): Promise<{ entitlements: Set<Entitlement>; tierKey: string; isPaid: boolean }> {
    const now = new Date();
    const ms = await this.prisma.membership.findMany({
      where: { userId, status: 'active', startAt: { lte: now }, OR: [{ endAt: null }, { endAt: { gt: now } }] },
    });
    const tiers = ms.length
      ? await this.prisma.membershipTier.findMany({ where: { id: { in: ms.map((m) => m.tierId) } } })
      : [];
    const ent = new Set<Entitlement>();
    let best = { key: 'explorer', order: -1 };
    let isPaid = false;
    for (const t of tiers) {
      for (const e of t.entitlements) ent.add(e as Entitlement);
      if (!t.isFree) isPaid = true;
      if (t.order > best.order) best = { key: t.key, order: t.order };
    }
    return { entitlements: ent, tierKey: best.key, isPaid };
  }
}
