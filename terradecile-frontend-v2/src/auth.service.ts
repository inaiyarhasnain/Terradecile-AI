import { Injectable, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService, AuthResponse } from './api.service';

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Commercial Director',
  MANAGER: 'Regional Manager',
  REP: 'Sales Rep',
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly currentSession = signal<AuthResponse | null>(this.api.loadSession());
  readonly session = this.currentSession.asReadonly();
  readonly isAuthenticated = computed(() => this.currentSession() !== null);

  constructor(private readonly api: ApiService, private readonly router: Router) {
    this.api.setUnauthorizedHandler(() => {
      this.signOut();
      void this.router.navigateByUrl('/login');
    });
  }

  async signIn(email: string, password: string): Promise<AuthResponse> {
    return this.store(await this.api.login(email, password));
  }

  async signUp(fullName: string, email: string, password: string, role: 'REP'): Promise<AuthResponse> {
    return this.store(await this.api.register(fullName, email, password, role));
  }

  signOut(): void {
    this.api.saveSession(null);
    this.currentSession.set(null);
  }

  private store(response: AuthResponse): AuthResponse {
    this.api.saveSession(response);
    this.currentSession.set(response);
    return response;
  }
}

export function canBalance(session: AuthResponse | null): boolean {
  return session?.role === 'ADMIN' || session?.role === 'MANAGER';
}
