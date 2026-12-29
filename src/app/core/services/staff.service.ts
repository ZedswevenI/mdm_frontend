import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../models';

export type StaffCodePurpose = 'maintenance' | 'pin' | 'exam';

/** What staff do for tablets in their hands: setup codes and the codes that open a tablet, also without internet. */
@Injectable({ providedIn: 'root' })
export class StaffService {
  private api = inject(ApiService);

  createSetupCode(body: { label: string; maxUses: number; hours: number }): Observable<ApiResponse<{ token: string; expiresAt: string }>> {
    return this.api.post('/api/web/v2/enrollment/create', body);
  }

  withdrawSetupCodes(): Observable<ApiResponse<{ revoked: number }>> {
    return this.api.post('/api/web/v2/enrollment/revoke-all');
  }

  createStaffCode(deviceId: string, purpose: StaffCodePurpose, reason: string): Observable<ApiResponse<{ code: string; validMinutes: number }>> {
    return this.api.post('/api/web/v2/recovery-code', { deviceId, purpose, reason });
  }
}
