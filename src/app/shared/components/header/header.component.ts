import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="fixed top-0 left-0 right-0 z-50 bg-sf-navy/95 backdrop-blur-md">
      <div class="flex items-center justify-between px-5 py-4">
        <!-- Left: Back button or logo -->
        <div class="flex items-center gap-3">
          @if (showBack()) {
            <button
              (click)="handleBack()"
              class="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors"
            >
              <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          } @else {
            <!-- Water droplet icon -->
            <div class="w-10 h-10 flex items-center justify-center">
              <svg class="w-6 h-6 text-sf-cyan" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>
              </svg>
            </div>
          }

          <!-- Title -->
          <h1 class="text-white text-lg font-semibold">{{ title() }}</h1>
        </div>

        <!-- Right: Action buttons (ng-content) -->
        <div class="flex items-center gap-2">
          <ng-content></ng-content>
        </div>
      </div>
    </header>

    <!-- Spacer to prevent content from going under fixed header -->
    <div class="h-16"></div>
  `,
  styles: []
})
export class HeaderComponent {
  title = input<string>('SwimFlow');
  showBack = input<boolean>(false);
  onBack = output<void>();

  constructor(private router: Router) {}

  handleBack(): void {
    this.onBack.emit();
  }
}
