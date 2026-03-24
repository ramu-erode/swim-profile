import { Injectable, signal, computed } from '@angular/core';
import { DexieService } from '../db/dexie.service';
import { Note } from '../../shared/models/note.model';

@Injectable({
  providedIn: 'root'
})
export class NoteService {
  private _notes = signal<Note[]>([]);

  // Public readonly signal
  readonly notes = this._notes.asReadonly();

  // Computed stats
  readonly stats = computed(() => {
    const all = this._notes().filter(n => !n._deleted);
    return {
      total: all.length,
      today: all.filter(n => n.date === new Date().toISOString().slice(0, 10)).length
    };
  });

  constructor(private db: DexieService) {
    // Auto-load on service initialization
    this.loadAll();
  }

  /**
   * Load all notes from Dexie and update signal
   */
  async loadAll(): Promise<void> {
    try {
      const notes = await this.db.notes
        .filter(n => !n._deleted)
        .reverse()
        .sortBy('date');
      this._notes.set(notes);
    } catch (error) {
      console.error('Error loading notes:', error);
      throw error;
    }
  }

  /**
   * Get all notes for a specific swimmer, sorted by date (newest first)
   */
  async getBySwimmer(swimmerId: string): Promise<Note[]> {
    try {
      return await this.db.notes
        .where('[swimmerId+date]')
        .between(
          [swimmerId, ''],
          [swimmerId, '\uffff']
        )
        .filter(n => !n._deleted)
        .reverse()
        .sortBy('date');
    } catch (error) {
      console.error('Error getting notes for swimmer:', error);
      throw error;
    }
  }

  /**
   * Get all notes for a specific date across all swimmers
   */
  async getByDate(date: string): Promise<Note[]> {
    try {
      return await this.db.notes
        .where('date')
        .equals(date)
        .filter(n => !n._deleted)
        .toArray();
    } catch (error) {
      console.error('Error getting notes for date:', error);
      throw error;
    }
  }

  /**
   * Get a single note by ID
   */
  async getById(id: string): Promise<Note | undefined> {
    try {
      return await this.db.notes.get(id);
    } catch (error) {
      console.error('Error getting note:', error);
      throw error;
    }
  }

  /**
   * Save (create or update) a note
   */
  async save(note: Partial<Note>): Promise<Note> {
    try {
      const now = new Date().toISOString();

      // If no ID, this is a new note
      if (!note.id) {
        const newNote: Note = {
          ...note,
          id: crypto.randomUUID(),
          swimmerId: note.swimmerId || '',
          date: note.date || new Date().toISOString().slice(0, 10),
          content: note.content || '',
          tags: note.tags || [],
          createdAt: now,
          updatedAt: now
        } as Note;

        await this.db.notes.put(newNote);
        await this.loadAll(); // Refresh signal
        return newNote;
      } else {
        // Update existing note
        const existing = await this.db.notes.get(note.id);
        if (!existing) {
          throw new Error(`Note with ID ${note.id} not found`);
        }

        const updated: Note = {
          ...existing,
          ...note,
          updatedAt: now,
          // Don't reset syncedAt - let sync service handle that
        };

        await this.db.notes.put(updated);
        await this.loadAll(); // Refresh signal
        return updated;
      }
    } catch (error) {
      console.error('Error saving note:', error);
      throw error;
    }
  }

  /**
   * Soft delete a note
   */
  async delete(id: string): Promise<void> {
    try {
      await this.db.notes.update(id, {
        _deleted: true,
        updatedAt: new Date().toISOString()
      });
      await this.loadAll(); // Refresh signal
    } catch (error) {
      console.error('Error deleting note:', error);
      throw error;
    }
  }

  /**
   * Get notes from the last N days
   */
  async getRecent(days: number = 7): Promise<Note[]> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      const cutoffStr = cutoffDate.toISOString().slice(0, 10);

      return await this.db.notes
        .where('date')
        .aboveOrEqual(cutoffStr)
        .filter(n => !n._deleted)
        .reverse()
        .sortBy('date');
    } catch (error) {
      console.error('Error getting recent notes:', error);
      throw error;
    }
  }
}
