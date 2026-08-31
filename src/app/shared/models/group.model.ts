export interface Group {
  id: string;        // UUID (client-side generated)
  name: string;
  order: number;     // Display order in dropdowns and lists
  createdAt: string;
  updatedAt: string;
  syncedAt?: string;
  _deleted?: boolean;
}
