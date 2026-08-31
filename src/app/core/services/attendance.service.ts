import { Injectable, signal, computed } from '@angular/core';
import { DexieService } from '../db/dexie.service';
import { AttendanceRecord } from '../../shared/models/attendance.model';
import { Swimmer } from '../../shared/models/swimmer.model';

@Injectable({
  providedIn: 'root'
})
export class AttendanceService {
  private _records = signal<AttendanceRecord[]>([]);

  readonly presentIds = computed(() =>
    new Set(this._records().filter(r => !r._deleted).map(r => r.swimmerId))
  );

  constructor(private db: DexieService) {}

  /**
   * Load all attendance records for a given group and date into the signal.
   */
  async loadForGroupAndDate(group: string, date: string): Promise<void> {
    const records = await this.db.attendance
      .where('[group+date]')
      .equals([group, date])
      .toArray();
    this._records.set(records);
  }

  /**
   * Toggle a swimmer's presence for the given date and group.
   * If currently present → soft-delete (mark absent).
   * If currently absent  → upsert as present.
   */
  async toggle(swimmer: Swimmer, date: string, group: string): Promise<void> {
    const id = `${swimmer.id}_${date}`;
    const now = new Date().toISOString();

    if (this.presentIds().has(swimmer.id)) {
      const existing = await this.db.attendance.get(id);
      if (existing) {
        await this.db.attendance.put({ ...existing, _deleted: true, updatedAt: now });
      }
    } else {
      const existing = await this.db.attendance.get(id);
      await this.db.attendance.put({
        id,
        swimmerId: swimmer.id,
        date,
        group,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        _deleted: false,
      });
    }

    await this.loadForGroupAndDate(group, date);
  }

  /**
   * Mark all given swimmers as present for the date and group.
   */
  async markAllPresent(swimmers: Swimmer[], date: string, group: string): Promise<void> {
    const now = new Date().toISOString();
    const records: AttendanceRecord[] = await Promise.all(
      swimmers.map(async (s) => {
        const id = `${s.id}_${date}`;
        const existing = await this.db.attendance.get(id);
        return {
          id,
          swimmerId: s.id,
          date,
          group,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
          _deleted: false,
        };
      })
    );
    await this.db.attendance.bulkPut(records);
    await this.loadForGroupAndDate(group, date);
  }

  /**
   * Clear all attendance for a date and group (hard delete — Unmark All).
   * Returns the session to untouched state. No tombstones needed since
   * "Unmark All" is always an undo before any sync has occurred.
   */
  async clearAll(group: string, date: string): Promise<void> {
    const records = await this.db.attendance
      .where('[group+date]')
      .equals([group, date])
      .toArray();
    await this.db.attendance.bulkDelete(records.map(r => r.id));
    this._records.set([]);
  }

  /**
   * Get attendance data for all swimmers in a group over a date range.
   * Returns: total distinct session dates, and a per-swimmer attended count map.
   */
  async getGroupReport(
    group: string,
    fromDate: string,
    toDate: string
  ): Promise<{ totalSessions: number; attendedBySwimmer: Record<string, number> }> {
    const records = await this.db.attendance
      .where('[group+date]')
      .between([group, fromDate], [group, toDate], true, true)
      .filter(r => !r._deleted)
      .toArray();

    const totalSessions = new Set(records.map(r => r.date)).size;

    const attendedBySwimmer: Record<string, number> = {};
    for (const r of records) {
      attendedBySwimmer[r.swimmerId] = (attendedBySwimmer[r.swimmerId] ?? 0) + 1;
    }

    return { totalSessions, attendedBySwimmer };
  }

  /**
   * Get attendance summary for a swimmer over the last 30 days.
   * Returns { attended, total } where total = distinct session dates
   * recorded for the swimmer's group in the period.
   */
  async getAttendanceSummary(
    swimmerId: string,
    group: string
  ): Promise<{ attended: number; total: number }> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    const cutoffStr = cutoff.toISOString().slice(0, 10);
    const todayStr = new Date().toISOString().slice(0, 10);

    const [swimmerRecords, groupRecords] = await Promise.all([
      this.db.attendance
        .where('[swimmerId+date]')
        .between([swimmerId, cutoffStr], [swimmerId, todayStr], true, true)
        .filter(r => !r._deleted)
        .toArray(),

      this.db.attendance
        .where('[group+date]')
        .between([group, cutoffStr], [group, todayStr], true, true)
        .filter(r => !r._deleted)
        .toArray(),
    ]);

    const totalDates = new Set(groupRecords.map(r => r.date)).size;
    return { attended: swimmerRecords.length, total: totalDates };
  }
}
