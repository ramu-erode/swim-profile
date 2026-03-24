import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SyncService } from '../../../core/sync/sync.service';

@Component({
  selector: 'app-sync-status',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex items-center gap-2 text-sm">
      @if (sync.isSyncing()) {
        <!-- Syncing -->
        <i class="pi pi-spin pi-spinner text-sf-cyan"></i>
        <span class="text-sf-text-secondary">Syncing...</span>
      } @else if (!sync.isOnline()) {
        <!-- Offline -->
        <i class="pi pi-cloud-off text-gray-400"></i>
        <span class="text-gray-500">Offline</span>
      } @else if (sync.syncError()) {
        <!-- Error -->
        <i class="pi pi-exclamation-triangle text-red-500"></i>
        <span class="text-red-600">Sync failed</span>
        <button
          (click)="retry()"
          class="text-xs text-sf-cyan hover:underline ml-1"
        >
          Retry
        </button>
      } @else if (sync.pendingCount() > 0) {
        <!-- Pending -->
        <i class="pi pi-cloud-upload text-amber-500"></i>
        <span class="text-amber-600">{{ sync.pendingCount() }} pending</span>
      } @else if (sync.lastSyncTime()) {
        <!-- Synced -->
        <i class="pi pi-check-circle text-green-500"></i>
        <span class="text-green-600">Synced</span>
      } @else {
        <!-- Ready -->
        <i class="pi pi-circle text-gray-400"></i>
        <span class="text-gray-500">Ready</span>
      }
    </div>
  `,
  styles: []
})
export class SyncStatusComponent {
  sync = inject(SyncService);

  retry(): void {
    this.sync.forceSyncNow();
  }
}
