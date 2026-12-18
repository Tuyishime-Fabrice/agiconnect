export const recognition = {
  certificateTitle: 'Your certificate is ready',
  certificateBody: (title: string) => `Your certificate for "${title}" is ready to download and share.`,
  notFound: 'We could not find a certificate with this code.',
  revoked: 'This certificate was revoked.',
  cpdTitle: 'Continuing professional development statement',
  certIntro: 'This certifies that',
  certCompleted: (kind: string) => (kind === 'circle' ? 'completed the learning Circle' : kind === 'course' ? 'completed and passed the course' : 'attended'),
  certVerify: (url: string) => `Verify this certificate at ${url}`,
  manualReasonNeeded: 'Give a reason for this manual entry.',
};
