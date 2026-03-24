import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { NoteService } from '../../../core/services/note.service';
import { SwimmerService } from '../../../core/services/swimmer.service';
import { HeaderComponent } from '../../../shared/components/header/header.component';
import { BottomNavComponent } from '../../../shared/components/bottom-nav/bottom-nav.component';
import { Swimmer } from '../../../shared/models/swimmer.model';

@Component({
  selector: 'app-note-entry',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HeaderComponent,
    BottomNavComponent
  ],
  templateUrl: './note-entry.component.html',
  styles: []
})
export class NoteEntryComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private noteService = inject(NoteService);
  private swimmerService = inject(SwimmerService);
  private router = inject(Router);

  // Edit mode tracking
  noteId = signal<string | null>(null);
  isEditMode = computed(() => !!this.noteId());

  // Pre-fill swimmerId from query param
  swimmerId = signal<string>('');
  swimmer = signal<Swimmer | null>(null);

  // Form state
  sessionDate = signal(new Date().toISOString().slice(0, 10)); // YYYY-MM-DD
  content = signal('');
  tags = signal<string[]>([]);

  // Character limit
  maxChars = 500;

  // Derived
  charCount = computed(() => this.content().length);
  charsRemaining = computed(() => this.maxChars - this.charCount());
  isValid = computed(() =>
    this.swimmerId().length > 0 &&
    this.content().trim().length > 0 &&
    this.charCount() <= this.maxChars
  );

  isSaving = signal(false);

  // Max date for date input (today)
  get maxDate(): string {
    return new Date().toISOString().slice(0, 10);
  }

  async ngOnInit() {
    // Check if we're in edit mode
    const id = this.route.snapshot.params['id'];
    if (id) {
      this.noteId.set(id);
      await this.loadNote(id);
    } else {
      // Get swimmerId from query params for new note
      const swimmerId = this.route.snapshot.queryParams['swimmerId'];
      if (swimmerId) {
        this.swimmerId.set(swimmerId);
        await this.loadSwimmer(swimmerId);
      }
    }
  }

  async loadNote(id: string): Promise<void> {
    try {
      const note = await this.noteService.getById(id);
      if (note) {
        this.swimmerId.set(note.swimmerId);
        this.sessionDate.set(note.date);
        this.content.set(note.content);
        this.tags.set(note.tags || []);
        await this.loadSwimmer(note.swimmerId);
      }
    } catch (error) {
      console.error('Error loading note:', error);
    }
  }

  async loadSwimmer(id: string): Promise<void> {
    try {
      const swimmer = await this.swimmerService.getById(id);
      this.swimmer.set(swimmer || null);
    } catch (error) {
      console.error('Error loading swimmer:', error);
    }
  }

  async post(): Promise<void> {
    if (!this.isValid() || this.isSaving()) {
      return;
    }

    this.isSaving.set(true);

    try {
      await this.noteService.save({
        id: this.noteId() || undefined,
        swimmerId: this.swimmerId(),
        date: this.sessionDate(),
        content: this.content().trim(),
        tags: this.tags(),
      });

      // Navigate back to swimmer detail
      this.router.navigate(['/swimmers', this.swimmerId()]);
    } catch (error) {
      console.error('Error posting note:', error);
      this.isSaving.set(false);
    }
  }

  goBack(): void {
    if (this.swimmerId()) {
      this.router.navigate(['/swimmers', this.swimmerId()]);
    } else {
      this.router.navigate(['/notes/today']);
    }
  }

  /**
   * Apply formatting to textarea (bold or list)
   */
  applyFormatting(type: 'bold' | 'list'): void {
    const textarea = document.querySelector('textarea');
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = this.content();
    const selectedText = text.substring(start, end);

    let newText = '';
    let newCursorPos = start;

    if (type === 'bold') {
      // Wrap selection in **text** for bold
      newText = text.substring(0, start) + `**${selectedText}**` + text.substring(end);
      newCursorPos = end + 4;
    } else if (type === 'list') {
      // Add bullet point
      const lines = selectedText.split('\n');
      const bulletedLines = lines.map(line => `• ${line}`).join('\n');
      newText = text.substring(0, start) + bulletedLines + text.substring(end);
      newCursorPos = end + (bulletedLines.length - selectedText.length);
    }

    this.content.set(newText);

    // Restore cursor position
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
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
}
