import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/swimmers',
    pathMatch: 'full'
  },
  {
    path: 'swimmers',
    loadComponent: () =>
      import('./features/swimmers/swimmer-list/swimmer-list.component').then(
        m => m.SwimmerListComponent
      )
  },
  {
    path: 'swimmers/new',
    loadComponent: () =>
      import('./features/swimmers/swimmer-form/swimmer-form.component').then(
        m => m.SwimmerFormComponent
      )
  },
  {
    path: 'swimmers/:id',
    loadComponent: () =>
      import('./features/swimmers/swimmer-detail/swimmer-detail.component').then(
        m => m.SwimmerDetailComponent
      )
  },
  {
    path: 'swimmers/:id/edit',
    loadComponent: () =>
      import('./features/swimmers/swimmer-form/swimmer-form.component').then(
        m => m.SwimmerFormComponent
      )
  },
  {
    path: 'notes/new',
    loadComponent: () =>
      import('./features/notes/note-entry/note-entry.component').then(
        m => m.NoteEntryComponent
      )
  },
  {
    path: 'notes/:id/edit',
    loadComponent: () =>
      import('./features/notes/note-entry/note-entry.component').then(
        m => m.NoteEntryComponent
      )
  },
  {
    path: 'notes/today',
    loadComponent: () =>
      import('./features/notes/daily-notes/daily-notes.component').then(
        m => m.DailyNotesComponent
      )
  },
  {
    path: 'groups',
    loadComponent: () =>
      import('./features/groups/groups.component').then(
        m => m.GroupsComponent
      )
  },
  {
    path: 'attendance',
    loadComponent: () =>
      import('./features/attendance/attendance.component').then(
        m => m.AttendanceComponent
      )
  },
  {
    path: 'attendance/report',
    loadComponent: () =>
      import('./features/attendance/attendance-report/attendance-report.component').then(
        m => m.AttendanceReportComponent
      )
  },
  {
    path: '**',
    redirectTo: '/swimmers'
  }
];
