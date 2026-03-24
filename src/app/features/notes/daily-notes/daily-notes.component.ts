import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { NoteService } from '../../../core/services/note.service';
import { SwimmerService } from '../../../core/services/swimmer.service';
import { HeaderComponent } from '../../../shared/components/header/header.component';
import { BottomNavComponent } from '../../../shared/components/bottom-nav/bottom-nav.component';
import { Note } from '../../../shared/models/note.model';
import { Swimmer } from '../../../shared/models/swimmer.model';

@Component({
  selector: 'app-daily-notes',
  standalone: true,
  imports: [
    CommonModule,
    HeaderComponent,
    BottomNavComponent
  ],
  templateUrl: './daily-notes.component.html',
  styles: []
})
export class DailyNotesComponent implements OnInit {
  private noteService = inject(NoteService);
  private swimmerService = inject(SwimmerService);
  private router = inject(Router);

  today = new Date().toISOString().slice(0, 10);
  todayNotes = signal<Note[]>([]);
  isLoading = signal(true);

  // Cache for swimmer lookups
  private swimmerCache = new Map<string, Swimmer>();

  async ngOnInit() {
    await this.loadTodayNotes();
  }

  async loadTodayNotes(): Promise<void> {
    try {
      this.isLoading.set(true);
      const notes = await this.noteService.getByDate(this.today);
      this.todayNotes.set(notes);

      // Pre-load all swimmers for these notes
      const swimmerIds = [...new Set(notes.map(n => n.swimmerId))];
      await Promise.all(
        swimmerIds.map(id => this.loadSwimmer(id))
      );
    } catch (error) {
      console.error('Error loading today notes:', error);
    } finally {
      this.isLoading.set(false);
    }
  }

  async loadSwimmer(id: string): Promise<void> {
    if (this.swimmerCache.has(id)) return;

    try {
      const swimmer = await this.swimmerService.getById(id);
      if (swimmer) {
        this.swimmerCache.set(id, swimmer);
      }
    } catch (error) {
      console.error('Error loading swimmer:', error);
    }
  }

  getSwimmerName(swimmerId: string): string {
    return this.swimmerCache.get(swimmerId)?.name || 'Unknown Swimmer';
  }

  getSwimmer(swimmerId: string): Swimmer | undefined {
    return this.swimmerCache.get(swimmerId);
  }

  addNote(): void {
    this.router.navigate(['/notes/new']);
  }

  navigateToSwimmer(swimmerId: string): void {
    this.router.navigate(['/swimmers', swimmerId]);
  }

  editNote(noteId: string, event: Event): void {
    event.stopPropagation(); // Prevent triggering swimmer navigation
    this.router.navigate(['/notes', noteId, 'edit']);
  }

  async deleteNote(noteId: string, event: Event): Promise<void> {
    event.stopPropagation(); // Prevent triggering swimmer navigation

    if (!confirm('Are you sure you want to delete this note?')) {
      return;
    }

    try {
      await this.noteService.delete(noteId);
      await this.loadTodayNotes(); // Reload notes
    } catch (error) {
      console.error('Error deleting note:', error);
      alert('Failed to delete note. Please try again.');
    }
  }

  /**
   * Format date for display
   */
  formatDate(dateStr: string): string {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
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
   * Format time for display (e.g., "2:30 PM")
   */
  formatTime(dateStr: string): string {
    try {
      const date = new Date(dateStr);
      return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  }
}
