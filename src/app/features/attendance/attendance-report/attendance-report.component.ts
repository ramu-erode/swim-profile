import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AttendanceService } from '../../../core/services/attendance.service';
import { SwimmerService } from '../../../core/services/swimmer.service';
import { GroupService } from '../../../core/services/group.service';
import { HeaderComponent } from '../../../shared/components/header/header.component';
import { BottomNavComponent } from '../../../shared/components/bottom-nav/bottom-nav.component';

interface ReportRow {
  name: string;
  attended: number;
  total: number;
  percent: number;
}

@Component({
  selector: 'app-attendance-report',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, BottomNavComponent],
  templateUrl: './attendance-report.component.html',
  styles: []
})
export class AttendanceReportComponent {
  private attendanceService = inject(AttendanceService);
  private swimmerService = inject(SwimmerService);
  private groupService = inject(GroupService);
  private router = inject(Router);

  readonly groupOptions = this.groupService.groupNames;

  // Inputs
  selectedGroup = signal<string>('');
  fromDate = signal<string>(this.daysAgo(30));
  toDate = signal<string>(this.today());

  // Report state
  isGenerating = signal(false);
  rows = signal<ReportRow[]>([]);
  totalSessions = signal(0);
  generated = signal(false);
  copied = signal(false);

  readonly maxDate = this.today();

  readonly hasValidInput = computed(() =>
    !!this.selectedGroup() &&
    !!this.fromDate() &&
    !!this.toDate() &&
    this.fromDate() <= this.toDate()
  );

  readonly whatsappMessage = computed(() => {
    if (!this.generated() || this.rows().length === 0) return '';

    const from = this.formatDate(this.fromDate());
    const to = this.formatDate(this.toDate());
    const sessions = this.totalSessions();

    const lines = [
      `*Attendance Report - ${this.selectedGroup()}*`,
      `${from} - ${to} (${sessions} session${sessions !== 1 ? 's' : ''})`,
      '',
      ...this.rows().map(r =>
        `${r.name}: ${r.attended}/${r.total} (${r.percent}%)`
      ),
    ];

    return lines.join('\n');
  });

  goBack(): void {
    this.router.navigate(['/attendance']);
  }

  async generate(): Promise<void> {
    if (!this.hasValidInput() || this.isGenerating()) return;

    this.isGenerating.set(true);
    this.generated.set(false);
    this.copied.set(false);

    try {
      const group = this.selectedGroup();
      const from = this.fromDate();
      const to = this.toDate();

      const [report, swimmers] = await Promise.all([
        this.attendanceService.getGroupReport(group, from, to),
        Promise.resolve(
          this.swimmerService.swimmers().filter(
            s => s.group === group && s.status === 'active'
          )
        )
      ]);

      const { totalSessions, attendedBySwimmer } = report;

      const rows: ReportRow[] = swimmers
        .map(s => {
          const attended = attendedBySwimmer[s.id] ?? 0;
          const percent = totalSessions > 0
            ? Math.round((attended / totalSessions) * 100)
            : 0;
          return { name: s.name, attended, total: totalSessions, percent };
        })
        .sort((a, b) => b.percent - a.percent || a.name.localeCompare(b.name));

      this.rows.set(rows);
      this.totalSessions.set(totalSessions);
      this.generated.set(true);
    } finally {
      this.isGenerating.set(false);
    }
  }

  async copyToClipboard(): Promise<void> {
    const message = this.whatsappMessage();
    if (!message) return;

    await navigator.clipboard.writeText(message);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2500);
  }

  private today(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private daysAgo(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().slice(0, 10);
  }

  private formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }
}
