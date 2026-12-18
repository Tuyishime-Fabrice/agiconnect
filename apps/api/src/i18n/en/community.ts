export const library = {
  notFound: 'Resource not found.',
  locked: 'This resource is part of a paid membership.',
  signInNeeded: 'Sign in with a free account to open this resource.',
};

export const people = {
  notFound: 'This member is not available.',
  notOpen: 'This member is not taking introduction requests right now.',
  selfIntro: 'You cannot request an introduction to yourself.',
  pendingExists: 'You already have a request waiting with this member.',
  tooManyPending: (n: number) => `You have ${n} requests waiting for an answer. Wait for some replies before sending more.`,
  tooManyMonth: (n: number) => `You have reached ${n} introduction requests this month.`,
  requestTitle: (name: string) => `${name} would like to connect`,
  requestBody: (reason: string, note: string) => `Reason: ${reason}. "${note}"`,
  acceptedTitle: (name: string) => `${name} accepted your introduction request`,
  acceptedBody: (how: string) => `You can now reach them: ${how}. Please be respectful of their time.`,
  declinedTitle: 'An introduction request was not accepted',
  declinedBody: 'The member is not available for this request right now. This is normal; try another member.',
  blocked: 'Blocked. This member can no longer see you or contact you.',
  mentorFull: 'This mentor has no more space for new requests this month. Try another mentor, or ask again next month.',
  reasons: {
    career_advice: 'Career advice',
    mentoring: 'Mentoring',
    collaboration: 'Collaboration',
    hiring: 'Hiring',
    research: 'Research',
    learn_about_role: 'Learn about their role',
  } as Record<string, string>,
};

export const circles = {
  notFound: 'Circle not found.',
  notOpen: 'This Circle is not taking new members.',
  already: 'You are already in this Circle.',
  joinedTitle: (t: string) => `You joined ${t}`,
  joinedBody: 'Welcome. The lead will share the schedule and the group link.',
  appliedTitle: (t: string) => `Application received: ${t}`,
  appliedBody: 'The lead will review applications and reply soon.',
  waitlistedTitle: (t: string) => `Waiting list: ${t}`,
  approvedTitle: (t: string) => `You are in: ${t}`,
  approvedBody: 'Your application was accepted. Welcome to the Circle.',
  declinedTitle: (t: string) => `Application not accepted: ${t}`,
  declinedBody: 'The Circle is full for this round. Look out for the next cohort.',
  completedTitle: (t: string) => `You completed ${t}`,
  completedBody: 'Congratulations. Your certificate and CPD hours are on your profile.',
  notLead: 'Only the Circle lead or event staff can do this.',
  datesInvalid: 'The end date must be after the start date.',
};
