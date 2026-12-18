export const sessions = {
  notIncluded: 'One-to-one sessions are part of the Member and Professional plans.',
  limitReached: (n: number) => `You have used all ${n} sessions for this month. Your allowance starts again on the 1st.`,
  requestedTitle: 'We have your session request',
  requestedBody: 'A member of our team will reply within two working days with a time that suits you.',
  updateTitle: (status: string) =>
    ({ scheduled: 'Your session is booked', completed: 'Thank you for your session', declined: 'About your session request', cancelled: 'Your session was cancelled' })[status] ?? 'Your session was updated',
  scheduledBody: (when: string, url: string | null) => `Your session is on ${when}.${url ? ` Join here: ${url}` : ''}`,
  completedBody: 'We hope it helped. You can request another session from your dashboard.',
  closedBody: (reason: string) => `${reason} This request does not count towards your monthly sessions.`,
};
