import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { interval, Subscription } from 'rxjs';
import { switchMap, startWith } from 'rxjs/operators';
import { DeviceService } from '../../core/services/device.service';
import { StudentService } from '../../core/services/student.service';
import { CommandService } from '../../core/services/command.service';
import { AnalyticsService, SystemAnalyticsData } from '../../core/services/analytics.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { Device, Student, ActivityLog, DeviceListData } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { PagerComponent } from '../../shared/components/pager.component';
import { DeviceStoreService } from '../../core/services/device-store.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, PagerComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit, OnDestroy {
  // private deviceSvc = inject(DeviceService);
  // private deviceStore  = inject(DeviceStoreService);
  // private studentSvc = inject(StudentService);
  // private commandSvc = inject(CommandService);
  // private analyticsSvc = inject(AnalyticsService);
  // private toast = inject(ToastService);
  // private confirmSvc = inject(ConfirmService);
  // deviceData = signal<DeviceListData | null>(null);
  // students = signal<Student[]>([]);
  // systemStats = signal<SystemAnalyticsData | null>(null);
  // recentLogs = signal<ActivityLog[]>([]);
  // loading = signal(true);
  // statsLoading = signal(true);
  // broadcasting = signal(false);
  // broadcastingAction = signal('');
  // private sub?: Subscription;
  // devices = computed(() => this.deviceData()?.devices ?? []);
  // totalDevices = computed(() => this.deviceData()?.total ?? 0);
  // onlineCount = computed(() => this.deviceData()?.connected ?? 0);
  // offlineCount = computed(() => this.totalDevices() - this.onlineCount());
  // lowBatteryDevices = computed(() => this.devices().filter((d) => d.batteryLevel !== null && d.batteryLevel! < 20));
  // lockedDevices = computed(() => this.devices().filter((d) => d.lockStatus && d.lockStatus !== 'UNLOCKED'));
  // totalStudents = computed(() => this.students().length);
  // assignedStudents = computed(() => this.students().filter((s) => s.deviceId).length);
  // tabEnabledCount = computed(() => this.students().filter((s) => s.tabAccessEnabled).length);

  isAdmin = inject(AuthService).isAdmin();
  private deviceStore = inject(DeviceStoreService);
  private studentSvc = inject(StudentService);
  private commandSvc = inject(CommandService);
  private analyticsSvc = inject(AnalyticsService);
  private toast = inject(ToastService);
  private confirmSvc = inject(ConfirmService);
  devices = this.deviceStore.current;
  /** Online ones first, a few at a time. */
  readonly size = 12;
  private wantedPage = signal(1);
  page = computed(() => Math.min(this.wantedPage(), Math.max(1, Math.ceil(this.devices().length / this.size))));
  cards = computed(() => [...this.devices()].sort((a, b) => Number(b.connected) - Number(a.connected)).slice((this.page() - 1) * this.size, this.page() * this.size));
  goTo(page: number): void { this.wantedPage.set(page); }
  totalDevices = this.deviceStore.totalCount;
  onlineCount = this.deviceStore.onlineCount;
  offlineCount = this.deviceStore.offlineCount;
  loading = this.deviceStore.loading;
  private allStudents = signal<Student[]>([]);
  /** Students who left do not count. */
  students = computed(() => this.allStudents().filter((s) => s.isActive));
  newApp = computed(() => this.devices().filter((d) => d.keyThumbprint).length);
  percent(part: number, whole: number): number { return whole ? Math.round((part / whole) * 100) : 0; }
  systemStats = signal<SystemAnalyticsData | null>(null);
  recentLogs = signal<ActivityLog[]>([]);
  statsLoading = signal(true);
  broadcasting = signal(false);
  broadcastingAction = signal('');
  // What a tablet that is off reported days ago says nothing
  lowBatteryDevices = computed(() => this.devices().filter((d) => d.connected && d.batteryLevel !== null && d.batteryLevel! < 20));
  lockedDevices = computed(() => this.devices().filter((d) => d.lockStatus && d.lockStatus !== 'UNLOCKED'));
  totalStudents = computed(() => this.students().length);
  assignedStudents = computed(() => { const known = new Set(this.deviceStore.devices().map((d) => d.deviceId)); return this.students().filter((s) => s.deviceId && known.has(s.deviceId)).length; });
  tabEnabledCount = computed(() => this.students().filter((s) => s.tabAccessEnabled).length);

  studentForDevice(deviceId: string): Student | null {
    return this.students().find((s) => s.deviceId === deviceId) ?? null;
  }

  ngOnInit(): void {
    this.loadStudents();
    this.loadSystemStats();
    this.loadRecentLogs();
  }

  ngOnDestroy(): void {
  }

  loadStudents(): void {
    this.studentSvc.listStudents({ limit: 5000 }).subscribe({
      next: (res) => {
        if (res.success && res.data) this.allStudents.set(res.data.students);
      }
    });
  }

  loadSystemStats(): void {
    this.statsLoading.set(true);
    this.analyticsSvc.getSystemAnalytics().subscribe({
      next: (res) => {
        if (res.success && res.data) this.systemStats.set(res.data);
        this.statsLoading.set(false);
      },
      error: () => this.statsLoading.set(false)
    });
  }

  loadRecentLogs(): void {
    this.analyticsSvc.getActivityLog({ limit: 10, page: 1 }).subscribe({
      next: (res) => {
        if (res.success && res.data) this.recentLogs.set(res.data.logs);
      }
    });
  }

  refresh(): void {
    this.deviceStore.loadDevices();
    this.loadStudents();
    this.loadSystemStats();
    this.loadRecentLogs();
  }

  async broadcastLock(): Promise<void> {
    const confirmed = await this.confirmSvc
      .confirm({
        title: 'Lock All Devices',
        message: `Send LOCK_SCREEN to all ${this.onlineCount()} online device(s)? Screens will lock immediately.`,
        confirmLabel: 'Lock All',
        type: 'warning'
      })
      .toPromise();
    if (!confirmed) return;
    this.broadcasting.set(true);
    this.broadcastingAction.set('lock');
    this.commandSvc.broadcastCommand({ type: 'LOCK_SCREEN' }).subscribe({
      next: (res) => {
        this.toast.success(`Lock sent to ${res.data?.sentCount ?? 0} device(s)`);
        this.broadcasting.set(false);
        this.broadcastingAction.set('');
      },
      error: () => {
        this.toast.error('Broadcast failed');
        this.broadcasting.set(false);
        this.broadcastingAction.set('');
      }
    });
  }

  async broadcastReboot(): Promise<void> {
    const confirmed = await this.confirmSvc
      .confirm({
        title: 'Reboot All Devices',
        message: `Send REBOOT to all ${this.onlineCount()} online device(s)? All active sessions will be interrupted.`,
        confirmLabel: 'Reboot All',
        type: 'danger'
      })
      .toPromise();
    if (!confirmed) return;
    this.broadcasting.set(true);
    this.broadcastingAction.set('reboot');
    this.commandSvc.broadcastCommand({ type: 'REBOOT' }).subscribe({
      next: (res) => {
        this.toast.success(`Reboot sent to ${res.data?.sentCount ?? 0} device(s)`);
        this.broadcasting.set(false);
        this.broadcastingAction.set('');
      },
      error: () => {
        this.toast.error('Broadcast failed');
        this.broadcasting.set(false);
        this.broadcastingAction.set('');
      }
    });
  }

  async broadcastLocation(): Promise<void> {
    this.broadcasting.set(true);
    this.broadcastingAction.set('location');
    this.commandSvc.broadcastCommand({ type: 'GET_LOCATION' }).subscribe({
      next: (res) => {
        this.toast.success(`Location request sent to ${res.data?.sentCount ?? 0} device(s)`);
        this.broadcasting.set(false);
        this.broadcastingAction.set('');
      },
      error: () => {
        this.toast.error('Broadcast failed');
        this.broadcasting.set(false);
        this.broadcastingAction.set('');
      }
    });
  }

  batteryColor(level: number | null): string {
    if (level === null) return 'var(--text-muted)';
    if (level >= 50) return 'var(--success)';
    if (level >= 20) return 'var(--warning)';
    return 'var(--danger)';
  }

  activityIcon(type: string): string {
    const map: Record<string, string> = {
      DEVICE_CONNECTED: 'bi-plug-fill',
      DEVICE_DISCONNECTED: 'bi-plug',
      COMMAND_RESULT: 'bi-terminal-fill',
      SCREENSHOT_CAPTURED: 'bi-camera-fill',
      LOCATION_UPDATED: 'bi-geo-alt-fill',
      POLICY_APPLIED: 'bi-shield-check',
      STUDENT_MAPPED: 'bi-person-check-fill',
      STUDENT_UNMAPPED: 'bi-person-dash-fill',
      TAB_ACCESS_ENABLED: 'bi-unlock-fill',
      TAB_ACCESS_DISABLED: 'bi-lock-fill',
      MDM_TAMPER_ATTEMPT: 'bi-shield-exclamation',
      ADMIN_RIGHTS_REVOKE_ATTEMPT: 'bi-shield-x',
      POLICY_VIOLATION: 'bi-exclamation-triangle-fill',
      DEVICE_LOCKED: 'bi-lock-fill',
      DEVICE_UNLOCKED: 'bi-unlock-fill',
      BATTERY_CRITICAL: 'bi-battery'
    };
    return map[type] ?? 'bi-circle';
  }

  activityBadgeClass(type: string): string {
    if (['MDM_TAMPER_ATTEMPT', 'ADMIN_RIGHTS_REVOKE_ATTEMPT', 'POLICY_VIOLATION', 'DEVICE_LOCKED', 'GEOFENCE_EXIT'].includes(type)) return 'status-danger';
    if (['BATTERY_CRITICAL', 'TAB_ACCESS_DISABLED', 'STUDENT_UNMAPPED', 'DEVICE_DISCONNECTED'].includes(type)) return 'status-warning';
    if (['DEVICE_CONNECTED', 'POLICY_APPLIED', 'STUDENT_MAPPED', 'TAB_ACCESS_ENABLED', 'DEVICE_UNLOCKED'].includes(type)) return 'status-success';
    return 'status-info';
  }

  timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  }

  deviceName(deviceId: string): string {
    return this.deviceStore.devices().find((d) => d.deviceId === deviceId)?.deviceName ?? deviceId;
  }
}
