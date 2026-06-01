import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse, SendCommandRequest, CommandData, BroadcastData, CommandRequest } from '../models';

@Injectable({ providedIn: 'root' })
export class CommandService {
  private api = inject(ApiService);

  sendCommand(deviceId: string, command: CommandRequest): Observable<ApiResponse<CommandData>> {
    const body: SendCommandRequest = { deviceId, type: command.type, payload: command.payload };
    return this.api.post<ApiResponse<CommandData>>('/api/web/commands/send', body);
  }

  requestScreenshot(deviceId: string): Observable<ApiResponse<CommandData>> {
    const body: SendCommandRequest = { deviceId, type: 'REQUEST_SCREENSHOT', payload: {} };
    return this.api.post<ApiResponse<CommandData>>('/api/web/commands/send', body);
  }

  broadcastCommand(command: CommandRequest): Observable<ApiResponse<BroadcastData>> {
    return this.api.post<ApiResponse<BroadcastData>>('/api/web/commands/broadcast', command);
  }
}
