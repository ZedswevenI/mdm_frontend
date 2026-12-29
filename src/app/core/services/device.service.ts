import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse, DeviceListData, Device, CommandHistoryData, DevicePolicyData, ActivityLogData, ActivitySummaryData } from '../models';

@Injectable({ providedIn: 'root' })
export class DeviceService {
  private api = inject(ApiService);

  getDevices(): Observable<ApiResponse<DeviceListData>> {
    return this.api.post<ApiResponse<DeviceListData>>('/api/web/devices/list');
  }

  getDevice(deviceId: string): Observable<ApiResponse<Device>> {
    return this.api.post<ApiResponse<Device>>('/api/web/devices/view', { deviceId });
  }

  deleteDevice(deviceId: string, force = false): Observable<ApiResponse<unknown>> {
    return this.api.post<ApiResponse<unknown>>('/api/web/devices/delete', { deviceId, force });
  }

  getCommandHistory(deviceId: string, limit = 100): Observable<ApiResponse<CommandHistoryData>> {
    return this.api.post<ApiResponse<CommandHistoryData>>('/api/web/devices/command-history', { deviceId, limit });
  }

  getDevicePolicy(deviceId: string): Observable<ApiResponse<DevicePolicyData>> {
    return this.api.post<ApiResponse<DevicePolicyData>>('/api/web/devices/device-policy', { deviceId });
  }

  getActivityLog(deviceId: string, filters: { activityType?: string; from?: string; to?: string; page?: number; limit?: number } = {}): Observable<ApiResponse<ActivityLogData>> {
    return this.api.post<ApiResponse<ActivityLogData>>('/api/web/devices/activity-log', { deviceId, ...filters });
  }

  getActivitySummary(deviceId: string): Observable<ApiResponse<ActivitySummaryData>> {
    return this.api.post<ApiResponse<ActivitySummaryData>>('/api/web/devices/activity-summary', { deviceId });
  }
}
