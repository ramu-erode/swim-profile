import { Injectable, signal } from '@angular/core';

export interface User {
  id: string;
  email?: string;
  name?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  // For v1, we assume a single coach is always authenticated
  private _isAuthenticated = signal<boolean>(true);
  private _currentUser = signal<User>({
    id: 'coach-1',
    email: 'coach@swimflow.app',
    name: 'Coach'
  });

  // Public readonly signals
  readonly isAuthenticated = this._isAuthenticated.asReadonly();
  readonly currentUser = this._currentUser.asReadonly();

  constructor() {
    // In future versions, check for existing session on startup
  }

  /**
   * Placeholder login method (no-op for v1)
   */
  async login(email: string, password: string): Promise<void> {
    // TODO: Implement Supabase auth in v2
    console.log('Login called (no-op in v1)');
    this._isAuthenticated.set(true);
  }

  /**
   * Placeholder logout method (no-op for v1)
   */
  async logout(): Promise<void> {
    // TODO: Implement Supabase auth in v2
    console.log('Logout called (no-op in v1)');
    this._isAuthenticated.set(false);
  }
}
