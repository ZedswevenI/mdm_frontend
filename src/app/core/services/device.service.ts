import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse, DeviceListData, Device, CommandHistoryData } from '../models';

@Injectable({ providedIn: 'root' })
export class DeviceService {
  private api = inject(ApiService);

  getDevices(): Observable<ApiResponse<DeviceListData>> {
    return this.api.post<ApiResponse<DeviceListData>>('/api/web/devices/list');
  }

  getDevice(deviceId: string): Observable<ApiResponse<Device>> {
    return this.api.post<ApiResponse<Device>>('/api/web/devices/view', { deviceId });
  }

  getCommandHistory(deviceId: string, limit = 100): Observable<ApiResponse<CommandHistoryData>> {
    return this.api.post<ApiResponse<CommandHistoryData>>('/api/web/devices/command-history', { deviceId, limit });
  }
}
