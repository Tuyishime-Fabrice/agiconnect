import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { Entitlement, Permission } from '@agi/shared';
import { SessionService, SESSION_COOKIE, CSRF_COOKIE, validCsrf } from './session.service';
import {
  ALLOW_UNVERIFIED_KEY,
  ENTITLEMENT_KEY,
  OPTIONAL_AUTH_KEY,
  PERMS_KEY,
  PERMS_ANY_KEY,
  PUBLIC_KEY,
  SKIP_CSRF_KEY,
} from './decorators';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Central authorisation layer (SRS 10.1): deny by default, CSRF on every state-changing request,
 * permissions checked server-side for every request (IAM-07), two-factor for staff (IAM-06).
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionService,
  ) {}

  private meta<T>(key: string, ctx: ExecutionContext): T | undefined {
    return this.reflector.getAllAndOverride<T>(key, [ctx.getHandler(), ctx.getClass()]);
  }

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<Request>();
    const token = req.cookies?.[SESSION_COOKIE];
    if (token) req.auth = (await this.sessions.resolve(token)) ?? undefined;

    if (!SAFE.has(req.method) && !this.meta<boolean>(SKIP_CSRF_KEY, ctx)) {
      if (!validCsrf(req.cookies?.[CSRF_COOKIE], req.headers['x-csrf-token'] as string | undefined)) {
        throw new ForbiddenException({ title: 'Your session check failed. Refresh the page and try again.', code: 'csrf' });
      }
    }

    if (this.meta<boolean>(PUBLIC_KEY, ctx) || this.meta<boolean>(OPTIONAL_AUTH_KEY, ctx)) return true;

    const auth = req.auth;
    if (!auth) throw new UnauthorizedException({ title: 'Please sign in to continue.', code: 'unauthenticated' });
    if (auth.status === 'suspended') throw new ForbiddenException({ title: 'This account is suspended.', code: 'suspended' });
    if (!auth.emailVerified && !this.meta<boolean>(ALLOW_UNVERIFIED_KEY, ctx)) {
      throw new ForbiddenException({ title: 'Please verify your email address first.', code: 'email_unverified' });
    }

    const perms = this.meta<Permission[]>(PERMS_KEY, ctx);
    const any = this.meta<Permission[]>(PERMS_ANY_KEY, ctx);
    if (perms?.length || any?.length) {
      for (const p of perms ?? []) {
        if (!auth.permissions.has(p)) throw new ForbiddenException({ title: 'You do not have access to this.', code: 'forbidden' });
      }
      if (any?.length && !any.some((p) => auth.permissions.has(p))) throw new ForbiddenException({ title: 'You do not have access to this.', code: 'forbidden' });
      if (!auth.totpEnabled || !auth.mfaVerified) {
        throw new ForbiddenException({ title: 'Set up and use two-factor authentication to open the admin area.', code: 'mfa_required' });
      }
    }

    const ent = this.meta<Entitlement>(ENTITLEMENT_KEY, ctx);
    if (ent && !auth.entitlements.has(ent)) {
      throw new ForbiddenException({ title: 'This is part of a paid membership.', code: 'upgrade_required' });
    }
    return true;
  }
}
