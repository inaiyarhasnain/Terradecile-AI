import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from './environments/environment';

export interface AuthResponse {
  token: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'MANAGER' | 'REP';
}

export interface Territory {
  id: number;
  terrNbr: string;
  terrName: string;
  regionName: string;
  activeDoctorTarget: number;
  doctorCount: number;
  zipCount: number;
  repId: string;
  repName: string;
  status: 'OVERLOAD' | 'BALANCED' | 'UNDERLOAD';
}

export interface Rep {
  id: number;
  repId: string;
  name: string;
  email: string;
  terrNbr: string;
  terrName: string;
  status: 'ACTIVE' | 'INACTIVE';
  nrx: number;
  continueRx: number;
  trx: number;
  rank: number;
}

export interface Zip {
  zipCode: string;
  terrNbr: string;
  terrName: string;
  doctorCount: number;
  latitude: number;
  longitude: number;
  repId: string;
  repName: string;
  topDrug: string;
  trx: number;
}

export interface Summary {
  totalTrx: number;
  totalNrx: number;
  nrxSharePct: number;
  targetedHcps: number;
  territoryCount: number;
  idealPerTerritory: number;
  imbalancePct: number;
  imbalanceLabel: string;
  trxTrendPct: number;
}

export interface ProductSeries {
  drugName: string;
  weeklyTrx: number[];
  totalTrx: number;
}

export interface WeeklyProducts {
  weeks: string[];
  products: ProductSeries[];
}

export interface BalanceResult {
  beforeImbalancePct: number;
  afterImbalancePct: number;
  zipsMoved: number;
  message: string;
  territories: Territory[];
}

export interface RosterAssignment {
  repId: string;
  repName: string;
  terrNbr: string;
  territoryName: string;
}

export interface SalesImportError {
  rowNumber: number;
  message: string;
}

export interface SalesImportJob {
  id: number;
  fileName: string;
  status: string;
  totalRows: number;
  acceptedRows: number;
  rejectedRows: number;
  createdAt: string;
}

export interface SalesImportResult {
  importJob: SalesImportJob;
  errors: SalesImportError[];
}

export interface CurrentUser {
  email: string;
  fullName: string;
  role: AuthResponse['role'];
}

const SESSION_KEY = 'terradecile.session';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private unauthorizedHandler: () => void = () => undefined;
  private readonly baseUrl = environment.apiUrl;

  constructor(private readonly http: HttpClient) {}

  setUnauthorizedHandler(handler: () => void): void {
    this.unauthorizedHandler = handler;
  }

  loadSession(): AuthResponse | null {
    try {
      const session = localStorage.getItem(SESSION_KEY);
      return session ? JSON.parse(session) as AuthResponse : null;
    } catch {
      return null;
    }
  }

  saveSession(session: AuthResponse | null): void {
    if (session) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }

  login(email: string, password: string): Promise<AuthResponse> {
    return this.post<AuthResponse>('/auth/login', { email, password });
  }

  register(fullName: string, email: string, password: string, role: 'REP'): Promise<AuthResponse> {
    return this.post<AuthResponse>('/auth/register', { fullName, email, password, role });
  }

  currentUser(): Promise<CurrentUser> {
    return this.request('/users/me');
  }

  publicOverview(): Promise<unknown> {
    return this.request('/public/overview');
  }

  summary(): Promise<Summary> {
    return this.request('/analytics/summary');
  }

  weeklyProducts(): Promise<WeeklyProducts> {
    return this.request('/analytics/weekly-products');
  }

  territories(): Promise<Territory[]> {
    return this.request('/territories');
  }

  zips(): Promise<Zip[]> {
    return this.request('/zips');
  }

  reps(): Promise<Rep[]> {
    return this.request('/reps');
  }

  leaderboard(): Promise<Rep[]> {
    return this.request('/analytics/leaderboard');
  }

  autoBalance(): Promise<BalanceResult> {
    return this.post<BalanceResult>('/territories/auto-balance');
  }

  resetAlignment(): Promise<BalanceResult> {
    return this.post<BalanceResult>('/territories/reset');
  }

  assignRepresentative(repId: string, terrNbr: string): Promise<RosterAssignment> {
    return this.request(`/reps/${encodeURIComponent(repId)}/territory`, {
      method: 'PUT',
      body: JSON.stringify({ terrNbr }),
    });
  }

  salesImportHistory(): Promise<SalesImportJob[]> {
    return this.request('/sales/imports');
  }

  async uploadSalesCsv(file: File): Promise<SalesImportResult> {
    const session = this.loadSession();
    const data = new FormData();
    data.append('file', file);
    const headers: Record<string, string> = {};
    if (session) headers['Authorization'] = `Bearer ${session.token}`;
    try {
      return await firstValueFrom(this.http.post<SalesImportResult>(`${this.baseUrl}/sales/imports`, data, { headers }));
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 0) {
          throw new Error('Cannot reach the server. Make sure the backend is running on port 8085.');
        }
        if (error.status === 401 && session) {
          this.unauthorizedHandler();
          throw new Error('Your session has expired. Please sign in again.');
        }
        const body = error.error as { message?: string } | null;
        throw new Error((body && body.message) || `Upload failed (${error.status})`);
      }
      throw error;
    }
  }

  private post<T>(path: string, data?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: 'POST',
      body: data === undefined ? undefined : JSON.stringify(data),
    });
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const session = this.loadSession();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (session) headers['Authorization'] = `Bearer ${session.token}`;
    try {
      return await firstValueFrom(this.http.request<T>(options.method || 'GET', this.baseUrl + path, {
        body: options.body,
        headers,
      }));
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 0) {
          throw new Error('Cannot reach the server. Make sure the backend is running on port 8085.');
        }
        if (error.status === 401 && session && !path.startsWith('/auth/')) {
          this.unauthorizedHandler();
          throw new Error('Your session has expired. Please sign in again.');
        }
        const body = error.error as { message?: string } | null;
        throw new Error((body && body.message) || `Request failed (${error.status})`);
      }
      throw error;
    }
  }
}
