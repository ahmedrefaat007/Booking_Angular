import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-server-error',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gray-50">
      <div class="text-center px-6">
        <h1 class="text-8xl font-bold text-danger mb-4">500</h1>
        <h2 class="text-2xl font-semibold text-gray-700 mb-2">Server Error</h2>
        <p class="text-gray-500 mb-8">
          Something went wrong on our end. Please try again later.
        </p>
        <div class="flex gap-4 justify-center">
          <button class="btn-primary" (click)="goBack()">Go Back</button>
          <a routerLink="/dashboard" class="btn-secondary">Go to Dashboard</a>
        </div>
      </div>
    </div>
  `,
})
export class ServerErrorComponent {
  goBack(): void {
    history.back();
  }
}
