import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SwimmerService } from '../../../core/services/swimmer.service';
import { HeaderComponent } from '../../../shared/components/header/header.component';
import { BottomNavComponent } from '../../../shared/components/bottom-nav/bottom-nav.component';
import { SyncStatusComponent } from '../../../shared/components/sync-status/sync-status.component';
import { Swimmer } from '../../../shared/models/swimmer.model';

@Component({
  selector: 'app-swimmer-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HeaderComponent,
    BottomNavComponent,
    SyncStatusComponent
  ],
  templateUrl: './swimmer-list.component.html',
  styles: []
})
export class SwimmerListComponent {
  private swimmerService = inject(SwimmerService);
  private router = inject(Router);

  searchQuery = signal('');

  // Get swimmers from service
  swimmers = this.swimmerService.swimmers;

  // Filtered swimmers based on search query
  filteredSwimmers = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const all = this.swimmers();

    if (!query) {
      return all;
    }

    return all.filter(s =>
      s.name.toLowerCase().includes(query) ||
      s.group?.toLowerCase().includes(query)
    );
  });

  // Stats from service
  stats = this.swimmerService.stats;

  // Group counts for badge row
  groupCounts = computed(() => {
    const byGroup = this.stats().byGroup;
    return Object.entries(byGroup)
      .map(([group, count]) => ({ group, count }))
      .slice(0, 3); // Show top 3 groups
  });

  navigateToAdd(): void {
    this.router.navigate(['/swimmers/new']);
  }

  navigateToGroups(): void {
    this.router.navigate(['/groups']);
  }

  navigateToDetail(id: string): void {
    this.router.navigate(['/swimmers', id]);
  }

  /**
   * Get initials from swimmer name for avatar
   */
  getInitials(name: string): string {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  /**
   * Format group name for display (shorten if needed)
   */
  formatGroupName(group: string | undefined): string {
    if (!group) return '';
    // Shorten common group names
    return group.replace('Elite ', 'E.').toUpperCase();
  }
}
