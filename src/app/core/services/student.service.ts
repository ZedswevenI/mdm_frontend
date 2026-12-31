import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse, StudentListData, StudentViewData } from '../models';

@Injectable({ providedIn: 'root' })
export class StudentService {
  private api = inject(ApiService);

  syncStudents(batchId?: string, confirmLargeChange = false): Observable<ApiResponse<{ batchesUpserted: number; studentsUpserted: number; syncedAt: string }>> {
    return this.api.post('/api/web/students/sync', { ...(batchId ? { batchId } : {}), confirmLargeChange });
  }

  listStudents(filters: { batchId?: string; deviceId?: string; isActive?: boolean; search?: string; page?: number; limit?: number } = {}): Observable<ApiResponse<StudentListData>> {
    return this.api.post('/api/web/students/list', filters);
  }

  viewStudent(studentId: string): Observable<ApiResponse<StudentViewData>> {
    return this.api.post('/api/web/students/view', { studentId });
  }

  assignDevice(studentId: string, deviceId: string): Observable<ApiResponse<unknown>> {
    return this.api.post('/api/web/students/assign-device', { studentId, deviceId });
  }

  unassignDevice(studentId: string): Observable<ApiResponse<unknown>> {
    return this.api.post('/api/web/students/unassign-device', { studentId });
  }

  toggleTabAccess(studentId: string, tabAccessEnabled: boolean): Observable<ApiResponse<unknown>> {
    return this.api.post('/api/web/students/toggle-access', { studentId, tabAccessEnabled });
  }

  remapBatch(studentId: string, batchId: string): Observable<ApiResponse<{ studentId: string; previousBatchId: string; batchId: string; batchName: string }>> {
    return this.api.post('/api/web/students/remap-batch', { studentId, batchId });
  }
}
