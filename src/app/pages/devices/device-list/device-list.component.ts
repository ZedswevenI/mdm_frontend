import { Component, OnInit, OnDestroy, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import * as XLSX from 'xlsx';
import { StudentService } from '../../../core/services/student.service';
import { ToastService } from '../../../core/services/toast.service';
import { Student, Device } from '../../../core/models';
import { DeviceStoreService } from '../../../core/services/device-store.service';
import { CommandService } from '../../../core/services/command.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { DeviceService } from '../../../core/services/device.service';

const MDM_APK_URL = 'https://z7imobileapps.s3.ap-south-1.amazonaws.com/mdm.apk';
const NO_VERSION = '__none__';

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
  public deviceStore = inject(DeviceStoreService);
  private studentSvc = inject(StudentService);
  private toast = inject(ToastService);
  private commandSvc = inject(CommandService);
  private confirmSvc = inject(ConfirmService);
  private deviceSvc = inject(DeviceService);

  deletingId = signal<string | null>(null);

  mdmUpdateLoading = signal(false);
  readonly NO_VERSION = NO_VERSION;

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

  private studentByDevice = computed(() => {
    const map = new Map<string, Student>();
    for (const s of this.students()) if (s.deviceId) map.set(s.deviceId, s);
    return map;
  });

  // One lowercase string per device covering every searchable column (dates excluded).
  private searchIndex = computed(() => {
    const students = this.studentByDevice();
    return this.deviceStore.devices().map((d) => {
      const st = students.get(d.deviceId);
      const lock = d.lockStatus && d.lockStatus !== 'UNLOCKED' ? this.lockLabel(d.lockStatus) : 'unlocked';
      const text = [
        d.deviceName, d.deviceId, d.manufacturer, d.model, `${d.manufacturer ?? ''} ${d.model ?? ''}`,
        d.androidVersion, d.mdmVersion, st?.name, st?.enrollmentNumber,
        d.connected ? 'online' : 'offline', lock, d.isVerified ? 'verified' : 'not verified'
      ].filter(Boolean).join(' ').toLowerCase();
      const battery = d.batteryLevel !== null && d.batteryLevel !== undefined ? `${d.batteryLevel}%` : '';
      return { device: d, text, battery };
    });
  });

  filtered = computed(() => {
    const terms = this.search().toLowerCase().split(/\s+/).filter(Boolean);
    const sf = this.statusFilter();
    const lf = this.lockFilter();
    const mf = this.mdmVersionFilter();
    const vf = this.verifyFilter();
<<<<<<< Updated upstream
    return this.searchIndex().filter(({ device: d, text, battery }) => {
      const matchSearch = terms.every((t) => t.endsWith('%') ? battery.startsWith(t) : text.includes(t));
=======
    return devices.filter((d) => {
      const matchSearch = !s || d.deviceName.toLowerCase().includes(s) || d.model.toLowerCase().includes(s) || d.deviceId.toLowerCase().includes(s);
>>>>>>> Stashed changes
      const matchStatus = sf === 'all' || (sf === 'online' && d.connected) || (sf === 'offline' && !d.connected);
      const matchLock = lf === 'all' || (lf === 'locked' && d.lockStatus && d.lockStatus !== 'UNLOCKED') || (lf === 'unlocked' && (!d.lockStatus || d.lockStatus === 'UNLOCKED'));
      const matchMdmVersion = mf === 'all' || (mf === NO_VERSION ? !d.mdmVersion : d.mdmVersion === mf);
      const matchVerify = vf === 'all' || (vf === 'verified' && !!d.isVerified) || (vf === 'unverified' && !d.isVerified);
      return matchSearch && matchStatus && matchLock && matchMdmVersion && matchVerify;
<<<<<<< Updated upstream
    }).map((x) => x.device);
=======
    });
>>>>>>> Stashed changes
  });
  search = signal('');
  statusFilter = signal<'all' | 'online' | 'offline'>('all');
  lockFilter = signal<'all' | 'locked' | 'unlocked'>('all');
  mdmVersionFilter = signal<string>('all');
  verifyFilter = signal<'all' | 'verified' | 'unverified'>('all');
  onlineStat = this.deviceStore.onlineCount;
  offlineStat = this.deviceStore.offlineCount;
  lockedStat = computed(() => this.deviceStore.devices().filter((d) => d.lockStatus && d.lockStatus !== 'UNLOCKED').length);

  mdmVersions = computed(() => {
    const versions = new Set(
      this.deviceStore.devices()
        .map((d) => d.mdmVersion)
        .filter((v): v is string => !!v)
    );
    return Array.from(versions).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  });
<<<<<<< Updated upstream

=======
>>>>>>> Stashed changes
  verifiedStat = computed(() => this.deviceStore.devices().filter((d) => d.isVerified).length);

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
    return this.studentByDevice().get(deviceId) ?? null;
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

  exporting = signal(false);

  exportExcel(): void {
    const devices = this.filtered();
    if (!devices.length) {
      this.toast.error('No devices to export');
      return;
    }

    this.exporting.set(true);

    const rows = devices.map((d, i) => {
      const student = this.studentForDevice(d.deviceId);
      return {
        '#':              i + 1,
        'Device Name':    d.deviceName,
        'Device ID':      d.deviceId,
        'Manufacturer':   d.manufacturer,
        'Model':          d.model,
        'Android':        d.androidVersion,
        'MDM Version':    d.mdmVersion || '—',
        'Battery (%)':    d.batteryLevel ?? '—',
        'Assigned Student': student?.name ?? '—',
        'Enrollment No':  student?.enrollmentNumber ?? '—',
        'Status':         d.connected ? 'Online' : 'Offline',
        'Lock Status':    this.lockLabel(d.lockStatus) || 'Unlocked',
        'Last Seen':      d.lastSeen ? new Date(d.lastSeen).toLocaleString() : '—',
        'Updated At':     d.updatedAt ? new Date(d.updatedAt).toLocaleString() : '—',
      };
    });

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Devices');

    ws['!cols'] = [
      { wch: 5 }, { wch: 22 }, { wch: 20 }, { wch: 14 }, { wch: 16 },
      { wch: 10 }, { wch: 12 }, { wch: 10 }, { wch: 22 }, { wch: 16 },
      { wch: 10 }, { wch: 12 }, { wch: 20 }, { wch: 20 },
    ];

    const date = new Date().toISOString().split('T')[0];
    const filename = `devices-${date}.xlsx`;
    XLSX.writeFile(wb, filename);

    this.toast.success(`Exported ${rows.length} device(s) to ${filename}`);
    this.exporting.set(false);
  }

  async deleteDevice(device: Device): Promise<void> {
    const student = this.studentForDevice(device.deviceId);
    const confirmed = await this.confirmSvc.confirm({
      title: 'Delete Device',
      message: `Remove ${device.deviceName} (${device.deviceId}) from the portal?` +
               (student ? ` It will be unassigned from ${student.name}.` : '') +
               ' Its history is kept, but the device will no longer appear or receive commands.',
      confirmLabel: 'Delete',
      type: 'danger'
    }).toPromise();
    if (!confirmed) return;

    this.deletingId.set(device.deviceId);
    this.deviceSvc.deleteDevice(device.deviceId).subscribe({
      next: (res) => {
        this.deletingId.set(null);
        if (res.success) {
          this.deviceStore.removeDevice(device.deviceId);
          this.toast.success('Device deleted');
        } else {
          this.toast.error(res.message || 'Delete failed');
        }
      },
      error: (e) => { this.toast.error(e.error?.message || 'Delete failed'); this.deletingId.set(null); }
    });
  }

  async updateMdmAppAll(): Promise<void> {
    const confirmed = await this.confirmSvc.confirm({
      title: 'Update MDM App — All Devices',
      message: `This will silently install the latest MDM build (${MDM_APK_URL}) on every currently connected device.`,
      confirmLabel: 'Broadcast Update',
      type: 'warning'
    }).toPromise();
    if (!confirmed) return;

    this.mdmUpdateLoading.set(true);
    this.commandSvc.broadcastCommand({
      type: 'INSTALL_APP',
      payload: { url: MDM_APK_URL }
    }).subscribe({
      next: (res) => {
        this.mdmUpdateLoading.set(false);
        const count = res.data?.count ?? 0;
        this.toast.success(`Update broadcast to ${count} online device(s)`);
      },
      error: (e) => {
        this.mdmUpdateLoading.set(false);
        this.toast.error(e.error?.message || 'Broadcast failed');
      }
    });
  }

  mdmUpdatingDeviceId = signal<string | null>(null);

  async updateMdmApp(device: Device): Promise<void> {
    const confirmed = await this.confirmSvc.confirm({
      title: 'Update MDM App',
      message: `This will silently install the latest MDM build on "${device.deviceName}".`,
      confirmLabel: 'Update',
      type: 'warning'
    }).toPromise();
    if (!confirmed) return;

    this.mdmUpdatingDeviceId.set(device.deviceId);
    this.commandSvc.sendCommand(device.deviceId, {
      type: 'INSTALL_APP',
      payload: { url: MDM_APK_URL }
    }).subscribe({
      next: () => {
        this.mdmUpdatingDeviceId.set(null);
        this.toast.success(`Update sent to ${device.deviceName}`);
      },
      error: (e) => {
        this.mdmUpdatingDeviceId.set(null);
        this.toast.error(e.error?.message || 'Update failed');
      }
    });
  }
}
