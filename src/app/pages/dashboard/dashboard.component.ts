import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { interval, Subscription } from 'rxjs';
import { switchMap, startWith } from 'rxjs/operators';
import { DeviceService } from '../../core/services/device.service';
import { CommandService } from '../../core/services/command.service';
import { Device, DeviceListResponse } from '../../core/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, MatProgressSpinnerModule, MatButtonModule, MatSnackBarModule],
  template: `
    <div class="page-header">
      <div>
        <h1>Dashboard</h1>
        <p>Live device overview — auto-refreshes every 15s</p>
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <button mat-stroked-button (click)="refresh()" style="color:var(--text-secondary);border-color:var(--border)">
          <mat-icon>refresh</mat-icon> Refresh
        </button>
        <button mat-flat-button color="warn" (click)="broadcastLock()" [disabled]="broadcasting()">
          <mat-icon>lock</mat-icon> Lock All
        </button>
      </div>
    </div>

    <!-- Stat cards -->
    <div class="stat-grid">
      <div class="card stat-card">
        <div class="stat-icon total"><mat-icon>devices</mat-icon></div>
        <div class="stat-value">{{ response()?.total ?? '—' }}</div>
        <div class="stat-label">Total Devices</div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon online"><mat-icon>wifi</mat-icon></div>
        <div class="stat-value online">{{ response()?.connected ?? '—' }}</div>
        <div class="stat-label">Online</div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon offline"><mat-icon>wifi_off</mat-icon></div>
        <div class="stat-value offline">{{ offlineCount() }}</div>
        <div class="stat-label">Offline</div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon battery"><mat-icon>battery_charging_full</mat-icon></div>
        <div class="stat-value">{{ avgBattery() }}</div>
        <div class="stat-label">Avg Battery</div>
      </div>
    </div>

    <!-- Device cards -->
    @if (loading()) {
      <div class="loading-overlay">
        <mat-spinner diameter="24"></mat-spinner>
        Loading devices…
      </div>
    } @else if ((response()?.devices ?? []).length === 0) {
      <div class="empty-state">
        <mat-icon>phone_android</mat-icon>
        <p>No devices enrolled yet. Use the Enroll page to get started.</p>
      </div>
    } @else {
      <div class="section-title">All Devices</div>
      <div class="device-grid">
        @for (device of response()?.devices ?? []; track device.deviceId) {
          <a class="device-card card" [routerLink]="['/devices', device.deviceId]">
            <div class="dc-header">
              <div class="dc-name">{{ device.deviceName }}</div>
              <span class="badge" [class]="device.connected ? 'online' : 'offline'">
                <span class="pulse" [class.offline]="!device.connected"></span>
                {{ device.connected ? 'Online' : 'Offline' }}
              </span>
            </div>
            <div class="dc-model">{{ device.manufacturer }} {{ device.model }}</div>
            <div class="dc-meta">
              <span><mat-icon class="tiny-icon">android</mat-icon> Android {{ device.androidVersion }}</span>
              @if (device.batteryLevel !== null) {
                <span><mat-icon class="tiny-icon">battery_std</mat-icon> {{ device.batteryLevel }}%</span>
              }
            </div>
            <div class="dc-footer">
              <span class="mono" style="font-size:11px;color:var(--text-muted)">{{ device.deviceId }}</span>
              <span style="font-size:11px;color:var(--text-muted)">{{ device.lastSeen | date:'MMM d, HH:mm' }}</span>
            </div>
          </a>
        }
      </div>
    }
  `,
  styles: [`
    .stat-card {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .stat-icon {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 4px;

      mat-icon { font-size: 20px; }

      &.total  { background: rgba(120,120,180,0.12); color: #9b9bff; }
      &.online { background: var(--success-dim); color: var(--success); }
      &.offline{ background: var(--danger-dim);  color: var(--danger); }
      &.battery{ background: var(--warning-dim); color: var(--warning); }
    }

    .stat-value {
      font-size: 32px;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: var(--text-primary);
      font-family: 'IBM Plex Mono', monospace;

      &.online  { color: var(--success); }
      &.offline { color: var(--danger); }
    }

    .stat-label {
      font-size: 12px;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    .device-card {
      text-decoration: none;
      cursor: pointer;
      transition: all 0.15s;
      display: flex;
      flex-direction: column;
      gap: 8px;

      &:hover {
        border-color: var(--accent);
        transform: translateY(-1px);
        box-shadow: 0 4px 24px rgba(0,212,255,0.06);
      }
    }

    .dc-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .dc-name {
      font-size: 14px;
      font-weight: 600;
      color: var(--text-primary);
    }

    .dc-model {
      font-size: 12px;
      color: var(--text-secondary);
    }

    .dc-meta {
      display: flex;
      gap: 14px;
      font-size: 12px;
      color: var(--text-secondary);
      align-items: center;
    }

    .dc-meta span {
      display: flex;
      align-items: center;
      gap: 3px;
    }

    .dc-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 4px;
      padding-top: 10px;
      border-top: 1px solid var(--border);
    }

    .tiny-icon {
      font-size: 13px !important;
      width: 13px !important;
      height: 13px !important;
    }
  `]
})
export class DashboardComponent implements OnInit, OnDestroy {
  private deviceService = inject(DeviceService);
  private commandService = inject(CommandService);
  private snackBar = inject(MatSnackBar);

  response = signal<DeviceListResponse | null>(null);
  loading = signal(true);
  broadcasting = signal(false);

  private sub?: Subscription;

  ngOnInit(): void {
    this.sub = interval(15000).pipe(
      startWith(0),
      switchMap(() => this.deviceService.getDevices())
    ).subscribe({
      next: (data) => { this.response.set(data); this.loading.set(false); },
      error: ()   => { this.loading.set(false); }
    });
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }

  refresh(): void {
    this.loading.set(true);
    this.deviceService.getDevices().subscribe({
      next: (data) => { this.response.set(data); this.loading.set(false); },
      error: ()   => this.loading.set(false)
    });
  }

  broadcastLock(): void {
    this.broadcasting.set(true);
    this.commandService.broadcastCommand({ type: 'LOCK_SCREEN' }).subscribe({
      next: (r) => {
        this.snackBar.open(`Lock sent to ${r.count} device(s)`, 'OK', { duration: 3000 });
        this.broadcasting.set(false);
      },
      error: () => {
        this.snackBar.open('Failed to broadcast', 'OK', { duration: 3000 });
        this.broadcasting.set(false);
      }
    });
  }

  offlineCount(): number {
    const r = this.response();
    if (!r) return 0;
    return r.total - r.connected;
  }

  avgBattery(): string {
    const devices = this.response()?.devices ?? [];
    const withBattery = devices.filter(d => d.batteryLevel !== null);
    if (!withBattery.length) return '—';
    const avg = withBattery.reduce((s, d) => s + (d.batteryLevel ?? 0), 0) / withBattery.length;
    return `${Math.round(avg)}%`;
  }
}
