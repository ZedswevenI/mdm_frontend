// import { Injectable, inject, OnDestroy } from '@angular/core';
// import { Subject, Observable } from 'rxjs';
// import { SettingsService } from './settings.service';

// export interface WsMessage { event: string; [key: string]: unknown; }

// @Injectable({ providedIn: 'root' })
// export class WsService implements OnDestroy {
//   private settings = inject(SettingsService);
//   private sockets  = new Map<string, WebSocket>();
//   private messages$ = new Subject<{ deviceId: string; msg: WsMessage }>();

//   get messages(): Observable<{ deviceId: string; msg: WsMessage }> {
//     return this.messages$.asObservable();
//   }

//   connect(deviceId: string): void {
//     if (this.sockets.has(deviceId)) return;
//     const wsUrl = this.settings.baseUrl().replace(/^http/, 'ws').replace(/\/$/, '');
//     const ws = new WebSocket(`${wsUrl}/ws/${deviceId}`);
//     ws.onmessage = (e) => {
//       try { this.messages$.next({ deviceId, msg: JSON.parse(e.data) }); } catch { /**/ }
//     };
//     ws.onclose = () => this.sockets.delete(deviceId);
//     ws.onerror = () => this.sockets.delete(deviceId);
//     this.sockets.set(deviceId, ws);
//   }

//   disconnect(deviceId: string): void {
//     this.sockets.get(deviceId)?.close();
//     this.sockets.delete(deviceId);
//   }

//   ngOnDestroy(): void {
//     this.sockets.forEach(ws => ws.close());
//     this.sockets.clear();
//     this.messages$.complete();
//   }
// }

import { Injectable, inject, OnDestroy } from '@angular/core';
import { Subject, Observable } from 'rxjs';
import { SettingsService } from './settings.service';

export interface WsMessage {
  event: string;
  [key: string]: unknown;
}

@Injectable({ providedIn: 'root' })
export class WsService implements OnDestroy {
  private settings  = inject(SettingsService);
  private sockets   = new Map<string, WebSocket>();
  private messages$ = new Subject<{ deviceId: string; msg: WsMessage }>();
  private admin$    = new Subject<WsMessage>();

  // observable for device-specific messages
  get messages(): Observable<{ deviceId: string; msg: WsMessage }> {
    return this.messages$.asObservable();
  }

  // observable for admin monitor messages
  get adminEvents(): Observable<WsMessage> {
    return this.admin$.asObservable();
  }

  // ── Admin monitor connection ──────────────────────────────────────────────
  connectAdminMonitor(token: string): void {
    if (this.sockets.has('admin-monitor')) return;

    const wsUrl = this.settings.baseUrl()
      .replace(/^https/, 'wss')
      .replace(/^http/, 'ws')
      .replace(/\/$/, '');

    const ws = new WebSocket(`${wsUrl}/ws/admin-monitor?token=${token}`);

    ws.onopen = () => {
      console.log('[WS] Admin monitor connected');
    };

    ws.onmessage = (e) => {
      try {
        const msg: WsMessage = JSON.parse(e.data);
        this.admin$.next(msg);
      } catch { /**/ }
    };

    ws.onclose = () => {
      console.log('[WS] Admin monitor disconnected — will retry in 5s');
      this.sockets.delete('admin-monitor');
      // auto-reconnect after 5s
      setTimeout(() => {
        const storedToken = localStorage.getItem('mdm_token');
        if (storedToken) this.connectAdminMonitor(storedToken);
      }, 5000);
    };

    ws.onerror = () => this.sockets.delete('admin-monitor');

    this.sockets.set('admin-monitor', ws);
  }

  disconnectAdminMonitor(): void {
    const ws = this.sockets.get('admin-monitor');
    if (ws) {
      ws.onclose = null; // prevent auto-reconnect on manual disconnect
      ws.close();
      this.sockets.delete('admin-monitor');
    }
  }

  // ── Device-specific connection (kept for future use) ──────────────────────
  connect(deviceId: string): void {
    if (this.sockets.has(deviceId)) return;
    const wsUrl = this.settings.baseUrl()
      .replace(/^https/, 'wss')
      .replace(/^http/, 'ws')
      .replace(/\/$/, '');
    const ws = new WebSocket(`${wsUrl}/ws/${deviceId}`);
    ws.onmessage = (e) => {
      try {
        this.messages$.next({ deviceId, msg: JSON.parse(e.data) });
      } catch { /**/ }
    };
    ws.onclose  = () => this.sockets.delete(deviceId);
    ws.onerror  = () => this.sockets.delete(deviceId);
    this.sockets.set(deviceId, ws);
  }

  disconnect(deviceId: string): void {
    this.sockets.get(deviceId)?.close();
    this.sockets.delete(deviceId);
  }

  ngOnDestroy(): void {
    this.sockets.forEach(ws => ws.close());
    this.sockets.clear();
    this.messages$.complete();
    this.admin$.complete();
  }
}