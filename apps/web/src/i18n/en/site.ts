// Strings for site content managed from the admin area: team, partners on About, FAQ, newsletter and numbers.

const TOPICS = { jobs: 'Jobs', webinars: 'Webinars', hackathons: 'Hackathons', courses: 'Courses' } as const;
const topicWords = { jobs: 'jobs', webinars: 'webinars', hackathons: 'hackathons', courses: 'courses' } as const;
const list = (xs: string[]) => {
  const n = xs.map((x) => topicWords[x as keyof typeof topicWords] ?? x);
  return n.length < 2 ? (n[0] ?? 'the topics you choose') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
};

export const site = {
  team: {
    eyebrow: 'Our team',
    title: 'The people behind AGI Community',
    highlight: 'behind',
  },
  partners: {
    eyebrow: 'Partners',
    title: 'Organisations working with us',
    highlight: 'working with us',
    soonTitle: 'Partner logos coming soon',
    soonBody: 'We show a partner’s logo only after they agree to it. Want your organisation to work with us?',
    soonAction: 'Talk to us about partnering',
  },
  faq: {
    eyebrow: 'Good to know',
    title: 'Questions people ask',
    highlight: 'ask',
    more: 'Still have a question?',
    contact: 'Contact us',
  },
  newsletter: {
    eyebrow: 'Newsletter',
    title: 'Hear about new openings first',
    highlight: 'first',
    body: 'One short email when there is something worth your time. Choose what you want to hear about.',
    footerTitle: 'Get the newsletter',
    email: 'Email address',
    topicsLabel: 'What would you like to hear about?',
    topics: TOPICS,
    topicsError: 'Choose at least one topic.',
    consent: (topics: string[]) => `I agree to receive the AGI Community newsletter about ${list(topics)} by email. I can unsubscribe at any time with one click.`,
    consentError: 'Please tick the box to agree before signing up.',
    privacy: 'How we use your email',
    submit: 'Sign up',
    sentTitle: 'Check your inbox',
    sent: 'If this address is new to us, we have sent a link to confirm your sign-up. It works for 7 days.',
    confirmTitle: 'Confirm your newsletter sign-up',
    confirmBody: 'Press the button to confirm that you want to receive the AGI Community newsletter.',
    confirmButton: 'Confirm my sign-up',
    confirmed: 'You are signed up. Thank you. Every email has a one-click unsubscribe link.',
    unsubscribeTitle: 'Unsubscribe from the newsletter',
    unsubscribeBody: 'Press the button and we will stop sending you the newsletter straight away.',
    unsubscribeButton: 'Unsubscribe',
    unsubscribed: 'You are unsubscribed. We will not send you the newsletter again.',
    missingToken: 'This link is incomplete. Open the link from your email again.',
    backHome: 'Back to the home page',
  },
  numbers: {
    eyebrow: 'In numbers',
    title: 'A growing community',
    highlight: 'growing',
    members: 'Members',
    events: 'Events held',
    partners: 'Partners',
  },
};
