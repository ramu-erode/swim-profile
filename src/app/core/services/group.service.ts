import { Injectable, signal, computed } from '@angular/core';
import { DexieService } from '../db/dexie.service';
import { Group } from '../../shared/models/group.model';
import { SWIM_GROUPS } from '../../shared/models/swimmer.model';

const DEFAULT_GROUPS = (SWIM_GROUPS as readonly string[]).filter(g => g.trim() !== '');

@Injectable({
  providedIn: 'root'
})
export class GroupService {
  private _groups = signal<Group[]>([]);

  readonly groups = this._groups.asReadonly();

  readonly groupNames = computed(() => this._groups().map(g => g.name));

  constructor(private db: DexieService) {
    this.init();
  }

  /**
   * Load groups from Dexie; seed defaults if table is empty.
   */
  private async init(): Promise<void> {
    const existing = await this.db.groups.filter(g => !g._deleted).count();
    if (existing === 0) {
      await this.seed();
    }
    await this.loadAll();
  }

  private async seed(): Promise<void> {
    const now = new Date().toISOString();
    const records: Group[] = DEFAULT_GROUPS.map((name, index) => ({
      id: crypto.randomUUID(),
      name,
      order: index,
      createdAt: now,
      updatedAt: now,
    }));
    await this.db.groups.bulkPut(records);
  }

  async loadAll(): Promise<void> {
    const groups = await this.db.groups
      .filter(g => !g._deleted)
      .sortBy('order');
    this._groups.set(groups);
  }

  /**
   * Add a new group at the end of the list.
   */
  async add(name: string): Promise<void> {
    const trimmed = name.trim();
    if (!trimmed) return;

    const now = new Date().toISOString();
    const maxOrder = this._groups().reduce((max, g) => Math.max(max, g.order), -1);

    await this.db.groups.put({
      id: crypto.randomUUID(),
      name: trimmed,
      order: maxOrder + 1,
      createdAt: now,
      updatedAt: now,
    });

    await this.loadAll();
  }

  /**
   * Rename a group and cascade the new name to all swimmers and attendance records
   * that reference the old name.
   */
  async rename(id: string, newName: string): Promise<void> {
    const trimmed = newName.trim();
    if (!trimmed) return;

    const group = await this.db.groups.get(id);
    if (!group) return;

    const oldName = group.name;
    if (oldName === trimmed) return;

    const now = new Date().toISOString();

    // Update group record
    await this.db.groups.put({ ...group, name: trimmed, updatedAt: now });

    // Cascade to swimmers
    const swimmers = await this.db.swimmers.where('group').equals(oldName).toArray();
    await this.db.swimmers.bulkPut(
      swimmers.map(s => ({ ...s, group: trimmed, updatedAt: now }))
    );

    // Cascade to attendance records (keeps historical records findable under the new name)
    const attendanceRecords = await this.db.attendance
      .where('group')
      .equals(oldName)
      .toArray();
    await this.db.attendance.bulkPut(
      attendanceRecords.map(r => ({ ...r, group: trimmed, updatedAt: now }))
    );

    await this.loadAll();
  }

  /**
   * Soft-delete a group and unassign all swimmers that belonged to it.
   */
  async delete(id: string): Promise<void> {
    const group = await this.db.groups.get(id);
    if (!group) return;

    const now = new Date().toISOString();

    // Soft-delete the group
    await this.db.groups.put({ ...group, _deleted: true, updatedAt: now });

    // Unassign swimmers from this group
    const swimmers = await this.db.swimmers.where('group').equals(group.name).toArray();
    await this.db.swimmers.bulkPut(
      swimmers.map(s => ({ ...s, group: undefined, updatedAt: now }))
    );

    await this.loadAll();
  }
}
