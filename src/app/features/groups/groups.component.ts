import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { GroupService } from '../../core/services/group.service';
import { SwimmerService } from '../../core/services/swimmer.service';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { BottomNavComponent } from '../../shared/components/bottom-nav/bottom-nav.component';
import { Group } from '../../shared/models/group.model';

@Component({
  selector: 'app-groups',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, BottomNavComponent],
  templateUrl: './groups.component.html',
  styles: []
})
export class GroupsComponent {
  readonly groupService = inject(GroupService);
  private swimmerService = inject(SwimmerService);
  private router = inject(Router);

  // Inline edit state
  editingId = signal<string | null>(null);
  editingName = signal('');

  // New group input
  newGroupName = signal('');

  isSaving = signal(false);

  // Swimmer count per group name
  readonly swimmerCountByGroup = computed((): Record<string, number | undefined> => {
    const counts: Record<string, number | undefined> = {};
    for (const swimmer of this.swimmerService.swimmers()) {
      if (swimmer.group) {
        counts[swimmer.group] = (counts[swimmer.group] ?? 0) + 1;
      }
    }
    return counts;
  });

  goBack(): void {
    this.router.navigate(['/swimmers']);
  }

  startEdit(group: Group): void {
    this.editingId.set(group.id);
    this.editingName.set(group.name);
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.editingName.set('');
  }

  async saveEdit(): Promise<void> {
    const id = this.editingId();
    const name = this.editingName().trim();
    if (!id || !name) return;

    this.isSaving.set(true);
    try {
      await this.groupService.rename(id, name);
      this.editingId.set(null);
    } finally {
      this.isSaving.set(false);
    }
  }

  async addGroup(): Promise<void> {
    const name = this.newGroupName().trim();
    if (!name) return;

    this.isSaving.set(true);
    try {
      await this.groupService.add(name);
      this.newGroupName.set('');
    } finally {
      this.isSaving.set(false);
    }
  }

  async deleteGroup(group: Group): Promise<void> {
    const count = this.swimmerCountByGroup()[group.name] ?? 0;
    const message = count > 0
      ? `Delete "${group.name}"? ${count} swimmer${count > 1 ? 's' : ''} will become unassigned.`
      : `Delete "${group.name}"?`;

    if (!confirm(message)) return;

    this.isSaving.set(true);
    try {
      await this.groupService.delete(group.id);
    } finally {
      this.isSaving.set(false);
    }
  }
}
