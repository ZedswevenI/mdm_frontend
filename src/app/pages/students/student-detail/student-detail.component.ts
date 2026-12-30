import { Component, OnInit, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { StudentService } from '../../../core/services/student.service';
import { DeviceService } from '../../../core/services/device.service';
import { BatchService } from '../../../core/services/batch.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { DeviceStoreService } from '../../../core/services/device-store.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { Student, Device, Batch } from '../../../core/models';

@Component({
  selector: 'app-student-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './student-detail.component.html',
  styleUrl: './student-detail.component.scss',
})
export class StudentDetailComponent implements OnInit {
  isAdmin = inject(AuthService).isAdmin();
  private route      = inject(ActivatedRoute);
  private studentSvc = inject(StudentService);
  private deviceSvc  = inject(DeviceService);
  private batchSvc   = inject(BatchService);
  private toast      = inject(ToastService);
  private confirmSvc = inject(ConfirmService);

  // ── Signals ────────────────────────────────────────────────────────────────
  student    = signal<Student | null>(null);
  device     = signal<Device | null>(null);
  batches    = signal<Batch[]>([]);
  allDevices = signal<Device[]>([]);

  loading        = signal(true);
  assigning      = signal(false);
  unassigning    = signal(false);
  private deviceStore = inject(DeviceStoreService);
  tabAccessSaving = signal(false);

  activeTab      = signal<'info' | 'device'>('info');
  selectedDevice = signal('');

  get studentId(): string { return this.route.snapshot.paramMap.get('studentId') ?? ''; }

  batchName = computed(() => {
    const s = this.student();
    if (!s) return '';
    return this.batches().find(b => b.batchId === s.batchId)?.batchName ?? s.batchId;
  });

  ngOnInit(): void {
    this.load();
    this.loadDevices();
    this.loadBatches();
  }

  // ── Loaders ────────────────────────────────────────────────────────────────
  load(): void {
    this.loading.set(true);
    this.studentSvc.viewStudent(this.studentId).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.student.set(res.data.student);
          this.device.set(res.data.device);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  loadDevices(): void {
    this.deviceSvc.getDevices().subscribe({
      next: (res) => { if (res.success && res.data) this.allDevices.set(res.data.devices.filter((d) => !d.student && (d.connected || Date.now() - new Date(d.lastSeen).getTime() < 7 * 86400000)).sort((a, b) => Number(b.connected) - Number(a.connected))); },
    });
  }

  loadBatches(): void {
    this.batchSvc.listBatches().subscribe({
      next: (res) => { if (res.success && res.data) this.batches.set(res.data.batches); },
    });
  }

  // ── Tab ────────────────────────────────────────────────────────────────────
  setTab(tab: 'info' | 'device'): void { this.activeTab.set(tab); }

  // ── Tab Access Toggle ──────────────────────────────────────────────────────
  async toggleTabAccess(): Promise<void> {
    const s = this.student();
    if (!s) return;
    const newVal = !s.tabAccessEnabled;

    const confirmed = await this.confirmSvc.confirm({
      title:        newVal ? 'Enable Tab Access' : 'Disable Tab Access',
      message:      newVal
        ? `Enable MDM tab access for ${s.name}? The device will become fully operational.`
        : `Disable MDM tab access for ${s.name}? This removes all apps from the tablet until access is enabled again.`,
      confirmLabel: newVal ? 'Enable' : 'Disable',
      type:         newVal ? 'primary' : 'warning',
    }).toPromise();

    if (!confirmed) return;

    this.tabAccessSaving.set(true);
    this.studentSvc.toggleTabAccess(s.studentId, newVal).subscribe({
      next: (res) => {
        if (res.success) {
          this.toast.success(`Tab access ${newVal ? 'enabled' : 'disabled'} for ${s.name}`);
          this.student.update(st => st ? { ...st, tabAccessEnabled: newVal } : st);
        } else {
          this.toast.error(res.message || 'Failed to update tab access');
        }
        this.tabAccessSaving.set(false);
      },
      error: (e) => {
        this.toast.error(e.error?.message || 'Failed');
        this.tabAccessSaving.set(false);
      },
    });
  }

  // ── Assign Device ──────────────────────────────────────────────────────────
  assignDevice(): void {
    const deviceId = this.selectedDevice();
    if (!deviceId) return;

    this.assigning.set(true);
    this.studentSvc.assignDevice(this.studentId, deviceId).subscribe({
      next: (res) => {
        if (res.success) {
          this.toast.success('Device assigned successfully');
          this.deviceStore.loadDevices(true);
          this.selectedDevice.set('');
          this.load();
        } else {
          this.toast.error(res.message || 'Assignment failed');
        }
        this.assigning.set(false);
      },
      error: (e) => {
        this.toast.error(e.error?.message || 'Assignment failed');
        this.assigning.set(false);
      },
    });
  }

  // ── Unassign Device ────────────────────────────────────────────────────────
  async unassignDevice(): Promise<void> {
    const s = this.student();
    const d = this.device();
    if (!s || !d) return;

    const confirmed = await this.confirmSvc.confirm({
      title:        'Unassign Device',
      message:      `Unassign "${d.deviceName}" from ${s.name}? The device stays managed and can be given to another student.`,
      confirmLabel: 'Unassign',
      type:         'danger',
    }).toPromise();

    if (!confirmed) return;

    this.unassigning.set(true);
    this.studentSvc.unassignDevice(this.studentId).subscribe({
      next: (res) => {
        if (res.success) {
          this.toast.success('Device unassigned successfully');
          this.deviceStore.loadDevices(true);
          this.device.set(null);
          this.student.update(st => st ? { ...st, deviceId: null, deviceAssignedAt: null } : st);
        } else {
          this.toast.error(res.message || 'Unassign failed');
        }
        this.unassigning.set(false);
      },
      error: (e) => {
        this.toast.error(e.error?.message || 'Unassign failed');
        this.unassigning.set(false);
      },
    });
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  batteryColor(level: number | null): string {
    if (level === null) return 'var(--text-muted)';
    if (level >= 50) return 'var(--success)';
    if (level >= 20) return 'var(--warning)';
    return 'var(--danger)';
  }
}