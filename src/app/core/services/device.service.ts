import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { SettingsService } from './settings.service';
import { Device, DeviceListResponse, CommandLog } from '../models';

@Injectable({ providedIn: 'root' })
export class DeviceService {
  private http = inject(HttpClient);
  private settings = inject(SettingsService);

  private get base() { return this.settings.baseUrl(); }

  getDevices(): Observable<DeviceListResponse> {
    return this.http.get<DeviceListResponse>(`${this.base}/api/devices`);
  }

  getDevice(deviceId: string): Observable<Device> {
    return this.http.get<Device>(`${this.base}/api/devices/${deviceId}`);
  }

  getCommandHistory(deviceId: string): Observable<CommandLog[]> {
    return this.http.get<CommandLog[]>(`${this.base}/api/devices/${deviceId}/commands`);
  }
}
