import { common, nav, labels } from './en/common';
import { pub } from './en/public';
import { auth } from './en/auth';
import { member } from './en/member';
import { admin } from './en/admin';
import { site } from './en/site';
import { listings } from './en/listings';
import { benefits } from './en/benefits';
import { community } from './en/community';
import { learn } from './en/learn';

// All interface strings live here so French and Kinyarwanda can be added in R2 without touching components.
export const t = { common, nav, labels, pub, auth, member, admin, site, listings, benefits, community, learn };
export type Messages = typeof t;
