export const stories = {
  notFound: 'Story not found.',
  // Shown next to the consent box and stored with the story, so we can show what the member agreed to.
  consentText:
    'I agree that AGI Community may publish this story, my name, my role and (if I chose it) my profile photo on its website and share it on social media. I can withdraw my agreement at any time from my account, and the story will be taken down.',
  tooMany: 'You already have stories waiting for review. We will reply to those first.',
  noConsent: 'This story cannot be published without the person’s consent.',
  publishedTitle: 'Your story is live',
  publishedBody: 'Thank you for sharing it. You can take it down at any time from your account.',
  rejectedTitle: 'About the story you sent',
  rejectedBody: (note: string | null) => (note ? `We will not publish it this time. ${note}` : 'We will not publish it this time. Thank you for sending it.'),
  withdrawn: 'Your story has been taken down and will not be shown again.',
};
