import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';
import { Swimmer } from '../../shared/models/swimmer.model';
import { Note } from '../../shared/models/note.model';
import { AttendanceRecord } from '../../shared/models/attendance.model';
import { Group } from '../../shared/models/group.model';

@Injectable({
  providedIn: 'root'
})
export class SupabaseService {
  private supabase: SupabaseClient;

  constructor() {
    this.supabase = createClient(
      environment.supabaseUrl,
      environment.supabaseAnonKey
    );
  }

  /**
   * Upsert a swimmer to Supabase
   */
  async upsertSwimmer(swimmer: Swimmer): Promise<void> {
    try {
      const dbRecord = this.mapSwimmerToDb(swimmer);

      const { error } = await this.supabase
        .from('swimmers')
        .upsert(dbRecord, { onConflict: 'id' });

      if (error) throw error;
    } catch (error) {
      console.error('Error upserting swimmer to Supabase:', error);
      throw error;
    }
  }

  /**
   * Upsert a note to Supabase
   */
  async upsertNote(note: Note): Promise<void> {
    try {
      const dbRecord = this.mapNoteToDb(note);

      const { error } = await this.supabase
        .from('notes')
        .upsert(dbRecord, { onConflict: 'id' });

      if (error) throw error;
    } catch (error) {
      console.error('Error upserting note to Supabase:', error);
      throw error;
    }
  }

  /**
   * Fetch all swimmers from Supabase
   */
  async fetchSwimmers(): Promise<Swimmer[]> {
    try {
      const { data, error } = await this.supabase
        .from('swimmers')
        .select('*')
        .eq('deleted', false)
        .order('name');

      if (error) throw error;

      return (data || []).map(record => this.mapSwimmerFromDb(record));
    } catch (error) {
      console.error('Error fetching swimmers from Supabase:', error);
      throw error;
    }
  }

  /**
   * Fetch all notes from Supabase
   */
  async fetchNotes(): Promise<Note[]> {
    try {
      const { data, error } = await this.supabase
        .from('notes')
        .select('*')
        .eq('deleted', false)
        .order('date', { ascending: false });

      if (error) throw error;

      return (data || []).map(record => this.mapNoteFromDb(record));
    } catch (error) {
      console.error('Error fetching notes from Supabase:', error);
      throw error;
    }
  }

  /**
   * Fetch notes for a specific swimmer
   */
  async fetchNotesBySwimmer(swimmerId: string): Promise<Note[]> {
    try {
      const { data, error } = await this.supabase
        .from('notes')
        .select('*')
        .eq('swimmer_id', swimmerId)
        .eq('deleted', false)
        .order('date', { ascending: false });

      if (error) throw error;

      return (data || []).map(record => this.mapNoteFromDb(record));
    } catch (error) {
      console.error('Error fetching notes for swimmer from Supabase:', error);
      throw error;
    }
  }

  /**
   * Upsert a group to Supabase
   */
  async upsertGroup(group: Group): Promise<void> {
    try {
      const { error } = await this.supabase
        .from('groups')
        .upsert({
          id: group.id,
          name: group.name,
          order: group.order,
          created_at: group.createdAt,
          updated_at: group.updatedAt,
          deleted: group._deleted || false
        }, { onConflict: 'id' });

      if (error) throw error;
    } catch (error) {
      console.error('Error upserting group to Supabase:', error);
      throw error;
    }
  }

  /**
   * Upsert an attendance record to Supabase
   */
  async upsertAttendance(record: AttendanceRecord): Promise<void> {
    try {
      const dbRecord = this.mapAttendanceToDb(record);

      const { error } = await this.supabase
        .from('attendance')
        .upsert(dbRecord, { onConflict: 'id' });

      if (error) throw error;
    } catch (error) {
      console.error('Error upserting attendance to Supabase:', error);
      throw error;
    }
  }

  // ===== MAPPING HELPERS =====

  /**
   * Map Swimmer from TypeScript (camelCase) to Database (snake_case)
   */
  private mapSwimmerToDb(swimmer: Swimmer): any {
    return {
      id: swimmer.id,
      name: swimmer.name,
      date_of_birth: swimmer.dateOfBirth || null,
      group_name: swimmer.group || null,
      jersey_number: swimmer.jerseyNumber || null,
      stroke_specialty: swimmer.strokeSpecialty || null,
      status: swimmer.status,
      profile_image_url: swimmer.profileImageUrl || null,
      pb_time: swimmer.pbTime || null,
      pb_event: swimmer.pbEvent || null,
      weekly_volume_meters: swimmer.weeklyVolumeMeters || null,
      attendance_percent: swimmer.attendancePercent || null,
      created_at: swimmer.createdAt,
      updated_at: swimmer.updatedAt,
      deleted: swimmer._deleted || false
    };
  }

  /**
   * Map Swimmer from Database (snake_case) to TypeScript (camelCase)
   */
  private mapSwimmerFromDb(record: any): Swimmer {
    return {
      id: record.id,
      name: record.name,
      dateOfBirth: record.date_of_birth,
      group: record.group_name,
      jerseyNumber: record.jersey_number,
      strokeSpecialty: record.stroke_specialty,
      status: record.status,
      profileImageUrl: record.profile_image_url,
      pbTime: record.pb_time,
      pbEvent: record.pb_event,
      weeklyVolumeMeters: record.weekly_volume_meters,
      attendancePercent: record.attendance_percent,
      createdAt: record.created_at,
      updatedAt: record.updated_at,
      syncedAt: new Date().toISOString(), // Mark as synced since we just fetched it
      _deleted: record.deleted
    };
  }

  /**
   * Map Note from TypeScript (camelCase) to Database (snake_case)
   */
  private mapNoteToDb(note: Note): any {
    return {
      id: note.id,
      swimmer_id: note.swimmerId,
      date: note.date,
      content: note.content,
      tags: note.tags || [],
      created_at: note.createdAt,
      updated_at: note.updatedAt,
      deleted: note._deleted || false
    };
  }

  /**
   * Map Note from Database (snake_case) to TypeScript (camelCase)
   */
  private mapNoteFromDb(record: any): Note {
    return {
      id: record.id,
      swimmerId: record.swimmer_id,
      date: record.date,
      content: record.content,
      tags: record.tags,
      createdAt: record.created_at,
      updatedAt: record.updated_at,
      syncedAt: new Date().toISOString(),
      _deleted: record.deleted
    };
  }

  /**
   * Map AttendanceRecord from TypeScript (camelCase) to Database (snake_case)
   */
  private mapAttendanceToDb(record: AttendanceRecord): any {
    return {
      id: record.id,
      swimmer_id: record.swimmerId,
      date: record.date,
      group_name: record.group,
      created_at: record.createdAt,
      updated_at: record.updatedAt,
      deleted: record._deleted || false
    };
  }
}
