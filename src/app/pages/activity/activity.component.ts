import { Component, OnInit, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import * as XLSX from 'xlsx';
import { AnalyticsService, SystemAnalyticsData } from '../../core/services/analytics.service';
import { DeviceService } from '../../core/services/device.service';
import { StudentService } from '../../core/services/student.service';
import { ToastService } from '../../core/services/toast.service';
import { Device, Student, ActivityLog } from '../../core/models';

const ACTIVITY_TYPES = [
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

const SOURCES = ['system','mobile','external','websocket'];

@Component({
  selector: 'app-activity',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './activity.component.html',
  styleUrl: './activity.component.scss',
})
export class ActivityComponent implements OnInit {
  private analyticsSvc = inject(AnalyticsService);
  private deviceSvc    = inject(DeviceService);
  private studentSvc   = inject(StudentService);
  private toast        = inject(ToastService);

  // ── Data ──────────────────────────────────────────────────────────────────
  systemStats  = signal<SystemAnalyticsData | null>(null);
  devices      = signal<Device[]>([]);
  students     = signal<Student[]>([]);
  logs         = signal<ActivityLog[]>([]);

  // ── Loading ────────────────────────────────────────────────────────────────
  statsLoading  = signal(true);
  logsLoading   = signal(false);
  exporting     = signal(false);

  // ── Pagination ────────────────────────────────────────────────────────────
  page       = signal(1);
  limit      = 50;
  total      = signal(0);
  hasMore    = computed(() => this.logs().length < this.total());

  // ── Filters ───────────────────────────────────────────────────────────────
  filterDevice       = signal('');
  filterType         = signal('');
  filterSource       = signal('');
  filterEnrollment   = signal('');
  filterFrom         = signal('');
  filterTo           = signal('');
  enrollmentError    = signal('');

  // ── Expanded rows ─────────────────────────────────────────────────────────
  expandedRows = new Set<string>();

  // ── Date range presets ────────────────────────────────────────────────────
  datePreset = signal('');

  readonly activityTypes = ACTIVITY_TYPES;
  readonly sources       = SOURCES;

  // ── Computed breakdown max for bar width ─────────────────────────────────
  breakdownMax = computed(() => {
    const b = this.systemStats()?.activity?.breakdown ?? [];
    return b.length > 0 ? Math.max(...b.map(i => i.count)) : 1;
  });

  ngOnInit(): void {
    this.loadDevices();
    this.loadStudents();
    this.loadSystemStats();
    this.loadLogs(true);
  }

  // ── Loaders ────────────────────────────────────────────────────────────────
  loadDevices(): void {
    this.deviceSvc.getDevices().subscribe({
      next: (res) => { if (res.success && res.data) this.devices.set(res.data.devices); }
    });
  }

  loadStudents(): void {
    this.studentSvc.listStudents({ limit: 500 }).subscribe({
      next: (res) => { if (res.success && res.data) this.students.set(res.data.students); }
    });
  }

  loadSystemStats(): void {
    this.statsLoading.set(true);
    this.analyticsSvc.getSystemAnalytics(this.filterFrom() || undefined, this.filterTo() || undefined).subscribe({
      next: (res) => {
        if (res.success && res.data) this.systemStats.set(res.data);
        this.statsLoading.set(false);
      },
      error: () => this.statsLoading.set(false),
    });
  }

  loadLogs(reset = true): void {
    const deviceId = this.resolveDeviceId();
    if (deviceId === null) return; // enrollment not found — error shown

    if (reset) { this.page.set(1); this.logs.set([]); }
    this.logsLoading.set(true);

    const filters: Record<string, unknown> = {
      page:  this.page(),
      limit: this.limit,
    };
    if (deviceId)                filters['deviceId']     = deviceId;
    if (this.filterType())       filters['activityType'] = this.filterType();
    if (this.filterSource())     filters['source']       = this.filterSource();
    if (this.filterFrom())       filters['from']         = this.filterFrom();
    if (this.filterTo())         filters['to']           = this.filterTo();

    this.analyticsSvc.getActivityLog(filters).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.total.set(res.data.total);
          if (reset) this.logs.set(res.data.logs);
          else       this.logs.update(l => [...l, ...res.data!.logs]);
        }
        this.logsLoading.set(false);
      },
      error: () => this.logsLoading.set(false),
    });
  }

  loadMore(): void {
    this.page.update(p => p + 1);
    this.loadLogs(false);
  }

  applyFilters(): void {
    this.enrollmentError.set('');
    if (this.filterEnrollment()) {
      const s = this.students().find(
        st => st.enrollmentNumber.toLowerCase() === this.filterEnrollment().toLowerCase().trim()
      );
      if (!s) { this.enrollmentError.set(`No student found with enrollment "${this.filterEnrollment()}"`); return; }
      if (!s.deviceId) { this.enrollmentError.set(`Student "${s.name}" has no device assigned`); return; }
    }
    this.loadSystemStats();
    this.loadLogs(true);
  }

  clearFilters(): void {
    this.filterDevice.set('');
    this.filterType.set('');
    this.filterSource.set('');
    this.filterEnrollment.set('');
    this.filterFrom.set('');
    this.filterTo.set('');
    this.datePreset.set('');
    this.enrollmentError.set('');
    this.loadSystemStats();
    this.loadLogs(true);
  }

  setDatePreset(preset: string): void {
    this.datePreset.set(preset);
    const now   = new Date();
    const today = now.toISOString().split('T')[0];

    if (preset === 'today') {
      this.filterFrom.set(today);
      this.filterTo.set(today);
    } else if (preset === '7d') {
      const d = new Date(now); d.setDate(d.getDate() - 7);
      this.filterFrom.set(d.toISOString().split('T')[0]);
      this.filterTo.set(today);
    } else if (preset === '30d') {
      const d = new Date(now); d.setDate(d.getDate() - 30);
      this.filterFrom.set(d.toISOString().split('T')[0]);
      this.filterTo.set(today);
    }
    this.applyFilters();
  }

  // ── Enrollment → deviceId resolution ─────────────────────────────────────
  private resolveDeviceId(): string | null {
    if (this.filterEnrollment()) {
      const s = this.students().find(
        st => st.enrollmentNumber.toLowerCase() === this.filterEnrollment().toLowerCase().trim()
      );
      if (!s || !s.deviceId) return null;
      return s.deviceId;
    }
    return this.filterDevice() || '';
  }

  // ── Export Excel ──────────────────────────────────────────────────────────
  exportExcel(): void {
    this.exporting.set(true);
    const deviceId = this.resolveDeviceId();

    const filters: Record<string, unknown> = {};
    if (deviceId)              filters['deviceId']     = deviceId;
    if (this.filterType())     filters['activityType'] = this.filterType();
    if (this.filterSource())   filters['source']       = this.filterSource();
    if (this.filterFrom())     filters['from']         = this.filterFrom();
    if (this.filterTo())       filters['to']           = this.filterTo();

    this.analyticsSvc.exportActivityLog(filters).subscribe({
      next: (res) => {
        if (!res.success || !res.data) {
          this.toast.error('Export failed');
          this.exporting.set(false);
          return;
        }

        const rows = res.data.logs.map((log, i) => {
          const student = this.students().find(s => s.studentId === log.studentId);
          const device  = this.devices().find(d => d.deviceId === log.deviceId);
          return {
            '#':            i + 1,
            'Activity Type': log.activityType,
            'Device Name':   device?.deviceName ?? log.deviceId,
            'Device ID':     log.deviceId,
            'Student Name':  student?.name ?? '—',
            'Enrollment No': student?.enrollmentNumber ?? '—',
            'Source':        log.source,
            'Meta':          JSON.stringify(log.meta ?? {}),
            'Date & Time':   new Date(log.createdAt).toLocaleString(),
          };
        });

        const ws   = XLSX.utils.json_to_sheet(rows);
        const wb   = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Activity Log');

        // Column widths
        ws['!cols'] = [
          { wch: 5 }, { wch: 35 }, { wch: 22 }, { wch: 36 },
          { wch: 22 }, { wch: 18 }, { wch: 12 }, { wch: 40 }, { wch: 22 },
        ];

        const date     = new Date().toISOString().split('T')[0];
        const filename = `activity-log-${date}.xlsx`;
        XLSX.writeFile(wb, filename);

        this.toast.success(`Exported ${rows.length} records to ${filename}`);
        this.exporting.set(false);
      },
      error: () => {
        this.toast.error('Export failed');
        this.exporting.set(false);
      }
    });
  }

  // ── Row helpers ───────────────────────────────────────────────────────────
  toggleRow(id: string): void {
    this.expandedRows.has(id) ? this.expandedRows.delete(id) : this.expandedRows.add(id);
  }
  isExpanded(id: string): boolean { return this.expandedRows.has(id); }

  deviceName(deviceId: string): string {
    return this.devices().find(d => d.deviceId === deviceId)?.deviceName ?? deviceId;
  }

  studentName(studentId: string | null): string {
    if (!studentId) return '—';
    const s = this.students().find(s => s.studentId === studentId);
    return s ? `${s.name} (${s.enrollmentNumber})` : studentId;
  }

  activityBadgeClass(type: string): string {
    if (['MDM_TAMPER_ATTEMPT','ADMIN_RIGHTS_REVOKE_ATTEMPT','POLICY_VIOLATION',
         'DEVICE_LOCKED','UNKNOWN_APP_INSTALL_ATTEMPT','GEOFENCE_EXIT',
         'APP_BLOCKED'].includes(type)) return 'status-danger';
    if (['BATTERY_CRITICAL','USB_CONNECT_ATTEMPT','UNKNOWN_WIFI_ATTEMPT',
         'TAB_ACCESS_DISABLED','STUDENT_UNMAPPED'].includes(type)) return 'status-warning';
    if (['DEVICE_CONNECTED','POLICY_APPLIED','STUDENT_MAPPED',
         'TAB_ACCESS_ENABLED','DEVICE_UNLOCKED','WIFI_CONNECTED'].includes(type)) return 'status-success';
    return 'status-info';
  }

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

  barWidth(count: number): string {
    return `${Math.round((count / this.breakdownMax()) * 100)}%`;
  }

  barColor(type: string): string {
    const cls = this.activityBadgeClass(type);
    if (cls === 'status-danger')  return 'var(--danger)';
    if (cls === 'status-warning') return 'var(--warning)';
    if (cls === 'status-success') return 'var(--success)';
    return 'var(--accent)';
  }

  commandTotal = computed(() => {
    return (this.systemStats()?.commands?.stats ?? [])
      .reduce((acc, s) => acc + s.count, 0);
  });

  hasActiveFilters = computed(() =>
    !!this.filterDevice() || !!this.filterType() || !!this.filterSource() ||
    !!this.filterEnrollment() || !!this.filterFrom() || !!this.filterTo()
  );
}