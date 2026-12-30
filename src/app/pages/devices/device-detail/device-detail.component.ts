import { Component, OnInit, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PagerComponent } from '../../../shared/components/pager.component';
import { paged } from '../../../shared/paged';
import { DeviceService } from '../../../core/services/device.service';
import { CommandService } from '../../../core/services/command.service';
import { StudentService } from '../../../core/services/student.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { DeviceDeleteService } from '../../../core/services/device-delete.service';
import { AuthService } from '../../../core/services/auth.service';
import { StaffService, StaffCodePurpose } from '../../../core/services/staff.service';
import { AppCatalogService } from '../../../core/services/appCatelog.service';
import { Device, CommandLog, Student, DevicePolicy, ActivityLog } from '../../../core/models';

const ACTIVITY_LOG_TYPES = [
  'DEVICE_CONNECTED','DEVICE_DISCONNECTED','DEVICE_REGISTERED','DEVICE_VERIFIED','DEVICE_DELETED',
  'COMMAND_RESULT','SCREENSHOT_CAPTURED','LOCATION_UPDATED',
  'POLICY_APPLIED','POLICY_FETCHED','STUDENT_MAPPED','STUDENT_UNMAPPED',
  'TAB_ACCESS_ENABLED','TAB_ACCESS_DISABLED','STUDENT_VERIFY_ATTEMPT',
  'APP_OPENED','APP_CLOSED','APP_BLOCKED','UNKNOWN_APP_INSTALL_ATTEMPT',
  'SCREEN_ON','SCREEN_OFF','SCREEN_UNLOCKED',
  'POLICY_VIOLATION','USB_CONNECT_ATTEMPT',
  'BATTERY_LOW','BATTERY_CRITICAL','DEVICE_CHARGING','STORAGE_LOW',
  'WIFI_CONNECTED','WIFI_DISCONNECTED','UNKNOWN_WIFI_ATTEMPT',
  'MDM_TAMPER_ATTEMPT','ADMIN_RIGHTS_REVOKE_ATTEMPT','GEOFENCE_EXIT',
  'DEVICE_LOCKED','DEVICE_UNLOCKED',
];

@Component({
  selector: 'app-device-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, PagerComponent],
  templateUrl: './device-detail.component.html',
  styleUrl: './device-detail.component.scss',
})
export class DeviceDetailComponent implements OnInit {
  private route         = inject(ActivatedRoute);
  private deviceSvc     = inject(DeviceService);
  private commandSvc    = inject(CommandService);
  private studentSvc    = inject(StudentService);
  private toast         = inject(ToastService);
  private confirmSvc    = inject(ConfirmService);
  private router        = inject(Router);
  private deleter       = inject(DeviceDeleteService);
  isAdmin               = inject(AuthService).isAdmin();
  private staff         = inject(StaffService);
  private catalog       = inject(AppCatalogService);

  // Codes that work on the tablet without internet
  codePurpose: StaffCodePurpose = 'maintenance';
  codeReason      = '';
  staffCode       = signal<{ code: string; until: string; purpose: StaffCodePurpose } | null>(null);
  codeBusy        = signal(false);
  clearPackage    = '';

  // ── Signals ────────────────────────────────────────────────────────────────
  device          = signal<Device | null>(null);
  student         = signal<Student | null>(null);
  devicePolicy    = signal<DevicePolicy | null>(null);
  history         = signal<CommandLog[]>([]);
  historyPager = paged(() => this.history());
  activityLogs    = signal<ActivityLog[]>([]);

  loading         = signal(true);
  historyLoading  = signal(false);
  activityLoading = signal(false);
  screenshotLoading = signal(false);
  locationLoading = signal(false);
  tabAccessSaving = signal(false);
  unassigning     = signal(false);
  deleting        = signal(false);

  activeTab       = signal<'info' | 'commands' | 'activity' | 'history'>('info');

  // Screenshot
  screenshotImage = signal<string | null>(null);

  // Activity filters
  activityTypeFilter = signal('');
  activityFrom       = signal('');
  activityTo         = signal('');
  activityPage       = signal(1);
  activityTotal      = signal(0);
  activityLimit      = 30;

  // Expanded history rows
  expandedRows = new Set<string>();

  readonly activityTypes = ACTIVITY_LOG_TYPES;

  get deviceId(): string { return this.route.snapshot.paramMap.get('deviceId') ?? ''; }

  ngOnInit(): void {
    this.loadDevice();
    this.loadHistory();
    if (this.isAdmin && !this.catalog.apps().length) this.catalog.list().subscribe();
  }

