export const profile = {
  pillarsUnknown: 'One of the chosen pillars no longer exists. Refresh and choose again.',
  whatsappPhoneNeeded: 'Add a WhatsApp number to get WhatsApp updates.',
  fileMissing: 'Choose a file to upload.',
  transactionalLocked: 'Account, payment and membership messages by email and in the app cannot be switched off.',
  institutionUnknown: 'We do not recognise this institution email domain yet. Upload proof of enrolment instead.',
  institutionSubject: 'Confirm your student email for AGI Connect',
  institutionBody: (link: string) => `Hello,\n\nConfirm this student email address to verify your student status on AGI Connect:\n\n${link}\n\nThis link works for 24 hours.\n\nAGI Community`,
  verificationPending: 'You already have a verification request waiting for review.',
  mentorNeedsProfile: 'Complete at least 70 percent of your profile before applying to mentor.',
  welcomeTitle: 'Welcome to AGI Community',
  welcomeBody: 'Your home page now shows opportunities, events and resources for the pillars you chose.',
};
