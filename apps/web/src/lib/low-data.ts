import { cookies } from 'next/headers';
import type { Me } from './types';

/** Lite (low-data) mode: the visitor's cookie, else the member's saved preference. */
export async function isLowData(me: Me | null): Promise<boolean> {
  const pref = (await cookies()).get('agi_lowdata')?.value;
  return pref ? pref === '1' : !!me?.lowDataMode;
}
