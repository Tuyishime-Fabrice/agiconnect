import type { Entitlement, Permission, Role } from '@agi/shared';

export interface AuthContext {
  userId: string;
  email: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  status: string;
  roles: { role: Role; scopeType: string | null; scopeId: string | null }[];
  permissions: Set<Permission>;
  entitlements: Set<Entitlement>;
  tierKey: string;
  isPaid: boolean;
  sessionId: string;
  mfaVerified: boolean;
  totpEnabled: boolean;
  isBreakGlass: boolean;
  firstName: string;
  onboarded: boolean;
}

declare module 'express' {
  interface Request {
    auth?: AuthContext;
    id?: string;
    rawBody?: Buffer;
  }
}
