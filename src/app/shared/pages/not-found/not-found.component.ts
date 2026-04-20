import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gray-50">
      <div class="text-center px-6">
        <h1 class="text-8xl font-bold text-gray-300 mb-4">404</h1>
        <h2 class="text-2xl font-semibold text-gray-700 mb-2">Page Not Found</h2>
        <p class="text-gray-500 mb-8">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <a routerLink="/dashboard" class="btn-primary">Go to Dashboard</a>
      </div>
    </div>
  `,
})
export class NotFoundComponent {}
