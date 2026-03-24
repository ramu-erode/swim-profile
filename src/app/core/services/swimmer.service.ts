import { Injectable, signal, computed } from '@angular/core';
import { DexieService } from '../db/dexie.service';
import { Swimmer } from '../../shared/models/swimmer.model';

@Injectable({
  providedIn: 'root'
})
export class SwimmerService {
  private _swimmers = signal<Swimmer[]>([]);

  // Public readonly signal
  readonly swimmers = this._swimmers.asReadonly();

  // Computed stats
  readonly stats = computed(() => {
    const all = this._swimmers();
    const active = all.filter(s => s.status === 'active' && !s._deleted);

    // Group counts
    const byGroup = active.reduce((acc, swimmer) => {
      const group = swimmer.group || 'Unassigned';
      acc[group] = (acc[group] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      total: active.length,
      active: active.length,
      inactive: all.filter(s => s.status === 'inactive' && !s._deleted).length,
      byGroup
    };
  });

  constructor(private db: DexieService) {
    // Auto-load on service initialization
    this.loadAll();
  }

  /**
   * Load all swimmers from Dexie and update signal
   */
  async loadAll(): Promise<void> {
    try {
      const swimmers = await this.db.swimmers
        .filter(s => !s._deleted)
        .sortBy('name');
      this._swimmers.set(swimmers);
    } catch (error) {
      console.error('Error loading swimmers:', error);
      throw error;
    }
  }

  /**
   * Get a single swimmer by ID
   */
  async getById(id: string): Promise<Swimmer | undefined> {
    try {
      return await this.db.swimmers.get(id);
    } catch (error) {
      console.error('Error getting swimmer:', error);
      throw error;
    }
  }

  /**
   * Save (create or update) a swimmer
   */
  async save(swimmer: Partial<Swimmer>): Promise<Swimmer> {
    try {
      const now = new Date().toISOString();

      // If no ID, this is a new swimmer
      if (!swimmer.id) {
        const newSwimmer: Swimmer = {
          ...swimmer,
          id: crypto.randomUUID(),
          name: swimmer.name || '',
          status: swimmer.status || 'active',
          createdAt: now,
          updatedAt: now
        } as Swimmer;

        await this.db.swimmers.put(newSwimmer);
        await this.loadAll(); // Refresh signal
        return newSwimmer;
      } else {
        // Update existing swimmer
        const existing = await this.db.swimmers.get(swimmer.id);
        if (!existing) {
          throw new Error(`Swimmer with ID ${swimmer.id} not found`);
        }

        const updated: Swimmer = {
          ...existing,
          ...swimmer,
          updatedAt: now,
          // Don't reset syncedAt - let sync service handle that
        };

        await this.db.swimmers.put(updated);
        await this.loadAll(); // Refresh signal
        return updated;
      }
    } catch (error) {
      console.error('Error saving swimmer:', error);
      throw error;
    }
  }

  /**
   * Soft delete a swimmer
   */
  async delete(id: string): Promise<void> {
    try {
      await this.db.swimmers.update(id, {
        _deleted: true,
        updatedAt: new Date().toISOString()
      });
      await this.loadAll(); // Refresh signal
    } catch (error) {
      console.error('Error deleting swimmer:', error);
      throw error;
    }
  }

  /**
   * Search swimmers by name or group
   */
  search(query: string): Swimmer[] {
    const lowerQuery = query.toLowerCase().trim();
    if (!lowerQuery) {
      return this._swimmers();
    }

    return this._swimmers().filter(swimmer =>
      swimmer.name.toLowerCase().includes(lowerQuery) ||
      swimmer.group?.toLowerCase().includes(lowerQuery)
    );
  }
}
