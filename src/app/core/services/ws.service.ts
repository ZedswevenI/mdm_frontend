import { Injectable, inject, OnDestroy } from '@angular/core';
import { Subject, Observable } from 'rxjs';
import { SettingsService } from './settings.service';

export interface WsMessage {
  event: string;
  [key: string]: unknown;
}

@Injectable({ providedIn: 'root' })
export class WsService implements OnDestroy {
  private settings = inject(SettingsService);
  private sockets = new Map<string, WebSocket>();
  private messages$ = new Subject<{ deviceId: string; msg: WsMessage }>();

  get messages(): Observable<{ deviceId: string; msg: WsMessage }> {
    return this.messages$.asObservable();
  }

  connect(deviceId: string): void {
    if (this.sockets.has(deviceId)) return;

    const wsUrl = this.settings.baseUrl()
      .replace(/^http/, 'ws')
      .replace(/\/$/, '');

    const ws = new WebSocket(`${wsUrl}/ws/${deviceId}`);

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as WsMessage;
        this.messages$.next({ deviceId, msg });
      } catch { /* ignore malformed */ }
    };

    ws.onclose = () => { this.sockets.delete(deviceId); };
    ws.onerror = () => { this.sockets.delete(deviceId); };

    this.sockets.set(deviceId, ws);
  }

  disconnect(deviceId: string): void {
    const ws = this.sockets.get(deviceId);
    if (ws) { ws.close(); this.sockets.delete(deviceId); }
  }

  disconnectAll(): void {
    this.sockets.forEach(ws => ws.close());
    this.sockets.clear();
  }

  ngOnDestroy(): void {
    this.disconnectAll();
    this.messages$.complete();
  }
}
