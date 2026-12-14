/** Sign-in providers switched on for this deployment (set AUTH_PROVIDERS=google,linkedin once the apps are registered). */
export const oauthProviders = () => (process.env.AUTH_PROVIDERS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
