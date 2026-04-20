interface AppEnvironment {
  production: boolean;
  apiBaseUrl: string;
  identityServerUrl: string;
  clientId: string;
  scopes: string;
  authFlow: 'ropc' | 'pkce';
}

export const environment: AppEnvironment = {
  production: true,
  apiBaseUrl: 'https://api.healthbooking.com',
  identityServerUrl: 'https://identity.healthbooking.com',
  clientId: 'healthbooking-spa',
  scopes: 'openid profile healthbooking.api offline_access',
  authFlow: 'pkce',
};
