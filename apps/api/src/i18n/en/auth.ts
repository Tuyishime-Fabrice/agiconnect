// Server-side message strings (English). French and Kinyarwanda files follow in R2.
export const auth = {
  emailTaken: 'There is already an account with this email. Sign in, or reset your password if you forgot it.',
  weakPassword: 'Choose a stronger password: avoid common words and your email name.',
  existingAccountSubject: 'Someone tried to create an AGI Connect account with your email',
  existingAccountBody: (appUrl: string) =>
    `Hello,\n\nSomeone (maybe you) tried to create a new AGI Connect account with this email address. You already have an account.\n\nSign in: ${appUrl}/login\nForgot your password? ${appUrl}/forgot-password\n\nIf this was not you, you can ignore this email.\n\nAGI Community`,
  verifySubject: 'Confirm your email for AGI Connect',
  verifyBody: (firstName: string, link: string) =>
    `Hello ${firstName},\n\nWelcome to AGI Community. Please confirm your email address to finish creating your account:\n\n${link}\n\nThis link works for 24 hours.\n\nAGI Community`,
  linkExpired: 'This link has expired or was already used. Ask for a new one.',
  badCredentials: 'The email or password is not right.',
  suspended: 'This account is suspended. Contact us if you think this is a mistake.',
  totpRequired: 'Enter the 6-digit code from your authenticator app.',
  totpWrong: 'That code is not right. Try the latest code from your app.',
  totpAlreadyOn: 'Two-factor authentication is already on.',
  totpStartFirst: 'Start two-factor setup first.',
  totpStaffRequired: 'Staff accounts must keep two-factor authentication on.',
  resetSubject: 'Reset your AGI Connect password',
  resetBody: (link: string) =>
    `Hello,\n\nUse this link to choose a new password. It works for one hour:\n\n${link}\n\nIf you did not ask for this, you can ignore this email. Your password has not changed.\n\nAGI Community`,
  passwordChangedTitle: 'Your password was changed',
  passwordChangedBody: 'Your AGI Connect password was changed. If this was not you, reset your password now and contact us.',
  currentPasswordWrong: 'Your current password is not right.',
  phoneInvalid: 'Enter a Rwandan mobile number, for example 078 123 4567.',
  otpSms: (code: string) => `Your AGI Connect code is ${code}. It expires in 10 minutes. Do not share it.`,
  otpExpired: 'This code has expired. Ask for a new one.',
  otpWrong: 'That code is not right.',
  oauthNotConfigured: 'This sign-in option is not available yet.',
  oauthFailed: 'We could not sign you in with that account. Try again or use email.',
  oauthEmailUnverified: 'That account does not have a verified email address.',
};
