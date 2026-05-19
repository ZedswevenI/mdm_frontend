import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { SettingsService } from './settings.service';
import { CommandRequest, CommandResponse, BroadcastResponse } from '../models';

@Injectable({ providedIn: 'root' })
export class CommandService {
  private http = inject(HttpClient);
  private settings = inject(SettingsService);

  private get base() { return this.settings.baseUrl(); }

  sendCommand(deviceId: string, command: CommandRequest): Observable<CommandResponse> {
    return this.http.post<CommandResponse>(
      `${this.base}/api/commands/${deviceId}`,
      command
    );
  }

  broadcastCommand(command: CommandRequest): Observable<BroadcastResponse> {
    return this.http.post<BroadcastResponse>(
      `${this.base}/api/commands/broadcast/all`,
      command
    );
  }
}
