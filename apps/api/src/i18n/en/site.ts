const TOPIC: Record<string, string> = { jobs: 'jobs', webinars: 'webinars', hackathons: 'hackathons', courses: 'courses' };
const list = (xs: string[]) => {
  const n = xs.map((x) => TOPIC[x] ?? x);
  return n.length < 2 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
};

export const site = {
  newsletter: {
    consentText: (topics: string[]) => `I agree to receive the AGI Community newsletter about ${list(topics)} by email. I can unsubscribe at any time with one click.`,
    confirmSubject: 'Please confirm your AGI Community newsletter sign-up',
    confirmBody: (confirmUrl: string, unsubscribeUrl: string, topics: string[]) =>
      `Hello,\n\nYou asked to receive the AGI Community newsletter about ${list(topics)}.\n\nTo confirm, open this link (it works for 7 days):\n${confirmUrl}\n\nIf you did not ask for this, ignore this email and you will not hear from us.\n\nUnsubscribe at any time: ${unsubscribeUrl}\n\nAGI Community, African Growth Insight Ltd., Kigali`,
    tooMany: 'Too many sign-ups from this connection. Please try again in an hour.',
    badLink: 'This link has expired or was already used. Please sign up again.',
  },
};
