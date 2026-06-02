import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSliderModule } from '@angular/material/slider';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { DeviceService } from '../../../core/services/device.service';
import { CommandService } from '../../../core/services/command.service';
import { StudentService } from '../../../core/services/student.service';
import { Device, CommandLog, Student } from '../../../core/models';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-device-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, MatTabsModule, MatIconModule, MatButtonModule,
    MatProgressSpinnerModule, MatSnackBarModule, MatFormFieldModule, MatInputModule,
    MatSliderModule, MatDialogModule, MatSelectModule],
  templateUrl: './device-detail.component.html',
  styleUrl: './device-detail.component.scss',
})
export class DeviceDetailComponent implements OnInit {
  private route          = inject(ActivatedRoute);
  private deviceService  = inject(DeviceService);
  private commandService = inject(CommandService);
  private studentService = inject(StudentService);
  private snackBar       = inject(MatSnackBar);
  private dialog         = inject(MatDialog);

  device           = signal<Device | null>(null);
  loading          = signal(true);
  history          = signal<CommandLog[]>([]);
  historyLoading   = signal(false);
  configError      = signal(false);
  students         = signal<Student[]>([]);
  screenshotImage   = signal<string | null>(null);
  screenshotLoading = signal(false);
  locationLoading   = signal(false);

  // Form fields
  wifiSsid = ''; wifiPassword = '';
  volume = 50; brightness = 80;
  launcherPackages = ''; allowlistPackages = '';
  singlePackage = ''; appConfigJson = '';
  selectedStudentId = '';

  get deviceId(): string { return this.route.snapshot.paramMap.get('deviceId') ?? ''; }

  ngOnInit(): void { this.loadDevice(); this.loadHistory(); this.loadStudents(); }

  loadDevice(): void {
    this.loading.set(true);
    this.deviceService.getDevice(this.deviceId).subscribe({
      next: (res) => { if (res.success && res.data) this.device.set(res.data); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  loadHistory(): void {
    this.historyLoading.set(true);
    this.deviceService.getCommandHistory(this.deviceId).subscribe({
      next: (res) => { if (res.success && res.data) this.history.set(res.data.logs); this.historyLoading.set(false); },
      error: () => this.historyLoading.set(false),
    });
  }

  loadStudents(): void {
    this.studentService.listStudents({ limit: 500 }).subscribe({
      next: (res) => { if (res.success && res.data) this.students.set(res.data.students); },
      error: () => {},
    });
  }

  send(type: string, payload: Record<string, unknown> = {}): void {
    this.commandService.sendCommand(this.deviceId, { type, payload }).subscribe({
      next: (res) => {
        this.snackBar.open(res.success ? `✓ ${type} sent` : 'Device offline — logged', 'OK', { duration: 3000 });
        this.loadHistory();
      },
      error: (e) => this.snackBar.open(e.error?.message || 'Command failed', 'OK', { duration: 4000 }),
    });
  }

  confirmSend(type: string, message: string): void {
    this.dialog.open(ConfirmDialogComponent, { data: { message, confirmLabel: type } })
      .afterClosed().subscribe(ok => { if (ok) this.send(type); });
  }

  connectWifi(): void { this.send('CONNECT_WIFI', { ssid: this.wifiSsid, password: this.wifiPassword }); }
  setLauncherApps(): void { this.send('SET_LAUNCHER_APPS', { packages: this.launcherPackages.split('\n').map(s => s.trim()).filter(Boolean) }); }
  setAllowlist(): void { this.send('SET_APP_ALLOWLIST', { packages: this.allowlistPackages.split('\n').map(s => s.trim()).filter(Boolean) }); }

  setAppConfig(): void {
    try { const config = JSON.parse(this.appConfigJson); this.configError.set(false); this.send('SET_APP_CONFIG', { config }); }
    catch { this.configError.set(true); }
  }

  getLocation(): void {
    this.locationLoading.set(true);
    this.commandService.sendCommand(this.deviceId, { type: 'GET_LOCATION' }).subscribe({
      next: (res) => {
        this.locationLoading.set(false);
        this.snackBar.open(res.success ? '📍 Location updated' : 'Device offline — logged', 'OK', { duration: 3000 });
        this.loadDevice();
        this.loadHistory();
      },
      error: (e) => {
        this.locationLoading.set(false);
        this.snackBar.open(e.error?.message || 'Location failed', 'OK', { duration: 4000 });
      }
    });
  }

  takeScreenshot(): void {
    this.screenshotLoading.set(true);
    this.screenshotImage.set(null);
    this.commandService.requestScreenshot(this.deviceId).subscribe({
      next: (res) => {
        this.screenshotLoading.set(false);
        if (res.success && res.data?.image) {
          this.screenshotImage.set(res.data.image);
        } else {
          this.snackBar.open('Screenshot timed out or device did not respond', 'OK', { duration: 4000 });
        }
        this.loadHistory();
      },
      error: (e) => {
        this.screenshotLoading.set(false);
        this.snackBar.open(e.error?.message || 'Screenshot failed', 'OK', { duration: 4000 });
      }
    });
  }

  assignStudent(): void {
    if (!this.selectedStudentId) return;
    this.studentService.assignDevice(this.selectedStudentId, this.deviceId).subscribe({
      next: (res) => { this.snackBar.open(res.success ? 'Student assigned!' : (res.message || 'Failed'), 'OK', { duration: 3000 }); },
      error: (e) => this.snackBar.open(e.error?.message || 'Failed', 'OK', { duration: 3000 }),
    });
  }

  infoRows(): { label: string; value: string }[] {
    const d = this.device();
    if (!d) return [];
    return [
      { label: 'Device Name', value: d.deviceName }, { label: 'Device ID', value: d.deviceId },
      { label: 'Manufacturer', value: d.manufacturer }, { label: 'Model', value: d.model },
      { label: 'Android', value: d.androidVersion }, { label: 'SDK', value: d.sdkVersion },
      { label: 'Serial', value: d.serialNumber }, { label: 'Battery', value: d.batteryLevel !== null ? `${d.batteryLevel}%` : '—' },
      { label: 'Registered', value: new Date(d.registeredAt).toLocaleString() },
      { label: 'Last Seen', value: new Date(d.lastSeen).toLocaleString() },
    ];
  }

  statusClass(status: string): string {
    return { SENT: 'sent', SUCCESS: 'success', FAILURE: 'failure', DEVICE_OFFLINE: 'device-offline' }[status] ?? '';
  }

  hasPayload(p: Record<string, unknown>): boolean { return Object.keys(p ?? {}).length > 0; }
}
