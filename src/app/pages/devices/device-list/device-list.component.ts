import { Component, OnInit, OnDestroy, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { interval, Subscription } from 'rxjs';
import { switchMap, startWith } from 'rxjs/operators';
import { DeviceService } from '../../../core/services/device.service';
import { StudentService } from '../../../core/services/student.service';
import { ToastService } from '../../../core/services/toast.service';
import { Device, Student } from '../../../core/models';

@Component({
  selector: 'app-device-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './device-list.component.html',
  styleUrl: './device-list.component.scss',
})
export class DeviceListComponent implements OnInit, OnDestroy {
  private deviceSvc  = inject(DeviceService);
  private studentSvc = inject(StudentService);
  private toast      = inject(ToastService);

  devices      = signal<Device[]>([]);
  students     = signal<Student[]>([]);
  loading      = signal(true);
  autoRefresh  = signal(false);

  search       = signal('');
  statusFilter = signal<'all' | 'online' | 'offline'>('all');
  lockFilter   = signal<'all' | 'locked' | 'unlocked'>('all');

  private refreshSub?: Subscription;

  filtered = computed(() => {
    const s  = this.search().toLowerCase();
    const sf = this.statusFilter();
    const lf = this.lockFilter();
    return this.devices().filter(d => {
      const matchSearch = !s ||
        d.deviceName.toLowerCase().includes(s) ||
        d.model.toLowerCase().includes(s) ||
        d.deviceId.toLowerCase().includes(s);
      const matchStatus = sf === 'all' ||
        (sf === 'online'  && d.connected) ||
        (sf === 'offline' && !d.connected);
      const matchLock = lf === 'all' ||
        (lf === 'locked'   && d.lockStatus && d.lockStatus !== 'UNLOCKED') ||
        (lf === 'unlocked' && (!d.lockStatus || d.lockStatus === 'UNLOCKED'));
      return matchSearch && matchStatus && matchLock;
    });
  });

  ngOnInit(): void {
    this.load();
    this.loadStudents();
  }

  ngOnDestroy(): void { this.refreshSub?.unsubscribe(); }

  load(): void {
    this.loading.set(true);
    this.deviceSvc.getDevices().subscribe({
      next: (res) => {
        if (res.success && res.data) this.devices.set(res.data.devices);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  loadStudents(): void {
    this.studentSvc.listStudents({ limit: 500 }).subscribe({
      next: (res) => { if (res.success && res.data) this.students.set(res.data.students); }
    });
  }

  toggleAutoRefresh(): void {
    this.autoRefresh.set(!this.autoRefresh());
    if (this.autoRefresh()) {
      this.refreshSub = interval(15000).pipe(
        startWith(0),
        switchMap(() => this.deviceSvc.getDevices())
      ).subscribe({
        next: (res) => { if (res.success && res.data) this.devices.set(res.data.devices); }
      });
    } else {
      this.refreshSub?.unsubscribe();
    }
  }

  studentForDevice(deviceId: string): Student | null {
    return this.students().find(s => s.deviceId === deviceId) ?? null;
  }

  batteryColor(level: number | null): string {
    if (level === null) return 'var(--text-muted)';
    if (level >= 50) return 'var(--success)';
    if (level >= 20) return 'var(--warning)';
    return 'var(--danger)';
  }

  lockBadgeClass(status?: string): string {
    if (!status || status === 'UNLOCKED') return '';
    if (status === 'HARD_LOCK') return 'status-danger';
    return 'status-warning';
  }

  lockLabel(status?: string): string {
    if (!status || status === 'UNLOCKED') return '';
    if (status === 'HARD_LOCK') return 'Hard Locked';
    return 'Soft Locked';
  }

  onlineStat  = computed(() => this.devices().filter(d => d.connected).length);
  offlineStat = computed(() => this.devices().filter(d => !d.connected).length);
  lockedStat  = computed(() => this.devices().filter(d => d.lockStatus && d.lockStatus !== 'UNLOCKED').length);
}