import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { SwimmerService } from '../../../core/services/swimmer.service';
import { NoteService } from '../../../core/services/note.service';
import { AttendanceService } from '../../../core/services/attendance.service';
import { HeaderComponent } from '../../../shared/components/header/header.component';
import { BottomNavComponent } from '../../../shared/components/bottom-nav/bottom-nav.component';
import { Swimmer } from '../../../shared/models/swimmer.model';
import { Note } from '../../../shared/models/note.model';

@Component({
  selector: 'app-swimmer-detail',
  standalone: true,
  imports: [
    CommonModule,
    HeaderComponent,
    BottomNavComponent
  ],
  templateUrl: './swimmer-detail.component.html',
  styles: []
})
export class SwimmerDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private swimmerService = inject(SwimmerService);
  private noteService = inject(NoteService);
  private attendanceService = inject(AttendanceService);
  private router = inject(Router);

  swimmerId = signal<string>('');
  swimmer = signal<Swimmer | null>(null);
  notes = signal<Note[]>([]);
  attendanceSummary = signal<{ attended: number; total: number } | null>(null);
  isLoading = signal(true);

  // Sorted notes (newest first)
  sortedNotes = computed(() =>
    [...this.notes()].sort((a, b) => b.date.localeCompare(a.date))
  );

  async ngOnInit() {
    const id = this.route.snapshot.params['id'];
    this.swimmerId.set(id);
    await this.loadData();
  }

  async loadData(): Promise<void> {
    try {
      this.isLoading.set(true);

      const [swimmer, notes] = await Promise.all([
        this.swimmerService.getById(this.swimmerId()),
        this.noteService.getBySwimmer(this.swimmerId())
      ]);

      this.swimmer.set(swimmer || null);
      this.notes.set(notes);

      if (swimmer?.group) {
        const summary = await this.attendanceService.getAttendanceSummary(swimmer.id, swimmer.group);
        this.attendanceSummary.set(summary);
      }
    } catch (error) {
      console.error('Error loading swimmer detail:', error);
    } finally {
      this.isLoading.set(false);
    }
  }

  goBack(): void {
    this.router.navigate(['/swimmers']);
  }

  editSwimmer(): void {
    this.router.navigate(['/swimmers', this.swimmerId(), 'edit']);
  }

  addComment(): void {
    this.router.navigate(['/notes/new'], {
      queryParams: { swimmerId: this.swimmerId() }
    });
  }

  editNote(noteId: string): void {
    this.router.navigate(['/notes', noteId, 'edit']);
  }

  async deleteNote(noteId: string): Promise<void> {
    if (!confirm('Are you sure you want to delete this note?')) {
      return;
    }

    try {
      await this.noteService.delete(noteId);
      await this.loadData(); // Reload notes
    } catch (error) {
      console.error('Error deleting note:', error);
      alert('Failed to delete note. Please try again.');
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
   * Format date for display (e.g., "27 Oct 2023")
   */
  formatDate(dateStr: string): string {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  }

  /**
   * Format date of birth for display
   */
  formatDOB(dateStr: string | undefined): string {
    if (!dateStr) return 'Not specified';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  }

  /**
   * Calculate age from date of birth
   */
  calculateAge(dateStr: string | undefined): number | null {
    if (!dateStr) return null;
    try {
      const dob = new Date(dateStr);
      const today = new Date();
      let age = today.getFullYear() - dob.getFullYear();
      const monthDiff = today.getMonth() - dob.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
        age--;
      }
      return age;
    } catch {
      return null;
    }
  }
}
