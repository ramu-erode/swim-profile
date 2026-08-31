import { Injectable, signal, computed, effect } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { fromEvent, merge } from 'rxjs';
import { map, startWith } from 'rxjs/operators';
import { DexieService } from '../db/dexie.service';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable({
  providedIn: 'root'
})
export class SyncService {
  // Sync state signals
  private _isSyncing = signal<boolean>(false);
  private _lastSyncTime = signal<string | null>(null);
  private _pendingCount = signal<number>(0);
  private _syncError = signal<string | null>(null);

  // Public readonly signals
  readonly isSyncing = this._isSyncing.asReadonly();
  readonly lastSyncTime = this._lastSyncTime.asReadonly();
  readonly pendingCount = this._pendingCount.asReadonly();
  readonly syncError = this._syncError.asReadonly();

  // Online/offline detection
  readonly isOnline = toSignal(
    merge(
      fromEvent(window, 'online'),
      fromEvent(window, 'offline')
    ).pipe(
      map(() => navigator.onLine),
      startWith(navigator.onLine)
    ),
    { initialValue: navigator.onLine }
  );

  // Sync status message
  readonly syncStatus = computed(() => {
    if (this._isSyncing()) {
      return 'Syncing...';
    }
    if (!this.isOnline()) {
      return 'Offline';
    }
    if (this._syncError()) {
      return 'Sync failed';
    }
    if (this._pendingCount() > 0) {
      return `${this._pendingCount()} pending`;
    }
    if (this._lastSyncTime()) {
      return 'Synced';
    }
    return 'Ready';
  });

  private syncTimeout: any = null;
  private periodicSyncInterval: any = null;

  constructor(
    private db: DexieService,
    private supabase: SupabaseService
  ) {
    // Auto-sync on app start
    this.scheduleSync();

    // Update pending count on startup
    this.updatePendingCount();

    // Listen for online event and trigger sync
    effect(() => {
      if (this.isOnline()) {
        console.log('Online - scheduling sync');
        this.scheduleSync();
      }
    });

    // Periodic sync every 60 seconds while online
    this.periodicSyncInterval = setInterval(() => {
      if (this.isOnline() && !this._isSyncing()) {
        this.scheduleSync();
      }
    }, 60000);
  }

  /**
   * Schedule a sync to run after 3 seconds (debounced)
   */
  scheduleSync(): void {
    if (this.syncTimeout) {
      clearTimeout(this.syncTimeout);
    }

    this.syncTimeout = setTimeout(() => {
      this.sync();
    }, 3000);
  }

  /**
   * Perform sync: push dirty records to Supabase
   */
  async sync(): Promise<void> {
    // Don't sync if already syncing or offline
    if (this._isSyncing() || !this.isOnline()) {
      return;
    }

    try {
      this._isSyncing.set(true);
      this._syncError.set(null);

      console.log('Starting sync...');

      // Get dirty records
      const [dirtySwimmers, dirtyNotes, dirtyAttendance, dirtyGroups] = await Promise.all([
        this.db.getDirtySwimmers(),
        this.db.getDirtyNotes(),
        this.db.getDirtyAttendance(),
        this.db.getDirtyGroups()
      ]);

      console.log(`Syncing ${dirtySwimmers.length} swimmers, ${dirtyNotes.length} notes, ${dirtyAttendance.length} attendance, ${dirtyGroups.length} groups`);

      // Sync swimmers
      for (const swimmer of dirtySwimmers) {
        try {
          await this.supabase.upsertSwimmer(swimmer);
          await this.db.markSwimmerSynced(swimmer.id);
          console.log(`Synced swimmer: ${swimmer.name}`);
        } catch (error) {
          console.error(`Error syncing swimmer ${swimmer.id}:`, error);
          // Continue with other records even if one fails
        }
      }

      // Sync notes
      for (const note of dirtyNotes) {
        try {
          await this.supabase.upsertNote(note);
          await this.db.markNoteSynced(note.id);
          console.log(`Synced note: ${note.id}`);
        } catch (error) {
          console.error(`Error syncing note ${note.id}:`, error);
          // Continue with other records even if one fails
        }
      }

      // Sync attendance
      for (const record of dirtyAttendance) {
        try {
          await this.supabase.upsertAttendance(record);
          await this.db.markAttendanceSynced(record.id);
          console.log(`Synced attendance: ${record.id}`);
        } catch (error) {
          console.error(`Error syncing attendance ${record.id}:`, error);
        }
      }

      // Sync groups
      for (const group of dirtyGroups) {
        try {
          await this.supabase.upsertGroup(group);
          await this.db.markGroupSynced(group.id);
          console.log(`Synced group: ${group.name}`);
        } catch (error) {
          console.error(`Error syncing group ${group.id}:`, error);
        }
      }

      this._lastSyncTime.set(new Date().toISOString());
      await this.updatePendingCount();

      console.log('Sync completed successfully');
    } catch (error: any) {
      console.error('Sync error:', error);
      this._syncError.set(error.message || 'Unknown sync error');
    } finally {
      this._isSyncing.set(false);
    }
  }

  /**
   * Force an immediate sync (for manual retry)
   */
  async forceSyncNow(): Promise<void> {
    if (this.syncTimeout) {
      clearTimeout(this.syncTimeout);
    }
    await this.sync();
  }

  /**
   * Update the pending count signal
   */
  private async updatePendingCount(): Promise<void> {
    try {
      const count = await this.db.getPendingCount();
      this._pendingCount.set(count);
    } catch (error) {
      console.error('Error updating pending count:', error);
    }
  }

  /**
   * Clean up on service destroy
   */
  ngOnDestroy(): void {
    if (this.syncTimeout) {
      clearTimeout(this.syncTimeout);
    }
    if (this.periodicSyncInterval) {
      clearInterval(this.periodicSyncInterval);
    }
  }
}
