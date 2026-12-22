import { BadRequestException, ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import type { Request, Response } from 'express';
import { maskPhone, normaliseRwPhone, type RegisterInput } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { SessionService } from '../../common/session.service';
import { RateLimitService } from '../../common/rate-limit.service';
import { AuditService } from '../../common/audit.service';
import { NotificationService } from '../../infra/notifications.service';
import { SettingsService } from '../../common/settings.service';
import { AnalyticsService } from '../../infra/analytics.service';
import { decrypt, encrypt, isStale, randomToken, sha256, sixDigitCode } from '../../common/crypto';
import type { AuthContext } from '../../common/auth.types';
import { StorageService } from '../../infra/storage.service';
import { config } from '../../config';
import { M } from '../../i18n/messages';

const ARGON = { memoryCost: 19456, timeCost: 2, parallelism: 1 }; // OWASP minimum for Argon2id
const COMMON = new Set(['password123', 'qwerty12345', '1234567890', 'password1234', 'iloveyou123', 'rwanda12345', 'kigali12345', 'abcdefghij', 'passwordpassword']);

authenticator.options = { window: 1 };

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionService,
    private readonly rl: RateLimitService,
    private readonly audit: AuditService,
    private readonly notify: NotificationService,
    private readonly settings: SettingsService,
    private readonly analytics: AnalyticsService,
    private readonly storage: StorageService,
  ) {}

  checkPasswordStrength(password: string, email: string) {
    const lower = password.toLowerCase();
    const local = email.split('@')[0].toLowerCase();
    if (COMMON.has(lower) || /^(.)\1+$/.test(password) || (local.length >= 4 && lower.includes(local))) {
      throw new BadRequestException({ title: M.auth.weakPassword, errors: [{ field: 'password', message: M.auth.weakPassword }] });
    }
  }

  hashPassword(p: string) {
    return hash(p, ARGON);
  }

  async register(input: RegisterInput, req: Request, res: Response) {
    await this.rl.enforce(`register:${req.ip}`, 10, 3600);
    this.checkPasswordStrength(input.password, input.email);
    const confirm = await this.settings.get('auth.requireEmailConfirmation');
    const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (existing && !confirm) {
      // Without email confirmation a new account signs in at once, so a neutral answer would hide nothing (A-26).
      throw new ConflictException({ title: M.auth.emailTaken, code: 'email_taken', errors: [{ field: 'email', message: M.auth.emailTaken }] });
    }
    if (existing) {
      // Same response either way so the form does not reveal who has an account (SRS 10.1).
      await this.notify.emailAddress(input.email, M.auth.existingAccountSubject, M.auth.existingAccountBody(config().APP_URL));
      return { status: 'check_email' as const };
    }
    const explorer = await this.prisma.membershipTier.findUnique({ where: { key: 'explorer' } });
    const version = await this.settings.get('privacy.wordingVersion');
    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        passwordHash: await this.hashPassword(input.password),
        // Email confirmation switched off (A-26): the account is usable at once. emailVerifiedAt counts it as an active member.
        emailVerifiedAt: confirm ? null : new Date(),
        profile: { create: { firstName: input.firstName, lastName: input.lastName } },
        consents: {
          create: [
            { purpose: 'terms', version, granted: true },
            { purpose: 'privacy_notice', version, granted: true },
          ],
        },
        memberships: explorer ? { create: { tierId: explorer.id, source: 'signup', startAt: new Date() } } : undefined,
      },
    });
    await this.analytics.track('signup', user.id, { method: 'email', emailConfirmation: confirm });
    if (!confirm) {
      await this.sessions.create(user.id, req, res, { mfaVerified: false });
      return { status: 'signed_in' as const };
    }
    await this.sendVerification(user.id, user.email, input.firstName);
    return { status: 'check_email' as const };
  }

  async sendVerification(userId: string, email: string, firstName: string) {
    const token = randomToken(32);
    await this.prisma.oneTimeToken.create({
      data: { kind: 'email_verify', tokenHash: sha256(token), userId, expiresAt: new Date(Date.now() + 24 * 3600_000) },
    });
    const link = `${config().APP_URL}/verify-email?token=${token}`;
    await this.notify.emailAddress(email, M.auth.verifySubject, M.auth.verifyBody(firstName, link), 'email_verify');
  }

  async resendVerification(auth: AuthContext) {
    await this.rl.enforce(`resend:${auth.userId}`, 3, 3600);
    if (auth.emailVerified) return { ok: true };
    await this.sendVerification(auth.userId, auth.email, auth.firstName);
    return { ok: true };
  }

  async verifyEmail(token: string, req: Request, res: Response) {
    const t = await this.prisma.oneTimeToken.findUnique({ where: { tokenHash: sha256(token) } });
    if (!t || t.kind !== 'email_verify' || t.usedAt || t.expiresAt < new Date() || !t.userId) {
      throw new BadRequestException({ title: M.auth.linkExpired, code: 'token_invalid' });
    }
    await this.prisma.$transaction([
      this.prisma.oneTimeToken.update({ where: { id: t.id }, data: { usedAt: new Date() } }),
      this.prisma.user.update({ where: { id: t.userId }, data: { emailVerifiedAt: new Date() } }),
    ]);
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: t.userId } });
    // A verified link proves control of the inbox; sign in unless this account needs two-factor.
    if (!user.totpEnabledAt) await this.sessions.create(user.id, req, res, { mfaVerified: false });
    await this.analytics.track('email_verified', user.id);
    return { ok: true, signedIn: !user.totpEnabledAt };
  }

  async login(input: { email: string; password: string; totp?: string }, req: Request, res: Response) {
    await this.rl.enforce(`login-ip:${req.ip}`, 30, 900);
    await this.rl.enforce(`login:${input.email}`, 8, 900);
    const user = await this.prisma.user.findUnique({ where: { email: input.email } });
    const ok = user?.passwordHash ? await verify(user.passwordHash, input.password).catch(() => false) : false;
    if (!user || !ok || user.status === 'deleted') {
      if (!user) await hash('timing-equaliser', ARGON); // keep timing similar for unknown emails
      throw new UnauthorizedException({ title: M.auth.badCredentials, code: 'bad_credentials' });
    }
    if (user.status === 'suspended') throw new ForbiddenException({ title: M.auth.suspended, code: 'suspended' });
    let mfa = false;
    if (user.totpEnabledAt && user.totpSecret) {
      if (!input.totp) throw new UnauthorizedException({ title: M.auth.totpRequired, code: 'totp_required' });
      mfa = await this.checkSecondFactor(user.id, user.totpSecret, user.recoveryCodeHashes, input.totp);
      if (!mfa) throw new UnauthorizedException({ title: M.auth.totpWrong, code: 'totp_invalid' });
    }
    if (user.status === 'pending_deletion') {
      // Signing in during the grace period cancels deletion (PRV-S03).
      await this.prisma.user.update({ where: { id: user.id }, data: { status: 'active', deletionRequestedAt: null } });
      await this.prisma.dataSubjectRequest.updateMany({ where: { userId: user.id, type: 'deletion', status: 'open' }, data: { status: 'cancelled', completedAt: new Date(), outcome: 'Cancelled by sign-in' } });
    }
    await this.sessions.create(user.id, req, res, { mfaVerified: mfa });
    if (user.isBreakGlass) {
      await this.audit.log({ actorId: user.id, action: 'break_glass.login', entity: 'user', entityId: user.id, ip: req.ip });
      for (const to of config().ALERT_EMAILS.split(',').map((s) => s.trim()).filter(Boolean)) {
        await this.notify.emailAddress(to, 'Break-glass account used', `The break-glass account signed in at ${new Date().toISOString()}.`);
      }
    }
    await this.analytics.track('login', user.id, { method: 'password' });
    return { ok: true };
  }

  private async checkSecondFactor(userId: string, secretEnc: string, recovery: string[], code: string): Promise<boolean> {
    let ok = false;
    if (/^[0-9]{6}$/.test(code)) {
      // Each code works once: a code seen in the last two minutes is refused (replay protection).
      ok = authenticator.check(code, decrypt(secretEnc)) && (await this.rl.hit(`totp-used:${userId}:${code}`, 1, 120));
    } else {
      const h = sha256(code.toLowerCase());
      if (recovery.includes(h)) {
        await this.prisma.user.update({ where: { id: userId }, data: { recoveryCodeHashes: recovery.filter((r) => r !== h) } });
        await this.audit.log({ actorId: userId, action: 'mfa.recovery_code_used', entity: 'user', entityId: userId });
        ok = true;
      }
    }
    // A secret stored under an older key is moved to the current ENCRYPTION_KEY once its owner proves it works.
    if (ok && isStale(secretEnc)) await this.prisma.user.update({ where: { id: userId }, data: { totpSecret: encrypt(decrypt(secretEnc)) } });
    return ok;
  }

  async logout(auth: AuthContext | undefined, res: Response) {
    if (auth) await this.sessions.revoke(auth.sessionId);
    this.sessions.clearCookies(res);
    return { ok: true };
  }

  async forgotPassword(email: string, req: Request) {
    await this.rl.enforce(`forgot-ip:${req.ip}`, 10, 3600);
    await this.rl.enforce(`forgot:${email}`, 3, 3600);
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user && user.status !== 'deleted') {
      const token = randomToken(32);
      await this.prisma.oneTimeToken.create({
        data: { kind: 'password_reset', tokenHash: sha256(token), userId: user.id, expiresAt: new Date(Date.now() + 3600_000) },
      });
      await this.notify.emailAddress(email, M.auth.resetSubject, M.auth.resetBody(`${config().APP_URL}/reset-password?token=${token}`), 'password_reset');
    }
    return { status: 'check_email' as const };
  }

  async resetPassword(token: string, password: string) {
    const t = await this.prisma.oneTimeToken.findUnique({ where: { tokenHash: sha256(token) } });
    if (!t || t.kind !== 'password_reset' || t.usedAt || t.expiresAt < new Date() || !t.userId) {
      throw new BadRequestException({ title: M.auth.linkExpired, code: 'token_invalid' });
    }
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: t.userId } });
    this.checkPasswordStrength(password, user.email);
    await this.prisma.$transaction([
      this.prisma.oneTimeToken.update({ where: { id: t.id }, data: { usedAt: new Date() } }),
      this.prisma.user.update({ where: { id: user.id }, data: { passwordHash: await this.hashPassword(password), emailVerifiedAt: user.emailVerifiedAt ?? new Date() } }),
    ]);
    await this.sessions.revokeAll(user.id);
    await this.notify.notify(user.id, { category: 'account', type: 'password_changed', title: M.auth.passwordChangedTitle, body: M.auth.passwordChangedBody });
    return { ok: true };
  }

  async changePassword(auth: AuthContext, current: string, next: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: auth.userId } });
    if (user.passwordHash && !(await verify(user.passwordHash, current).catch(() => false))) {
      throw new BadRequestException({ title: M.auth.currentPasswordWrong, errors: [{ field: 'current', message: M.auth.currentPasswordWrong }] });
    }
    this.checkPasswordStrength(next, user.email);
    await this.prisma.user.update({ where: { id: user.id }, data: { passwordHash: await this.hashPassword(next) } });
    await this.sessions.revokeAll(user.id, auth.sessionId);
    await this.notify.notify(user.id, { category: 'account', type: 'password_changed', title: M.auth.passwordChangedTitle, body: M.auth.passwordChangedBody });
    return { ok: true };
  }

  async totpSetup(auth: AuthContext) {
    if (auth.totpEnabled) throw new ConflictException({ title: M.auth.totpAlreadyOn });
    const secret = authenticator.generateSecret();
    await this.prisma.user.update({ where: { id: auth.userId }, data: { totpSecret: encrypt(secret) } });
    const uri = authenticator.keyuri(auth.email, 'AGI Connect', secret);
    return { secret, uri, qr: await QRCode.toDataURL(uri, { margin: 1, width: 220 }) };
  }

  async totpEnable(auth: AuthContext, code: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: auth.userId } });
    if (!user.totpSecret || user.totpEnabledAt) throw new BadRequestException({ title: M.auth.totpStartFirst });
    if (!authenticator.check(code, decrypt(user.totpSecret))) throw new BadRequestException({ title: M.auth.totpWrong, code: 'totp_invalid' });
    const codes = Array.from({ length: 10 }, () => randomToken(8).toLowerCase().replace(/[^a-z0-9]/g, 'x').slice(0, 10));
    await this.prisma.user.update({ where: { id: user.id }, data: { totpEnabledAt: new Date(), recoveryCodeHashes: codes.map(sha256) } });
    await this.prisma.session.update({ where: { id: auth.sessionId }, data: { mfaVerified: true } });
    await this.audit.log({ actorId: user.id, action: 'mfa.enabled', entity: 'user', entityId: user.id });
    return { recoveryCodes: codes };
  }

  async totpVerify(auth: AuthContext, code: string) {
    await this.rl.enforce(`totp:${auth.userId}`, 6, 900);
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: auth.userId } });
    if (!user.totpSecret || !user.totpEnabledAt) throw new BadRequestException({ title: M.auth.totpStartFirst });
    if (!(await this.checkSecondFactor(user.id, user.totpSecret, user.recoveryCodeHashes, code))) {
      throw new BadRequestException({ title: M.auth.totpWrong, code: 'totp_invalid' });
    }
    await this.prisma.session.update({ where: { id: auth.sessionId }, data: { mfaVerified: true } });
    return { ok: true };
  }

  async totpDisable(auth: AuthContext, code: string) {
    if (auth.roles.some((r) => ['opportunities_editor', 'event_coordinator', 'moderator', 'administrator', 'super_admin'].includes(r.role))) {
      throw new ForbiddenException({ title: M.auth.totpStaffRequired });
    }
    await this.totpVerify(auth, code);
    await this.prisma.user.update({ where: { id: auth.userId }, data: { totpEnabledAt: null, totpSecret: null, recoveryCodeHashes: [] } });
    await this.audit.log({ actorId: auth.userId, action: 'mfa.disabled', entity: 'user', entityId: auth.userId });
    return { ok: true };
  }

  async sendPhoneOtp(auth: AuthContext, phoneInput: string) {
    const phone = normaliseRwPhone(phoneInput);
    if (!phone) throw new BadRequestException({ title: M.auth.phoneInvalid, errors: [{ field: 'phone', message: M.auth.phoneInvalid }] });
    await this.rl.enforce(`otp:${auth.userId}`, 3, 3600);
    await this.rl.enforce(`otp-phone:${phone}`, 5, 86400);
    const code = sixDigitCode();
    await this.prisma.phoneOtp.create({ data: { userId: auth.userId, phone, codeHash: sha256(`${phone}:${code}`), expiresAt: new Date(Date.now() + 10 * 60_000) } });
    await this.prisma.outboundMessage.create({
      data: { userId: auth.userId, channel: 'sms', template: 'phone_otp', category: 'account', toAddress: phone, body: M.auth.otpSms(code), urgent: true },
    });
    return { sentTo: maskPhone(phone) };
  }

  async verifyPhoneOtp(auth: AuthContext, phoneInput: string, code: string) {
    const phone = normaliseRwPhone(phoneInput);
    const otp = phone
      ? await this.prisma.phoneOtp.findFirst({ where: { userId: auth.userId, phone, usedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: 'desc' } })
      : null;
    if (!otp || otp.attempts >= 5) throw new BadRequestException({ title: M.auth.otpExpired, code: 'otp_invalid' });
    if (otp.codeHash !== sha256(`${phone}:${code}`)) {
      await this.prisma.phoneOtp.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
      throw new BadRequestException({ title: M.auth.otpWrong, code: 'otp_invalid' });
    }
    await this.prisma.$transaction([
      this.prisma.phoneOtp.update({ where: { id: otp.id }, data: { usedAt: new Date() } }),
      this.prisma.user.update({ where: { id: auth.userId }, data: { phone, phoneVerifiedAt: new Date() } }),
    ]);
    return { ok: true, phone: maskPhone(phone!) };
  }

  async listSessions(auth: AuthContext) {
    const rows = await this.prisma.session.findMany({
      where: { userId: auth.userId, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { lastSeenAt: 'desc' },
    });
    return rows.map((s) => ({ id: s.id, userAgent: s.userAgent, lastSeenAt: s.lastSeenAt, createdAt: s.createdAt, current: s.id === auth.sessionId }));
  }

  async revokeSession(auth: AuthContext, id: string) {
    await this.prisma.session.updateMany({ where: { id, userId: auth.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    return { ok: true };
  }

  async me(auth: AuthContext | undefined) {
    if (!auth) return { user: null };
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: auth.userId }, include: { profile: true } });
    const photoUrl = u.profile?.photoKey ? await this.storage.signedUrl(u.profile.photoKey, 3600) : null;
    return {
      user: {
        id: u.id,
        email: u.email,
        emailVerified: auth.emailVerified,
        phone: u.phone ? maskPhone(u.phone) : null,
        phoneVerified: auth.phoneVerified,
        firstName: u.profile?.firstName ?? '',
        lastName: u.profile?.lastName ?? '',
        photoUrl,
        onboarded: auth.onboarded,
        roles: auth.roles,
        permissions: [...auth.permissions],
        entitlements: [...auth.entitlements],
        tierKey: auth.tierKey,
        isPaid: auth.isPaid,
        totpEnabled: auth.totpEnabled,
        mfaVerified: auth.mfaVerified,
        isStaff: auth.permissions.has('admin.access'),
        lowDataMode: u.profile?.lowDataMode ?? null,
        status: u.status,
      },
    };
  }
}
