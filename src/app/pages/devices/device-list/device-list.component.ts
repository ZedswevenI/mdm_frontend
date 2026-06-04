import { Component, OnInit, OnDestroy, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { StudentService } from '../../../core/services/student.service';
import { ToastService } from '../../../core/services/toast.service';
import { Student } from '../../../core/models';
import { DeviceStoreService } from '../../../core/services/device-store.service';

@Component({
  selector: 'app-device-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './device-list.component.html',
  styleUrl: './device-list.component.scss'
})
export class DeviceListComponent implements OnInit {
  // private deviceSvc  = inject(DeviceService);
  // private studentSvc = inject(StudentService);
  // private toast      = inject(ToastService);
  private deviceStore = inject(DeviceStoreService);
  private studentSvc = inject(StudentService);
  private toast = inject(ToastService);

  // devices = signal<Device[]>([]);
  // students = signal<Student[]>([]);
  // loading = signal(true);
  // autoRefresh = signal(false);

  // search = signal('');
  // statusFilter = signal<'all' | 'online' | 'offline'>('all');
  // lockFilter = signal<'all' | 'locked' | 'unlocked'>('all');

  // private refreshSub?: Subscription;

  // filtered = computed(() => {
  //   const s = this.search().toLowerCase();
  //   const sf = this.statusFilter();
  //   const lf = this.lockFilter();
  //   return this.devices().filter((d) => {
  //     const matchSearch = !s || d.deviceName.toLowerCase().includes(s) || d.model.toLowerCase().includes(s) || d.deviceId.toLowerCase().includes(s);
  //     const matchStatus = sf === 'all' || (sf === 'online' && d.connected) || (sf === 'offline' && !d.connected);
  //     const matchLock = lf === 'all' || (lf === 'locked' && d.lockStatus && d.lockStatus !== 'UNLOCKED') || (lf === 'unlocked' && (!d.lockStatus || d.lockStatus === 'UNLOCKED'));
  //     return matchSearch && matchStatus && matchLock;
  //   });
  // });

  loading = this.deviceStore.loading;

  students = signal<Student[]>([]);

  filtered = computed(() => {
    const devices = this.deviceStore.devices();
    const s = this.search().toLowerCase();
    const sf = this.statusFilter();
    const lf = this.lockFilter();
    return devices.filter((d) => {
      const matchSearch = !s || d.deviceName.toLowerCase().includes(s) || d.model.toLowerCase().includes(s) || d.deviceId.toLowerCase().includes(s);
      const matchStatus = sf === 'all' || (sf === 'online' && d.connected) || (sf === 'offline' && !d.connected);
      const matchLock = lf === 'all' || (lf === 'locked' && d.lockStatus && d.lockStatus !== 'UNLOCKED') || (lf === 'unlocked' && (!d.lockStatus || d.lockStatus === 'UNLOCKED'));
      return matchSearch && matchStatus && matchLock;
    });
  });
  search = signal('');
  statusFilter = signal<'all' | 'online' | 'offline'>('all');
  lockFilter = signal<'all' | 'locked' | 'unlocked'>('all');
  onlineStat = this.deviceStore.onlineCount;
  offlineStat = this.deviceStore.offlineCount;
  lockedStat = computed(() => this.deviceStore.devices().filter((d) => d.lockStatus && d.lockStatus !== 'UNLOCKED').length);

  ngOnInit(): void {
    this.loadStudents();
  }

  ngOnDestroy(): void {
  }

  loadStudents(): void {
    this.studentSvc.listStudents({ limit: 500 }).subscribe({
      next: (res) => {
        if (res.success && res.data) this.students.set(res.data.students);
      }
    });
  }

  studentForDevice(deviceId: string): Student | null {
    return this.students().find((s) => s.deviceId === deviceId) ?? null;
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
}
