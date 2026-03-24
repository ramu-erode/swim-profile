export interface Swimmer {
  id: string;                    // UUID (generated client-side)
  name: string;
  dateOfBirth?: string;          // ISO date string (YYYY-MM-DD)
  group?: string;                // Training group e.g. "Elite Performance", "Senior", "Junior"
  jerseyNumber?: number;         // Squad jersey / lane number
  strokeSpecialty?: string;      // e.g. "Butterfly", "Freestyle"
  status: 'active' | 'inactive'; // Shown as Active/Inactive badge on detail screen
  profileImageUrl?: string;      // Uploaded photo or avatar URL
  // Stats (derived or manually entered)
  pbTime?: number;               // Personal best time in seconds e.g. 54.2 (100m Fly)
  pbEvent?: string;              // Event label e.g. "100M FLY"
  weeklyVolumeMeters?: number;   // e.g. 12500
  attendancePercent?: number;    // e.g. 98
  createdAt: string;             // ISO datetime
  updatedAt: string;
  syncedAt?: string;             // Last successful Supabase sync
  _deleted?: boolean;            // Soft-delete flag for sync
}

export const SWIM_GROUPS = [
  'Level 1',
  'Level 2',
  'Level 3',
  'Level 4',
  'Level 5',
  'Level 6',
  'Level 7',
  'Level 8',
  'Level 9',
  
  
] as const;

export const STROKE_SPECIALTIES = [
  'Freestyle',
  'Backstroke',
  'Breaststroke',
  'Butterfly',
  'Individual Medley',
  'All Strokes'
] as const;

export type SwimGroup = typeof SWIM_GROUPS[number];
export type StrokeSpecialty = typeof STROKE_SPECIALTIES[number];
