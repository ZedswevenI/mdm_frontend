import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse, UserListData, MdmUser } from '../models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private api = inject(ApiService);

  createUser(body: { full_name: string; email: string; phone: string; password: string; role: string }): Observable<ApiResponse<unknown>> {
    return this.api.post('/api/web/users/create', body);
  }

  listUsers(filters: { role?: string; isActive?: boolean } = {}): Observable<ApiResponse<UserListData>> {
    return this.api.post('/api/web/users/list', filters);
  }

  viewUser(userId: string): Observable<ApiResponse<MdmUser>> {
    return this.api.post('/api/web/users/view', { userId });
  }

  updateUser(body: { userId: string; full_name?: string; email?: string; phone?: string; role?: string }): Observable<ApiResponse<unknown>> {
    return this.api.post('/api/web/users/update', body);
  }

  /** For somebody who has lost the phone with the login codes. */
  resetLoginCodes(userId: string): Observable<ApiResponse<unknown>> {
    return this.api.post('/api/web/users/reset-mfa', { userId });
  }

  toggleUser(userId: string, isActive: boolean): Observable<ApiResponse<unknown>> {
    return this.api.post('/api/web/users/toggle', { userId, isActive });
  }
}
