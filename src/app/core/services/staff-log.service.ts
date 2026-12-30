import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../models';

export interface StaffLogEntry {
  at: string;
  userId: string;
  name: string;
  role?: string;
  action: string;
  details: Record<string, string | number | boolean>;
  result: 'done' | 'refused' | 'failed';
  ip?: string;
}
export interface StaffLogPage { total: number; page: number; entries: StaffLogEntry[]; names: Record<string, string>; }
export interface StaffLogFilter { userId?: string; action?: string; result?: string; from?: string; to?: string; page?: number; limit?: number; }

@Injectable({ providedIn: 'root' })
export class StaffLogService {
  private api = inject(ApiService);
  list(filter: StaffLogFilter): Observable<ApiResponse<StaffLogPage>> { return this.api.post('/api/web/staff-log/list', filter); }
}
