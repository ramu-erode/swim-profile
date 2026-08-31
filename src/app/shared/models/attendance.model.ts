export interface AttendanceRecord {
  id: string;        // Deterministic: `${swimmerId}_${date}`
  swimmerId: string; // FK → Swimmer.id
  date: string;      // ISO date YYYY-MM-DD (the practice date)
  group: string;     // Denormalised group snapshot at time of marking
  createdAt: string;
  updatedAt: string;
  syncedAt?: string;
  _deleted?: boolean; // Soft-delete tombstone for sync propagation
}
