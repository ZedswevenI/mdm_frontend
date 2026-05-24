import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { interval, Subscription } from 'rxjs';
import { switchMap, startWith } from 'rxjs/operators';
import { DeviceService } from '../../core/services/device.service';
import { CommandService } from '../../core/services/command.service';
import { Device, DeviceListData } from '../../core/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, MatButtonModule, MatProgressSpinnerModule, MatSnackBarModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit, OnDestroy {
  private deviceService  = inject(DeviceService);
  private commandService = inject(CommandService);
  private snackBar       = inject(MatSnackBar);

  data         = signal<DeviceListData | null>(null);
  loading      = signal(true);
  broadcasting = signal(false);
  private sub?: Subscription;

  ngOnInit(): void {
    this.sub = interval(15000).pipe(
      startWith(0),
      switchMap(() => this.deviceService.getDevices())
    ).subscribe({
      next: (res) => { if (res.success && res.data) this.data.set(res.data); this.loading.set(false); },
      error: ()   => this.loading.set(false),
    });
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }

  refresh(): void {
    this.loading.set(true);
    this.deviceService.getDevices().subscribe({
      next: (res) => { if (res.success && res.data) this.data.set(res.data); this.loading.set(false); },
      error: ()   => this.loading.set(false),
    });
  }

  broadcastLock(): void {
    this.broadcasting.set(true);
    this.commandService.broadcastCommand({ type: 'LOCK_SCREEN' }).subscribe({
      next: (res) => {
        this.snackBar.open(`Lock sent to ${res.data?.count ?? 0} device(s)`, 'OK', { duration: 3000 });
        this.broadcasting.set(false);
      },
      error: () => { this.snackBar.open('Broadcast failed', 'OK', { duration: 3000 }); this.broadcasting.set(false); },
    });
  }

  get offlineCount(): number { const d = this.data(); return d ? d.total - d.connected : 0; }

  get avgBattery(): string {
    const devs = this.data()?.devices ?? [];
    const with_ = devs.filter(d => d.batteryLevel !== null);
    if (!with_.length) return '—';
    return `${Math.round(with_.reduce((s, d) => s + (d.batteryLevel ?? 0), 0) / with_.length)}%`;
  }

  batteryColor(level: number | null): string {
    if (level === null) return 'var(--text-muted)';
    if (level >= 50) return 'var(--success)';
    if (level >= 20) return 'var(--warning)';
    return 'var(--danger)';
  }
}
