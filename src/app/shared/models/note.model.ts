export interface Note {
  id: string;                  // UUID (generated client-side)
  swimmerId: string;           // FK → Swimmer.id
  date: string;                // ISO date (YYYY-MM-DD) — the practice date
  content: string;             // Free-text coach note
  tags?: string[];             // Optional: ["technique", "endurance", "kick"]
  createdAt: string;           // ISO datetime
  updatedAt: string;
  syncedAt?: string;           // Last successful Supabase sync
  _deleted?: boolean;          // Soft-delete flag for sync
}

export const NOTE_TAGS = [
  'technique',
  'endurance',
  'kick',
  'starts',
  'turns',
  'race-pace',
  'recovery',
  'strength',
  'drills',
  'mental'
] as const;

export type NoteTag = typeof NOTE_TAGS[number];
