import { Injectable, inject, signal, computed } from '@angular/core';
import { DeviceService } from './device.service';
import { WsService, WsMessage } from './ws.service';
import { Subscription } from 'rxjs';
import { Device } from '../models';

@Injectable({ providedIn: 'root' })
export class DeviceStoreService {
  private deviceSvc = inject(DeviceService);
  private wsSvc     = inject(WsService);

  // ── State ──────────────────────────────────────────────────────────────────
  private _devices    = signal<Device[]>([]);
  private _loading    = signal(true);
  private _connected  = signal(false);

  readonly devices   = this._devices.asReadonly();
  readonly loading   = this._loading.asReadonly();
  readonly connected = this._connected.asReadonly();

  // ── Computed stats ────────────────────────────────────────────────────────
  readonly onlineCount  = computed(() => this._devices().filter(d => d.connected).length);
  /** Tablets that somebody has or that are online. The others are mostly old entries of tablets that were set up again. */
  readonly current      = computed(() => this._devices().filter(d => d.connected || d.student !== null));
  readonly old          = computed(() => this._devices().filter(d => !d.connected && d.student === null));
  readonly offlineCount = computed(() => this.current().filter(d => !d.connected).length);
  readonly totalCount   = computed(() => this.current().length);

  private events?: Subscription;

  // ── Init — call once after login ──────────────────────────────────────────
  init(token: string): void {
    // load initial device list via HTTP
    this.loadDevices();

    // connect admin monitor WS
    this.wsSvc.connectAdminMonitor(token);

    // subscribe to admin WS events
    this.events?.unsubscribe();
    this.events = this.wsSvc.adminEvents.subscribe(msg => this.handleAdminEvent(msg));

    this._connected.set(true);
  }

  // ── Tear down — call on logout ────────────────────────────────────────────
  destroy(): void {
    this.events?.unsubscribe();
    this.wsSvc.disconnectAdminMonitor();
    this._devices.set([]);
    this.unknownTried.clear();
    this._connected.set(false);
  }

  // ── Load all devices from HTTP ────────────────────────────────────────────
  loadDevices(silent = false): void {
    if (!silent) {
      this._loading.set(true);
      this.unknownTried.clear();
    }
    this.deviceSvc.getDevices().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this._devices.set(res.data.devices);
        }
        this._loading.set(false);
      },
      error: () => this._loading.set(false)
    });
  }

  // Devices the server reports but the list doesn't contain (e.g. deleted ones that
  // still reconnect). Refresh in the background once per event+device, not every time.
  private unknownTried = new Set<string>();

  private refreshForUnknown(event: string, deviceId: string): void {
    const key = `${event}:${deviceId}`;
    if (this.unknownTried.has(key)) return;
    this.unknownTried.add(key);
    this.loadDevices(true);
  }

  removeDevice(deviceId: string): void {
    this._devices.update(devices => devices.filter(d => d.deviceId !== deviceId));
  }

  // ── Handle incoming WS events from admin monitor ──────────────────────────
  private handleAdminEvent(msg: WsMessage): void {
    switch (msg.event) {

      case 'INITIAL_STATE': {
        // server sends current online device IDs on connect
        const onlineIds = msg['onlineIds'] as string[] ?? [];
        this._devices.update(devices =>
          devices.map(d => ({
            ...d,
            connected: onlineIds.includes(d.deviceId)
          }))
        );
        break;
      }

      case 'DEVICE_CONNECTED': {
        const deviceId = msg['deviceId'] as string;
        if (!this._devices().some(d => d.deviceId === deviceId)) {
          this.refreshForUnknown(msg.event, deviceId);
          break;
        }
        this._devices.update(devices =>
          devices.map(d =>
            d.deviceId === deviceId
              ? { ...d, connected: true, lastSeen: msg['lastSeen'] as string }
              : d
          )
        );
        break;
      }

      case 'DEVICE_DISCONNECTED': {
        const deviceId = msg['deviceId'] as string;
        this._devices.update(devices =>
          devices.map(d =>
            d.deviceId === deviceId
              ? { ...d, connected: false, lastSeen: msg['lastSeen'] as string }
              : d
          )
        );
        break;
      }

      case 'DEVICE_REGISTERED': {
        // device sent REGISTER — update device info
        const deviceId = msg['deviceId'] as string;
        if (!this._devices().some(d => d.deviceId === deviceId)) {
          // a newly enrolled device only gets its record at REGISTER
          this.refreshForUnknown(msg.event, deviceId);
          break;
        }
        this._devices.update(devices =>
          devices.map(d =>
            d.deviceId === deviceId
              ? {
                  ...d,
                  connected:      true,
                  deviceName:     (msg['deviceName'] as string) || d.deviceName,
                  model:          (msg['model']      as string) || d.model,
                  batteryLevel:   (msg['batteryLevel'] as number) ?? d.batteryLevel,
                  androidVersion: (msg['androidVersion'] as string) || d.androidVersion,
                  lastSeen:       (msg['lastSeen']   as string) || d.lastSeen
                }
              : d
          )
        );
        break;
      }

      case 'DEVICE_DELETED': {
        this.removeDevice(msg['deviceId'] as string);
        break;
      }

      case 'DEVICE_VERIFIED': {
        const deviceId = msg['deviceId'] as string;
        this._devices.update(devices =>
          devices.map(d =>
            d.deviceId === deviceId
              ? { ...d, isVerified: true, verifiedAt: msg['verifiedAt'] as string }
              : d
          )
        );
        break;
      }

      case 'LOCATION_UPDATED': {
        const deviceId = msg['deviceId'] as string;
        this._devices.update(devices =>
          devices.map(d =>
            d.deviceId === deviceId
              ? {
                  ...d,
                  location: {
                    latitude:   msg['latitude']  as number,
                    longitude:  msg['longitude'] as number,
                    accuracy:   msg['accuracy']  as number,
                    provider:   msg['provider']  as string,
                    capturedAt: new Date().toISOString()
                  }
                }
              : d
          )
        );
        break;
      }
    }
  }
}