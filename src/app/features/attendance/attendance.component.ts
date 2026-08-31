import { Component, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AttendanceService } from '../../core/services/attendance.service';
import { SwimmerService } from '../../core/services/swimmer.service';
import { GroupService } from '../../core/services/group.service';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { BottomNavComponent } from '../../shared/components/bottom-nav/bottom-nav.component';
import { Swimmer } from '../../shared/models/swimmer.model';

@Component({
  selector: 'app-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, BottomNavComponent],
  templateUrl: './attendance.component.html',
  styles: []
})
export class AttendanceComponent {
  private swimmerService = inject(SwimmerService);
  readonly attendanceService = inject(AttendanceService);
  private groupService = inject(GroupService);
  private router = inject(Router);

  readonly today = new Date().toISOString().slice(0, 10);

  selectedDate = signal<string>(this.today);
  selectedGroup = signal<string>(localStorage.getItem('lastAttendanceGroup') ?? '');

  isLoading = signal(false);

  readonly groupOptions = this.groupService.groupNames;

  readonly groupSwimmers = computed(() => {
    const group = this.selectedGroup();
    if (!group) return [];
    return this.swimmerService.swimmers().filter(
      s => s.group === group && s.status === 'active'
    );
  });

  readonly allPresent = computed(() => {
    const swimmers = this.groupSwimmers();
    return swimmers.length > 0 && swimmers.every(s => this.attendanceService.presentIds().has(s.id));
  });

  readonly presentCount = computed(() => {
    return this.groupSwimmers().filter(s => this.attendanceService.presentIds().has(s.id)).length;
  });

  constructor() {
    effect(() => {
      const group = this.selectedGroup();
      const date = this.selectedDate();
      if (group && date) {
        localStorage.setItem('lastAttendanceGroup', group);
        this.isLoading.set(true);
        this.attendanceService.loadForGroupAndDate(group, date)
          .then(() => this.isLoading.set(false))
          .catch(() => this.isLoading.set(false));
      }
    });
  }

  async toggle(swimmer: Swimmer): Promise<void> {
    await this.attendanceService.toggle(swimmer, this.selectedDate(), this.selectedGroup());
  }

  async markAll(): Promise<void> {
    await this.attendanceService.markAllPresent(
      this.groupSwimmers(),
      this.selectedDate(),
      this.selectedGroup()
    );
  }

  async clearAll(): Promise<void> {
    await this.attendanceService.clearAll(this.selectedGroup(), this.selectedDate());
  }

  navigateToReport(): void {
    this.router.navigate(['/attendance/report']);
  }

  getInitials(name: string): string {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }
}
