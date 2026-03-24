import { Injectable } from '@angular/core';
import Dexie, { Table } from 'dexie';
import { Swimmer } from '../../shared/models/swimmer.model';
import { Note } from '../../shared/models/note.model';

@Injectable({
  providedIn: 'root'
})
export class DexieService extends Dexie {
  swimmers!: Table<Swimmer, string>;
  notes!: Table<Note, string>;

  constructor() {
    super('SwimFlowDB');

    // Define schema version 1
    this.version(1).stores({
      swimmers: 'id, name, group, status, updatedAt, syncedAt',
      notes: 'id, swimmerId, date, updatedAt, syncedAt, [swimmerId+date]',
    });

    // Map tables to interfaces
    this.swimmers = this.table('swimmers');
    this.notes = this.table('notes');
  }

  /**
   * Get all swimmers that have been modified but not yet synced
   * (dirty records where updatedAt > syncedAt or syncedAt is undefined)
   */
  async getDirtySwimmers(): Promise<Swimmer[]> {
    return this.swimmers
      .filter(swimmer =>
        !swimmer.syncedAt ||
        new Date(swimmer.updatedAt) > new Date(swimmer.syncedAt)
      )
      .toArray();
  }

  /**
   * Get all notes that have been modified but not yet synced
   */
  async getDirtyNotes(): Promise<Note[]> {
    return this.notes
      .filter(note =>
        !note.syncedAt ||
        new Date(note.updatedAt) > new Date(note.syncedAt)
      )
      .toArray();
  }

  /**
   * Mark a swimmer as synced by setting syncedAt to current timestamp
   */
  async markSwimmerSynced(id: string): Promise<void> {
    await this.swimmers.update(id, {
      syncedAt: new Date().toISOString()
    });
  }

  /**
   * Mark a note as synced by setting syncedAt to current timestamp
   */
  async markNoteSynced(id: string): Promise<void> {
    await this.notes.update(id, {
      syncedAt: new Date().toISOString()
    });
  }

  /**
   * Get count of pending (dirty) records that need syncing
   */
  async getPendingCount(): Promise<number> {
    const [dirtySwimmers, dirtyNotes] = await Promise.all([
      this.getDirtySwimmers(),
      this.getDirtyNotes()
    ]);
    return dirtySwimmers.length + dirtyNotes.length;
  }
}
