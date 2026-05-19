import { Component, OnInit, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { DeviceService } from '../../../core/services/device.service';
import { Device } from '../../../core/models';

@Component({
  selector: 'app-device-list',
  standalone: true,
  imports: [
    CommonModule, RouterLink, FormsModule,
    MatIconModule, MatProgressSpinnerModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatSelectModule
  ],
  template: `
    <div class="page-header">
      <div>
        <h1>Devices</h1>
        <p>{{ filtered().length }} of {{ devices().length }} device(s)</p>
      </div>
      <button mat-stroked-button (click)="load()" style="color:var(--text-secondary);border-color:var(--border)">
        <mat-icon>refresh</mat-icon> Refresh
      </button>
    </div>

    <!-- Filters -->
    <div class="filters">
      <mat-form-field appearance="fill" style="max-width:280px">
        <mat-label>Search</mat-label>
        <mat-icon matPrefix>search</mat-icon>
        <input matInput [(ngModel)]="search" placeholder="Name, model, ID…">
      </mat-form-field>

      <mat-form-field appearance="fill" style="max-width:160px">
        <mat-label>Status</mat-label>
        <mat-select [(ngModel)]="statusFilter">
          <mat-option value="all">All</mat-option>
          <mat-option value="online">Online</mat-option>
          <mat-option value="offline">Offline</mat-option>
        </mat-select>
      </mat-form-field>
    </div>

    @if (loading()) {
      <div class="loading-overlay">
        <mat-spinner diameter="24"></mat-spinner> Loading…
      </div>
    } @else if (filtered().length === 0) {
      <div class="empty-state">
        <mat-icon>devices_other</mat-icon>
        <p>No devices match your filters.</p>
      </div>
    } @else {
      <div class="card" style="padding:0;overflow:hidden">
        <table>
          <thead>
            <tr>
              <th>Device</th>
              <th>Model</th>
              <th>Android</th>
              <th>Battery</th>
              <th>Status</th>
              <th>Last Seen</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (device of filtered(); track device.deviceId) {
              <tr>
                <td>
                  <div class="primary">{{ device.deviceName }}</div>
                  <div class="mono" style="font-size:11px;color:var(--text-muted)">{{ device.deviceId }}</div>
                </td>
                <td>{{ device.manufacturer }} {{ device.model }}</td>
                <td>{{ device.androidVersion }}</td>
                <td>
                  @if (device.batteryLevel !== null) {
                    <span [style.color]="batteryColor(device.batteryLevel)">
                      {{ device.batteryLevel }}%
                    </span>
                  } @else {
                    <span style="color:var(--text-muted)">—</span>
                  }
                </td>
                <td>
                  <span class="badge" [class]="device.connected ? 'online' : 'offline'">
                    <span class="pulse" [class.offline]="!device.connected"></span>
                    {{ device.connected ? 'Online' : 'Offline' }}
                  </span>
                </td>
                <td>{{ device.lastSeen | date:'MMM d, HH:mm' }}</td>
                <td>
                  <a mat-icon-button [routerLink]="['/devices', device.deviceId]" style="color:var(--accent)">
                    <mat-icon>chevron_right</mat-icon>
                  </a>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: [`
    .filters {
      display: flex;
      gap: 12px;
      margin-bottom: 20px;
      flex-wrap: wrap;
    }
  `]
})
export class DeviceListComponent implements OnInit {
  private deviceService = inject(DeviceService);

  devices = signal<Device[]>([]);
  loading = signal(true);
  search = '';
  statusFilter = 'all';

  filtered = computed(() => {
    const s = this.search.toLowerCase();
    return this.devices().filter(d => {
      const matchSearch = !s ||
        d.deviceName.toLowerCase().includes(s) ||
        d.model.toLowerCase().includes(s) ||
        d.deviceId.toLowerCase().includes(s) ||
        d.manufacturer.toLowerCase().includes(s);
      const matchStatus =
        this.statusFilter === 'all' ||
        (this.statusFilter === 'online' && d.connected) ||
        (this.statusFilter === 'offline' && !d.connected);
      return matchSearch && matchStatus;
    });
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.deviceService.getDevices().subscribe({
      next: (r) => { this.devices.set(r.devices); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  batteryColor(level: number): string {
    if (level >= 50) return 'var(--success)';
    if (level >= 20) return 'var(--warning)';
    return 'var(--danger)';
  }
}
