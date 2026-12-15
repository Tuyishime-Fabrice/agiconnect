import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect, notFound } from 'next/navigation';
import type { Me } from './types';

/**
 * The API's internal address: the Vercel service binding (injected at request time, never during the build),
 * `http://api:4000` in docker compose, or the local API. Read on every call, not when the module loads, because
 * a binding is not there at build time. Works with or without a trailing slash.
 */
export function apiUrl(path: string): string {
  const base = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  return new URL(`api${path}`, base.endsWith('/') ? base : `${base}/`).toString();
}

export class ApiError extends Error {
  constructor(public status: number, public body: unknown) {
    super(`API ${status}`);
  }
}

/** Server-side GET against the API, forwarding the visitor's cookies so the answer is personalised. */
export async function api<T>(path: string): Promise<T> {
  const jar = await cookies();
  const res = await fetch(apiUrl(path), {
    headers: { cookie: jar.toString(), accept: 'application/json' },
    cache: 'no-store',
  });
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => null));
  return (await res.json()) as T;
}

/** Like api(), but a 404 shows the not-found page and 401/403 return null. */
export async function apiPage<T>(path: string): Promise<T> {
  try {
    return await api<T>(path);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}

export async function apiOrNull<T>(path: string): Promise<T | null> {
  try {
    return await api<T>(path);
  } catch (e) {
    if (e instanceof ApiError && [401, 403, 404].includes(e.status)) return null;
    throw e;
  }
}

/** The signed-in person, fetched once per request however many components ask. */
export const getMe = cache(async (): Promise<Me | null> => {
  const jar = await cookies();
  if (!jar.get('agi_session')) return null;
  const r = await apiOrNull<{ user: Me | null }>('/auth/me');
  return r?.user ?? null;
});

/** Lite mode: the visitor's own choice (cookie) first, then the account setting. Pages skip large images when on. */
export const getLowData = cache(async (): Promise<boolean> => {
  const pref = (await cookies()).get('agi_lowdata')?.value;
  if (pref) return pref === '1';
  return !!(await getMe())?.lowDataMode;
});

/** Member area guard: signed in, email verified and onboarded. */
export async function requireMember(next: string): Promise<Me> {
  const me = await getMe();
  if (!me) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!me.emailVerified) redirect('/check-email');
  if (!me.onboarded && !next.startsWith('/onboarding')) redirect('/onboarding');
  return me;
}

/** Staff area guard: staff role and a session verified with the authenticator app (SEC-03). */
export async function requireStaff(next: string): Promise<Me> {
  const me = await getMe();
  if (!me) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!me.isStaff) redirect('/home');
  if (!me.totpEnabled) redirect('/me/settings/security?mfa=setup');
  if (!me.mfaVerified) redirect(`/login?next=${encodeURIComponent(next)}&mfa=1`);
  return me;
}

export async function getPillars(): Promise<import('./types').Pillar[]> {
  const res = await fetch(apiUrl('/pillars'), { next: { revalidate: 300 } });
  return res.ok ? res.json() : [];
}
