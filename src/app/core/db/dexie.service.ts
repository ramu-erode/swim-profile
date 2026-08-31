import { Injectable } from '@angular/core';
import Dexie, { Table } from 'dexie';
import { Swimmer } from '../../shared/models/swimmer.model';
import { Note } from '../../shared/models/note.model';
import { AttendanceRecord } from '../../shared/models/attendance.model';
import { Group } from '../../shared/models/group.model';

@Injectable({
  providedIn: 'root'
})
export class DexieService extends Dexie {
  swimmers!: Table<Swimmer, string>;
  notes!: Table<Note, string>;
  attendance!: Table<AttendanceRecord, string>;
  groups!: Table<Group, string>;

  constructor() {
    super('SwimFlowDB');

    // Version 1 — original schema (never remove, required for migration)
    this.version(1).stores({
      swimmers: 'id, name, group, status, updatedAt, syncedAt',
      notes: 'id, swimmerId, date, updatedAt, syncedAt, [swimmerId+date]',
    });

    // Version 2 — adds attendance table
    this.version(2).stores({
      swimmers: 'id, name, group, status, updatedAt, syncedAt',
      notes: 'id, swimmerId, date, updatedAt, syncedAt, [swimmerId+date]',
      attendance: 'id, swimmerId, date, group, updatedAt, syncedAt, [swimmerId+date], [group+date]',
    });

    // Version 3 — adds groups table
    this.version(3).stores({
      swimmers: 'id, name, group, status, updatedAt, syncedAt',
      notes: 'id, swimmerId, date, updatedAt, syncedAt, [swimmerId+date]',
      attendance: 'id, swimmerId, date, group, updatedAt, syncedAt, [swimmerId+date], [group+date]',
      groups: 'id, name, order, updatedAt, syncedAt',
    });

    // Map tables to interfaces
    this.swimmers = this.table('swimmers');
    this.notes = this.table('notes');
    this.attendance = this.table('attendance');
    this.groups = this.table('groups');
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
   * Get all groups that have been modified but not yet synced
   */
  async getDirtyGroups(): Promise<Group[]> {
    return this.groups
      .filter(group =>
        !group.syncedAt ||
        new Date(group.updatedAt) > new Date(group.syncedAt)
      )
      .toArray();
  }

  /**
   * Mark a group as synced
   */
  async markGroupSynced(id: string): Promise<void> {
    await this.groups.update(id, {
      syncedAt: new Date().toISOString()
    });
  }

  /**
   * Get all attendance records that have been modified but not yet synced
   */
  async getDirtyAttendance(): Promise<AttendanceRecord[]> {
    return this.attendance
      .filter(record =>
        !record.syncedAt ||
        new Date(record.updatedAt) > new Date(record.syncedAt)
      )
      .toArray();
  }

  /**
   * Mark an attendance record as synced
   */
  async markAttendanceSynced(id: string): Promise<void> {
    await this.attendance.update(id, {
      syncedAt: new Date().toISOString()
    });
  }

  /**
   * Get count of pending (dirty) records that need syncing
   */
  async getPendingCount(): Promise<number> {
    const [dirtySwimmers, dirtyNotes, dirtyAttendance, dirtyGroups] = await Promise.all([
      this.getDirtySwimmers(),
      this.getDirtyNotes(),
      this.getDirtyAttendance(),
      this.getDirtyGroups()
    ]);
    return dirtySwimmers.length + dirtyNotes.length + dirtyAttendance.length + dirtyGroups.length;
  }
}
