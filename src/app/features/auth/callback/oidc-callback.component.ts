import { Component } from '@angular/core';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';

/**
 * OidcCallbackComponent — handles the PKCE authorization code redirect callback.
 *
 * Phase 1 stub: renders a spinner while the PKCE code exchange is implemented.
 * In Phase 4+, this component will:
 * 1. Read the ?code=... query param from the URL
 * 2. Verify the PKCE code_verifier stored in sessionStorage
 * 3. Exchange the code for tokens via POST /connect/token
 * 4. Call AuthService.setUserFromToken() and navigate to returnUrl
 */
@Component({
  selector: 'app-oidc-callback',
  standalone: true,
  imports: [SpinnerComponent],
  template: `
    <div class="callback-page">
      <app-spinner size="lg" label="Completing sign in..." />
    </div>
  `,
  styles: [`.callback-page { display: flex; justify-content: center; align-items: center; min-height: 100vh; }`],
})
export class OidcCallbackComponent {}