  // ── Loaders ────────────────────────────────────────────────────────────────
  loadDevice(): void {
    this.loading.set(true);
    this.deviceSvc.getDevice(this.deviceId).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.device.set(res.data);
          this.loadStudent();
          this.loadDevicePolicy();
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  loadStudent(): void {
    this.studentSvc.listStudents({ deviceId: this.deviceId, limit: 1 }).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          const s = res.data.students[0] ?? null;
          this.student.set(s);
        }
      }
    });
  }

  loadDevicePolicy(): void {
    this.deviceSvc.getDevicePolicy(this.deviceId).subscribe({
      next: (res) => { if (res.success && res.data) this.devicePolicy.set(res.data.policy); },
      error: () => {}
    });
  }

  loadHistory(): void {
    this.historyLoading.set(true);
    this.deviceSvc.getCommandHistory(this.deviceId).subscribe({
      next: (res) => {
        if (res.success && res.data) this.history.set(res.data.logs);
        this.historyLoading.set(false);
      },
      error: () => this.historyLoading.set(false),
    });
  }

  loadActivityLog(reset = true): void {
    if (reset) { this.activityPage.set(1); this.activityLogs.set([]); }
    this.activityLoading.set(true);
    const filters: Record<string, unknown> = {
      page:  this.activityPage(),
      limit: this.activityLimit,
    };
    if (this.activityTypeFilter()) filters['activityType'] = this.activityTypeFilter();
    if (this.activityFrom())       filters['from']         = this.activityFrom();
    if (this.activityTo())         filters['to']           = this.activityTo();

    this.deviceSvc.getActivityLog(this.deviceId, filters).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.activityTotal.set(res.data.total);
          if (reset) this.activityLogs.set(res.data.logs);
          else       this.activityLogs.update(l => [...l, ...res.data!.logs]);
        }
        this.activityLoading.set(false);
      },
      error: () => this.activityLoading.set(false),
    });
  }

  loadMore(): void {
    this.activityPage.update(p => p + 1);
    this.loadActivityLog(false);
  }

  onTabChange(tab: 'info' | 'commands' | 'activity' | 'history'): void {
    this.activeTab.set(tab);
    if (tab === 'activity' && this.activityLogs().length === 0) {
      this.loadActivityLog();
    }
    if (tab === 'history' && this.history().length === 0) {
      this.loadHistory();
    }
  }

  createStaffCode(): void {
    if (this.codeReason.trim().length < 5) { this.toast.warning('Please write a short reason. It is kept in the activity log.'); return; }
    const purpose = this.codePurpose;
    this.codeBusy.set(true);
    this.staff.createStaffCode(this.deviceId, purpose, this.codeReason.trim()).subscribe({
      next: (res) => {
        // The reason stays, so another code is one press away
        if (res.data) this.staffCode.set({ code: res.data.code, until: res.data.validUntil, purpose });
        this.codeBusy.set(false);
      },
      error: (e) => { this.toast.error(e.error?.message || 'Could not create a code'); this.codeBusy.set(false); }
    });
  }

  /** The approved apps of this tablet's policy, for clearing one of them. */
  policyApps(): { packageName: string; name: string }[] {
    const payload = this.devicePolicy()?.commands.find((c) => c.type === 'SET_APP_ALLOWLIST')?.payload;
    const list = (payload?.['apps'] ?? payload?.['packages'] ?? []) as (string | { packageName: string })[];
    return list.map((a) => (typeof a === 'string' ? a : a.packageName)).map((packageName) => ({ packageName, name: this.catalog.apps().find((a) => a.packageName === packageName)?.appName ?? packageName }));
  }

  async clearAppData(): Promise<void> {
    const app = this.policyApps().find((a) => a.packageName === this.clearPackage);
    if (!app) return;
    const sure = await this.confirmSvc.confirm({ title: 'Clear app data', message: `Delete all data of ${app.name} on this tablet? The student is signed out of it, and work that was not sent yet is lost.`, confirmLabel: 'Clear data', type: 'danger' }).toPromise();
    if (sure) this.send('CLEAR_APP_DATA', { packageName: app.packageName });
  }

  messageText = '';
  sendMessage(): void {
    const text = this.messageText.trim();
    if (!text) return;
    this.commandSvc.sendCommand(this.deviceId, { type: 'MESSAGE', payload: { text } }).subscribe({
      next: (res) => { this.messageText = ''; this.sentMessage('Message', res.data?.waitsMinutes); this.loadHistory(); },
      error: (e) => this.toast.error(e.error?.message || 'The message could not be sent'),
    });
  }

  // ── Commands ───────────────────────────────────────────────────────────────
  send(type: string, payload: Record<string, unknown> = {}): void {
    this.commandSvc.sendCommand(this.deviceId, { type, payload }).subscribe({
      next: (res) => {
        this.sentMessage(type, res.data?.waitsMinutes);
        this.loadHistory();
      },
      error: (e) => this.toast.error(e.error?.message || 'Command failed'),
    });
  }

  private sentMessage(what: string, waitsMinutes?: number): void {
    if (!waitsMinutes) { this.toast.success(`${what} sent`); return; }
    const time = waitsMinutes >= 1440 ? '24 hours' : waitsMinutes >= 60 ? '1 hour' : `${waitsMinutes} minutes`;
    this.toast.warning(`The tablet is offline. It does this if it connects within ${time}.`);
  }

  async confirmSend(type: string, title: string, message: string, danger = false): Promise<void> {
    const confirmed = await this.confirmSvc.confirm({
      title,
      message,
      confirmLabel: type,
      type: danger ? 'danger' : 'warning'
    }).toPromise();
    if (confirmed) this.send(type);
  }

  getLocation(): void {
    this.locationLoading.set(true);
    this.commandSvc.sendCommand(this.deviceId, { type: 'GET_LOCATION' }).subscribe({
      next: (res) => {
        this.locationLoading.set(false);
        this.sentMessage('Location request', res.data?.waitsMinutes);
        setTimeout(() => this.loadDevice(), 3000);
        this.loadHistory();
      },
      error: (e) => { this.locationLoading.set(false); this.toast.error(e.error?.message || 'Failed'); }
    });
  }

  takeScreenshot(): void {
    this.screenshotLoading.set(true);
    this.screenshotImage.set(null);
    this.commandSvc.requestScreenshot(this.deviceId).subscribe({
      next: (res) => {
        this.screenshotLoading.set(false);
        if (res.success && res.data?.image) {
          this.screenshotImage.set(res.data.image);
          this.toast.success('Screenshot captured');
        } else {
          this.toast.warning('Screenshot timed out or device did not respond');
        }
        this.loadHistory();
      },
      error: (e) => {
        this.screenshotLoading.set(false);
        this.toast.error(e.error?.message || 'Screenshot failed');
      }
    });
  }

  // ── Student actions ────────────────────────────────────────────────────────
  async toggleTabAccess(): Promise<void> {
    const s = this.student();
    if (!s) return;
    const newVal = !s.tabAccessEnabled;
    const confirmed = await this.confirmSvc.confirm({
      title:        newVal ? 'Enable Tab Access' : 'Disable Tab Access',
      message:      newVal
        ? `Enable MDM tab access for ${s.name}?`
        : `Disable MDM tab access for ${s.name}? This removes all apps from the tablet until access is enabled again.`,
      confirmLabel: newVal ? 'Enable' : 'Disable',
      type:         newVal ? 'primary' : 'warning'
    }).toPromise();

    if (!confirmed) return;

    this.tabAccessSaving.set(true);
    this.studentSvc.toggleTabAccess(s.studentId, newVal).subscribe({
      next: (res) => {
        if (res.success) {
          this.toast.success(`Tab access ${newVal ? 'enabled' : 'disabled'}`);
          this.student.update(st => st ? { ...st, tabAccessEnabled: newVal } : st);
        } else {
          this.toast.error(res.message || 'Failed');
        }
        this.tabAccessSaving.set(false);
      },
      error: (e) => { this.toast.error(e.error?.message || 'Failed'); this.tabAccessSaving.set(false); }
    });
  }

  async unassignDevice(): Promise<void> {
    const s = this.student();
    if (!s) return;
    const confirmed = await this.confirmSvc.confirm({
      title:        'Unassign Device',
      message:      `Unassign this device from ${s.name}? The device stays managed and can be given to another student.`,
      confirmLabel: 'Unassign',
      type:         'danger'
    }).toPromise();

    if (!confirmed) return;

    this.unassigning.set(true);
    this.studentSvc.unassignDevice(s.studentId).subscribe({
      next: (res) => {
        if (res.success) {
          this.toast.success('Device unassigned');
          this.student.set(null);
          this.devicePolicy.set(null);
        } else {
          this.toast.error(res.message || 'Failed');
        }
        this.unassigning.set(false);
      },
      error: (e) => { this.toast.error(e.error?.message || 'Failed'); this.unassigning.set(false); }
    });
  }

  async deleteDevice(): Promise<void> {
    const d = this.device();
    if (!d) return;
    this.deleting.set(true);
    const deleted = await this.deleter.delete(d, this.student()?.name);
    this.deleting.set(false);
    if (deleted) this.router.navigate(['/devices']);
  }

  failedSettings(): { type: string; message?: string }[] {
    return (this.devicePolicy()?.results ?? []).filter((r) => r.status === 'FAILURE');
  }

  // ── History helpers ────────────────────────────────────────────────────────
  toggleRow(id: string): void {
    this.expandedRows.has(id) ? this.expandedRows.delete(id) : this.expandedRows.add(id);
  }

  isExpanded(id: string): boolean { return this.expandedRows.has(id); }

  hasPayload(p: Record<string, unknown>): boolean { return Object.keys(p ?? {}).length > 0; }

  statusBadgeClass(status: string): string {
    return {
      SENT:           'status-info',
      SUCCESS:        'status-success',
      FAILURE:        'status-danger',
      DEVICE_OFFLINE: 'status-warning',
    }[status] ?? 'status-muted';
  }

  // ── Activity helpers ───────────────────────────────────────────────────────
  activityIcon(type: string): string {
    const map: Record<string, string> = {
      DEVICE_CONNECTED:            'bi-plug-fill',
      DEVICE_DISCONNECTED:         'bi-plug',
      DEVICE_REGISTERED:           'bi-phone-fill',
      DEVICE_VERIFIED:             'bi-patch-check-fill',
      DEVICE_DELETED:              'bi-trash-fill',
      COMMAND_RESULT:              'bi-terminal-fill',
      SCREENSHOT_CAPTURED:         'bi-camera-fill',
      LOCATION_UPDATED:            'bi-geo-alt-fill',
      POLICY_APPLIED:              'bi-shield-check',
      POLICY_FETCHED:              'bi-shield',
      STUDENT_MAPPED:              'bi-person-check-fill',
      STUDENT_UNMAPPED:            'bi-person-dash-fill',
      TAB_ACCESS_ENABLED:          'bi-unlock-fill',
      TAB_ACCESS_DISABLED:         'bi-lock-fill',
      STUDENT_VERIFY_ATTEMPT:      'bi-person-badge',
      APP_OPENED:                  'bi-app',
      APP_CLOSED:                  'bi-x-circle',
      APP_BLOCKED:                 'bi-slash-circle',
      UNKNOWN_APP_INSTALL_ATTEMPT: 'bi-exclamation-diamond',
      SCREEN_ON:                   'bi-display',
      SCREEN_OFF:                  'bi-display-fill',
      SCREEN_UNLOCKED:             'bi-unlock',
      POLICY_VIOLATION:            'bi-exclamation-triangle-fill',
      USB_CONNECT_ATTEMPT:         'bi-usb-symbol',
      BATTERY_LOW:                 'bi-battery-half',
      BATTERY_CRITICAL:            'bi-battery',
      DEVICE_CHARGING:             'bi-battery-charging',
      STORAGE_LOW:                 'bi-hdd-fill',
      WIFI_CONNECTED:              'bi-wifi',
      WIFI_DISCONNECTED:           'bi-wifi-off',
      UNKNOWN_WIFI_ATTEMPT:        'bi-wifi-2',
      MDM_TAMPER_ATTEMPT:          'bi-shield-exclamation',
      ADMIN_RIGHTS_REVOKE_ATTEMPT: 'bi-shield-x',
      GEOFENCE_EXIT:               'bi-geo-fill',
      DEVICE_LOCKED:               'bi-lock-fill',
      DEVICE_UNLOCKED:             'bi-unlock-fill',
    };
    return map[type] ?? 'bi-circle';
  }

  activityBadgeClass(type: string): string {
    if (['MDM_TAMPER_ATTEMPT','ADMIN_RIGHTS_REVOKE_ATTEMPT','FACTORY_RESET',
         'POLICY_VIOLATION','DEVICE_LOCKED','UNKNOWN_APP_INSTALL_ATTEMPT',
         'GEOFENCE_EXIT'].includes(type)) return 'status-danger';
    if (['BATTERY_CRITICAL','USB_CONNECT_ATTEMPT','UNKNOWN_WIFI_ATTEMPT',
         'TAB_ACCESS_DISABLED','STUDENT_UNMAPPED','APP_BLOCKED'].includes(type)) return 'status-warning';
    if (['DEVICE_CONNECTED','POLICY_APPLIED','STUDENT_MAPPED',
         'TAB_ACCESS_ENABLED','DEVICE_UNLOCKED','WIFI_CONNECTED'].includes(type)) return 'status-success';
    return 'status-info';
  }

  hasMoreActivity = computed(() => this.activityLogs().length < this.activityTotal());

  // ── Battery color ──────────────────────────────────────────────────────────
  batteryColor(level: number | null): string {
    if (level === null) return 'var(--text-muted)';
    if (level >= 50) return 'var(--success)';
    if (level >= 20) return 'var(--warning)';
    return 'var(--danger)';
  }
}