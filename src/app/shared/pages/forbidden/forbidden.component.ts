import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gray-50">
      <div class="text-center px-6">
        <h1 class="text-8xl font-bold text-danger mb-4">403</h1>
        <h2 class="text-2xl font-semibold text-gray-700 mb-2">Access Forbidden</h2>
        <p class="text-gray-500 mb-8">
          You don't have permission to access this page.
        </p>
        <div class="flex gap-4 justify-center">
          <a routerLink="/dashboard" class="btn-primary">Go to Dashboard</a>
          <a routerLink="/auth/login" class="btn-secondary">Sign In</a>
        </div>
      </div>
    </div>
  `,
})
export class ForbiddenComponent {}
