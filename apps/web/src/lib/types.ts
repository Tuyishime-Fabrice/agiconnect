export interface Me {
  id: string;
  email: string;
  emailVerified: boolean;
  phone: string | null;
  phoneVerified: boolean;
  firstName: string;
  lastName: string;
  photoUrl: string | null;
  onboarded: boolean;
  roles: string[];
  permissions: string[];
  entitlements: string[];
  tierKey: string;
  isPaid: boolean;
  totpEnabled: boolean;
  mfaVerified: boolean;
  isStaff: boolean;
  lowDataMode: boolean | null;
  status: string;
}

export interface Pillar {
  id: string;
  slug: string;
  name: string;
  description: string;
  colour: string;
  icon: string;
  kind: string;
}

export interface Problem {
  status: number;
  title: string;
  detail?: string;
  code?: string;
  errors?: { field: string; message: string }[];
}

export interface Paged<T> {
  items: T[];
  total?: number;
  page?: number;
  pageSize?: number;
}

export interface OpportunityCard {
  id: string;
  slug: string;
  title: string;
  organisationName: string;
  type: string;
  pillarIds: string[];
  level: string;
  locationText: string | null;
  remote: boolean;
  country: string | null;
  deadline: string | null;
  rolling: boolean;
  verifiedAt: string | null;
  sourceTrustLevel: number;
  saved?: boolean;
  reason?: string;
}

export interface EventCard {
  id: string;
  slug: string;
  title: string;
  summary?: string;
  type: string;
  pillarIds?: string[];
  startsAt: string;
  endsAt?: string;
  venue: string | null;
  audience?: string;
  priceRwf: number;
  cpdMinutes?: number;
  seatsLeft?: number | null;
  myStatus?: string | null;
  reason?: string;
}

export interface PaymentView {
  id: string;
  status: 'pending' | 'successful' | 'failed' | 'expired' | 'refunded' | 'partially_refunded';
  purpose: string;
  amountRwf: number;
  listPriceRwf: number;
  discountRwf: number;
  creditRwf: number;
  method: string;
  checkoutUrl: string | null;
  failureCode: string | null;
  failureReason: string | null;
  expiresAt: string;
  paidAt: string | null;
  receiptNumber: string | null;
  eventId: string | null;
  tierId: string | null;
  instructions?: string;
}

export interface Person {
  id: string;
  name: string;
  headline: string | null;
  jobTitle: string | null;
  organisation: string | null;
  country: string | null;
  city: string | null;
  pillarIds: string[];
  skills: string[];
  openToIntros: boolean;
  introTopics: string[];
  mentor: boolean;
  photoUrl: string | null;
}

export interface EventDetail {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  type: string;
  pillarIds: string[];
  startsAt: string;
  endsAt: string;
  venue: string | null;
  audience: string;
  priceRwf: number;
  cpdMinutes: number;
  status: string;
  coverUrl: string | null;
  capacity: number | null;
  seatsLeft: number | null;
  canRegister: boolean;
  registerBlockedReason: string | null;
  myRegistration: { id: string; status: string; checkedInAt: string | null; feedbackAt: string | null } | null;
  joinUrl: string | null;
  joinLinkFrom: string | null;
  recordingUrl: string | null;
  slidesUrl: string | null;
  materialsLocked: boolean;
  speakers: { name: string; title: string | null; bio: string | null }[];
}

export interface ResourceCard {
  id: string;
  slug: string;
  title: string;
  type: string;
  summary: string;
  authors: string[];
  pillarIds: string[];
  tags: string[];
  accessLevel: string;
  licence: string | null;
  publishedOn: string | null;
  hasFile: boolean;
  hasAudio: boolean;
  isLink: boolean;
  access: 'ok' | 'sign_in' | 'upgrade';
}
