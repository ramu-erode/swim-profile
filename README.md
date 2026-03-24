# SwimFlow - Swim Coach Daily Notes & Swimmer Management App

A Progressive Web App (PWA) built with Angular 21 for swim coaches to manage their team roster and record daily training notes with offline-first capabilities.

## Features

- ✅ **Swimmer Management**: Add, edit, and view detailed profiles for each swimmer
- ✅ **Daily Notes**: Record training observations and coach comments with timestamps
- ✅ **Offline-First**: All data stored locally in IndexedDB using Dexie.js
- ✅ **Background Sync**: Automatic synchronization with Supabase when online
- ✅ **Mobile-Optimized**: Responsive design built for phone and tablet use
- ✅ **Real-time Stats**: Track total swimmers, group counts, and activity metrics

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Angular 21.2.3 (standalone components) |
| State Management | Angular Signals (`signal`, `computed`, `effect`) |
| Local Database | Dexie.js 4.0 (IndexedDB wrapper) |
| Remote Database | Supabase (PostgreSQL) |
| Styling | Tailwind CSS 3.4 + Custom Design System |
| Icons | PrimeIcons 7.0 |
| Build Tool | Angular CLI (Vite-based esbuild) |

## Project Structure

```
src/app/
├── core/
│   ├── auth/           # Authentication service (placeholder for v1)
│   ├── db/             # Dexie database configuration
│   ├── services/       # Business logic (Swimmer, Note services)
│   ├── supabase/       # Supabase client wrapper
│   └── sync/           # Background sync orchestration
├── features/
│   ├── swimmers/       # Swimmer management screens
│   │   ├── swimmer-list/
│   │   ├── swimmer-form/
│   │   └── swimmer-detail/
│   └── notes/          # Daily notes screens
│       ├── note-entry/
│       └── daily-notes/
└── shared/
    ├── components/     # Reusable UI components
    │   ├── header/
    │   ├── bottom-nav/
    │   └── sync-status/
    └── models/         # TypeScript interfaces
```

## Getting Started

### Prerequisites

- Node.js 20.x or higher
- npm 10.x or higher

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm start

# App will be available at http://localhost:4200
```

### Build for Production

```bash
# Build optimized production bundle
npm run build

# Output will be in dist/swimflow/
```

## Supabase Setup

The app is configured to sync with Supabase. To set up your own instance:

1. Create a Supabase project at https://supabase.com
2. Update `src/environments/environment.ts` with your credentials:
   ```typescript
   export const environment = {
     production: false,
     supabaseUrl: 'YOUR_PROJECT_URL',
     supabaseAnonKey: 'YOUR_ANON_KEY',
   };
   ```

3. Create the database schema:

```sql
-- Swimmers table
CREATE TABLE swimmers (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  date_of_birth DATE,
  group_name TEXT,
  jersey_number INTEGER,
  stroke_specialty TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  profile_image_url TEXT,
  pb_time NUMERIC(6,2),
  pb_event TEXT,
  weekly_volume_meters INTEGER,
  attendance_percent NUMERIC(5,2),
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  deleted BOOLEAN DEFAULT FALSE
);

-- Notes table
CREATE TABLE notes (
  id UUID PRIMARY KEY,
  swimmer_id UUID REFERENCES swimmers(id),
  date DATE NOT NULL,
  content TEXT NOT NULL,
  tags TEXT[],
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  deleted BOOLEAN DEFAULT FALSE
);

-- Indexes for performance
CREATE INDEX notes_swimmer_date ON notes(swimmer_id, date DESC);
CREATE INDEX notes_updated_at ON notes(updated_at DESC);
CREATE INDEX swimmers_updated_at ON swimmers(updated_at DESC);
```

## Key Features Explained

### Offline-First Architecture

All data operations write to Dexie (IndexedDB) first, ensuring the app works without internet:

1. User action → Immediate write to Dexie → UI updates via signals
2. Background service detects "dirty" records (updatedAt > syncedAt)
3. When online, sync service pushes changes to Supabase
4. After successful sync, marks records as synced

### Signal-Based State Management

Using Angular 21's signal APIs for reactive state:

```typescript
// In services
private _swimmers = signal<Swimmer[]>([]);
readonly swimmers = this._swimmers.asReadonly();
readonly stats = computed(() => {
  // Derived state automatically updates
});
```

### Lazy-Loaded Routes

Each feature component loads on-demand for optimal performance:

- `/swimmers` → Swimmer list (roster view)
- `/swimmers/new` → Add new swimmer
- `/swimmers/:id` → Swimmer detail with notes feed
- `/swimmers/:id/edit` → Edit swimmer
- `/notes/new` → Create daily note
- `/notes/today` → View today's notes

## Design System

Custom design tokens defined in `src/styles.scss`:

- **Primary**: Navy (`#0D1B3E`)
- **Accent**: Cyan (`#00D4D8`)
- **Background**: Light Grey (`#F0F2F6`)
- **Font**: Lexend (Google Fonts)
- **Border Radius**: Pill-shaped inputs (`999px`)

## Development Guidelines

### Adding a New Feature

1. Create component: `ng g c features/your-feature/your-component`
2. Use signals for state: `signal()`, `computed()`, `effect()`
3. Add route in `app.routes.ts` with lazy loading
4. Follow existing patterns for Dexie operations

### Testing Offline Mode

1. Open Chrome DevTools → Network tab
2. Select "Offline" from throttling dropdown
3. Add/edit swimmers and notes
4. Data saves to IndexedDB immediately
5. Re-enable network → watch sync status indicator
6. Verify data appears in Supabase

## Known Limitations (v1)

- Single coach use (no multi-user authentication)
- No image upload (profile photos are placeholder URLs only)
- 500 character limit on notes
- Simple last-write-wins conflict resolution
- No PWA service worker (runs in browser only)

## Future Enhancements (Out of Scope for v1)

- [ ] Multi-coach support with role-based access
- [ ] Performance charts (timing history visualization)
- [ ] Note templates and tag suggestions
- [ ] Export notes to PDF
- [ ] PWA with Add to Home Screen
- [ ] Integration with timing capture systems
- [ ] AI-assisted note summaries

## Browser Support

- Chrome 90+
- Safari 14+
- Edge 90+
- Firefox 88+

## License

This project is built for demonstration purposes. See CLAUDE.md for full project context.

---

**Built with Angular 21 + Signals + Dexie + Supabase**
