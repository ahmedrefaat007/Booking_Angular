import { AppEnvironment } from './environment';

export const environment: AppEnvironment = {
  production: true,
  apiBaseUrl: 'https://api.healthbooking.com',
  identityServerUrl: 'https://identity.healthbooking.com',
  clientId: 'healthbooking-spa',
  scopes: 'openid profile healthbooking.api offline_access',
  authFlow: 'pkce',
};
