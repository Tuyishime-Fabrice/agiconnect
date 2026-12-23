import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Entitlement, Permission } from '@agi/shared';
import type { Request } from 'express';
import type { AuthContext } from './auth.types';

export const PUBLIC_KEY = 'agi:public';
export const OPTIONAL_AUTH_KEY = 'agi:optional';
export const ALLOW_UNVERIFIED_KEY = 'agi:unverified';
export const PERMS_KEY = 'agi:perms';
export const PERMS_ANY_KEY = 'agi:perms-any';
export const ENTITLEMENT_KEY = 'agi:entitlement';
export const SKIP_CSRF_KEY = 'agi:skipcsrf';

/** No session needed. */
export const Public = () => SetMetadata(PUBLIC_KEY, true);
/** Session is read if present but not required. */
export const OptionalAuth = () => SetMetadata(OPTIONAL_AUTH_KEY, true);
/** Signed-in users whose email is not verified yet may call this route. */
export const AllowUnverified = () => SetMetadata(ALLOW_UNVERIFIED_KEY, true);
/** Requires every listed permission, and a staff session that passed two-factor (IAM-06). */
export const Perm = (...perms: Permission[]) => SetMetadata(PERMS_KEY, perms);
/** Requires at least one of the listed permissions, and two-factor like Perm. The handler then checks the object itself (for example an instructor's own course). */
export const PermAny = (...perms: Permission[]) => SetMetadata(PERMS_ANY_KEY, perms);
/** Requires a tier entitlement (for example directory.search). */
export const Entitled = (e: Entitlement) => SetMetadata(ENTITLEMENT_KEY, e);
/** For signed webhooks only. */
export const SkipCsrf = () => SetMetadata(SKIP_CSRF_KEY, true);

export const Auth = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthContext => {
  return ctx.switchToHttp().getRequest<Request>().auth as AuthContext;
});

export const MaybeAuth = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthContext | undefined => {
  return ctx.switchToHttp().getRequest<Request>().auth;
});

export const ClientIp = createParamDecorator((_: unknown, ctx: ExecutionContext): string | undefined => {
  const req = ctx.switchToHttp().getRequest<Request>();
  return req.ip;
});
