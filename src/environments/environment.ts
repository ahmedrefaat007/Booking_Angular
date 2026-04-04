export interface AppEnvironment {
  production: boolean;
  apiBaseUrl: string;
  identityServerUrl: string;
  clientId: string;
  scopes: string;
  authFlow: 'ropc' | 'pkce';
}

export const environment: AppEnvironment = {
  production: false,
  apiBaseUrl: 'http://localhost:5000',
  identityServerUrl: 'http://localhost:5005',
  clientId: 'healthbooking-spa-dev',
  scopes: 'openid profile healthbooking.api offline_access',
  authFlow: 'ropc',
};
