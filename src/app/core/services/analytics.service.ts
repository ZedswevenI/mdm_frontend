import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse, ActivityLogData, ActivitySummaryData } from '../models';

export interface SystemAnalyticsData {
  devices: {
    total: number;
    online: number;
    offline: number;
    locked: number;
    neverConnected: number;
    connectionsToday: number;
  };
  students: {
    total: number;
    active: number;
    mappedToDevice: number;
    tabAccessEnabled: number;
  };
  policies: {
    total: number;
    appliedToDevices: number;
    pendingOnDevices: number;
  };
  commands: {
    stats: { _id: string; count: number }[];
    topCommands: { _id: string; count: number }[];
  };
  activity: {
    mostActiveDevices: { _id: string; count: number }[];
    breakdown: { _id: string; count: number }[];
    securityEvents: number;
  };
}

export interface DeviceAnalyticsData {
  device: unknown;
  student: unknown;
  policy: unknown;
  activityCounts: { _id: string; count: number }[];
  commandStats: { _id: string; count: number }[];
  appUsage: { _id: string; count: number }[];
  connectionHistory: unknown[];
  securityEvents: unknown[];
  batteryEvents: unknown[];
}

export interface ActivityFilters {
  deviceId?: string;
  activityType?: string;
  source?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private api = inject(ApiService);

  getSystemAnalytics(from?: string, to?: string): Observable<ApiResponse<SystemAnalyticsData>> {
    const body: Record<string, string> = {};
    if (from) body['from'] = from;
    if (to) body['to'] = to;
    return this.api.post<ApiResponse<SystemAnalyticsData>>('/api/web/analytics/system', body);
  }

  getDeviceAnalytics(deviceId: string, from?: string, to?: string): Observable<ApiResponse<DeviceAnalyticsData>> {
    const body: Record<string, string> = { deviceId };
    if (from) body['from'] = from;
    if (to) body['to'] = to;
    return this.api.post<ApiResponse<DeviceAnalyticsData>>('/api/web/analytics/device', body);
  }

  getActivityLog(filters: ActivityFilters): Observable<ApiResponse<ActivityLogData>> {
    return this.api.post<ApiResponse<ActivityLogData>>('/api/web/devices/activity-log', filters);
  }

  getActivitySummary(deviceId: string): Observable<ApiResponse<ActivitySummaryData>> {
    return this.api.post<ApiResponse<ActivitySummaryData>>('/api/web/devices/activity-summary', { deviceId });
  }

  // Fetch all records for export (high limit)
  exportActivityLog(filters: ActivityFilters): Observable<ApiResponse<ActivityLogData>> {
    return this.api.post<ApiResponse<ActivityLogData>>('/api/web/devices/activity-log', {
      ...filters,
      page: 1,
      limit: 10000
    });
  }
}
