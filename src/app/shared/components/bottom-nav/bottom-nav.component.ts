import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs/operators';

interface NavTab {
  route: string;
  icon: string;
  label: string;
}

@Component({
  selector: 'app-bottom-nav',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <nav class="fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-2xl shadow-lg border-t border-gray-200">
      <div class="flex items-center justify-around px-4 py-2">
        @for (tab of tabs; track tab.route) {
          <a
            [routerLink]="tab.route"
            class="flex flex-col items-center gap-1 py-2 px-6 rounded-full transition-all"
            [class.bg-sf-cyan-light]="isActive(tab.route)"
            [class.text-sf-cyan]="isActive(tab.route)"
            [class.text-sf-text-secondary]="!isActive(tab.route)"
          >
            <!-- Icon -->
            <i [class]="'pi pi-' + tab.icon" class="text-xl"></i>

            <!-- Label -->
            <span class="text-[10px] font-semibold tracking-wider uppercase">
              {{ tab.label }}
            </span>
          </a>
        }
      </div>
    </nav>

    <!-- Spacer to prevent content from going under fixed bottom nav -->
    <div class="h-20"></div>
  `,
  styles: []
})
export class BottomNavComponent {
  private router = inject(Router);

  tabs: NavTab[] = [
    { route: '/swimmers', icon: 'users', label: 'SWIMMERS' },
    { route: '/notes/today', icon: 'book', label: 'DAILY LOG' },
    { route: '/attendance', icon: 'check-square', label: 'ATTENDANCE' }
  ];

  // Track current URL
  private currentUrl = toSignal(
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      map(event => (event as NavigationEnd).url)
    ),
    { initialValue: this.router.url }
  );

  /**
   * Check if a tab is active based on current route
   */
  isActive(route: string): boolean {
    const url = this.currentUrl();
    if (!url) return false;

    // Check if current URL starts with the tab route
    if (route === '/swimmers') {
      return url.startsWith('/swimmers');
    }
    if (route === '/notes/today') {
      return url.startsWith('/notes');
    }
    if (route === '/attendance') {
      return url.startsWith('/attendance');
    }
    return url === route;
  }
}
