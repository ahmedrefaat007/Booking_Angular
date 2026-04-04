import { environment } from '../../../environments/environment';

/**
 * OIDC configuration constants.
 * authFlow is driven by environment config so the same codebase
 * works in dev (ROPC) and prod (PKCE) with zero code changes.
 */
export const OIDC_CONFIG = {
  authority: environment.identityServerUrl,
  tokenEndpoint: `${environment.identityServerUrl}/connect/token`,
  clientId: environment.clientId,
  scopes: environment.scopes,
  authFlow: environment.authFlow,
} as const;
