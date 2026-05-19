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
import { MatChipsModule } from '@angular/material/chips';
import { DeviceService } from '../../../core/services/device.service';
import { CommandService } from '../../../core/services/command.service';
import { Device, CommandLog } from '../../../core/models';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-device-detail',
  standalone: true,
  imports: [
    CommonModule, RouterLink, FormsModule,
    MatTabsModule, MatIconModule, MatButtonModule,
    MatProgressSpinnerModule, MatSnackBarModule, MatFormFieldModule,
    MatInputModule, MatSliderModule, MatDialogModule, MatChipsModule
  ],
  template: `
    <div style="margin-bottom:20px">
      <a routerLink="/devices" style="color:var(--text-muted);font-size:13px;text-decoration:none;display:flex;align-items:center;gap:4px;margin-bottom:12px">
        <mat-icon style="font-size:16px;width:16px;height:16px">arrow_back</mat-icon> Back to Devices
      </a>

      @if (device()) {
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">
          <div>
            <h1 style="font-size:22px;font-weight:600;letter-spacing:-0.02em">{{ device()!.deviceName }}</h1>
            <div style="display:flex;align-items:center;gap:10px;margin-top:4px">
              <span class="badge" [class]="device()!.connected ? 'online' : 'offline'">
                <span class="pulse" [class.offline]="!device()!.connected"></span>
                {{ device()!.connected ? 'Online' : 'Offline' }}
              </span>
              <span class="mono" style="font-size:11px;color:var(--text-muted)">{{ device()!.deviceId }}</span>
            </div>
          </div>
          <button mat-stroked-button (click)="loadDevice()" style="color:var(--text-secondary);border-color:var(--border)">
            <mat-icon>refresh</mat-icon>
          </button>
        </div>
      } @else if (loading()) {
        <div class="loading-overlay"><mat-spinner diameter="24"></mat-spinner></div>
      }
    </div>

    @if (device()) {
      <mat-tab-group animationDuration="150ms">

        <!-- ── TAB 1: Device Info ───────────────────────────────────────── -->
        <mat-tab label="Device Info">
          <div style="padding:24px 0">
            <div class="info-grid">
              @for (row of infoRows(); track row.label) {
                <div class="info-row">
                  <span class="info-label">{{ row.label }}</span>
                  <span class="info-value mono">{{ row.value || '—' }}</span>
                </div>
              }
            </div>
          </div>
        </mat-tab>

        <!-- ── TAB 2: Commands ─────────────────────────────────────────── -->
        <mat-tab label="Commands">
          <div style="padding:24px 0;display:flex;flex-direction:column;gap:24px">

            <!-- Connectivity -->
            <div class="cmd-section">
              <div class="section-title">📡 Connectivity</div>
              <div class="cmd-grid">
                <button class="cmd-btn" (click)="send('ENABLE_WIFI')">
                  <mat-icon>wifi</mat-icon> Enable WiFi
                  <span class="cmd-label">ENABLE_WIFI</span>
                </button>
                <button class="cmd-btn" (click)="send('DISABLE_WIFI')">
                  <mat-icon>wifi_off</mat-icon> Disable WiFi
                  <span class="cmd-label">DISABLE_WIFI</span>
                </button>
                <button class="cmd-btn" (click)="send('ENABLE_MOBILE_DATA')">
                  <mat-icon>signal_cellular_alt</mat-icon> Enable Data
                  <span class="cmd-label">ENABLE_MOBILE_DATA</span>
                </button>
                <button class="cmd-btn" (click)="send('DISABLE_MOBILE_DATA')">
                  <mat-icon>signal_cellular_off</mat-icon> Disable Data
                  <span class="cmd-label">DISABLE_MOBILE_DATA</span>
                </button>
              </div>

              <!-- Connect WiFi form -->
              <div class="inline-form" style="margin-top:12px">
                <div class="section-title" style="margin-bottom:8px">Connect to WiFi</div>
                <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-start">
                  <mat-form-field appearance="fill" style="max-width:200px">
                    <mat-label>SSID</mat-label>
                    <input matInput [(ngModel)]="wifiSsid">
                  </mat-form-field>
                  <mat-form-field appearance="fill" style="max-width:200px">
                    <mat-label>Password</mat-label>
                    <input matInput type="password" [(ngModel)]="wifiPassword">
                  </mat-form-field>
                  <button mat-flat-button color="primary" (click)="connectWifi()" [disabled]="!wifiSsid">
                    <mat-icon>wifi</mat-icon> Connect
                  </button>
                </div>
              </div>
            </div>

            <!-- Volume & Display -->
            <div class="cmd-section">
              <div class="section-title">🔊 Volume & Display</div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:12px;max-width:500px">
                <div>
                  <div style="font-size:13px;color:var(--text-secondary);margin-bottom:8px">
                    Volume: <strong style="color:var(--text-primary)">{{ volume }}</strong>
                  </div>
                  <mat-slider min="0" max="100" step="1" style="width:100%">
                    <input matSliderThumb [(ngModel)]="volume">
                  </mat-slider>
                  <button mat-stroked-button (click)="send('SET_VOLUME', { level: volume })" style="margin-top:8px;width:100%">
                    <mat-icon>volume_up</mat-icon> Set Volume
                  </button>
                </div>
                <div>
                  <div style="font-size:13px;color:var(--text-secondary);margin-bottom:8px">
                    Brightness: <strong style="color:var(--text-primary)">{{ brightness }}</strong>
                  </div>
                  <mat-slider min="0" max="100" step="1" style="width:100%">
                    <input matSliderThumb [(ngModel)]="brightness">
                  </mat-slider>
                  <button mat-stroked-button (click)="send('SET_BRIGHTNESS', { level: brightness })" style="margin-top:8px;width:100%">
                    <mat-icon>brightness_6</mat-icon> Set Brightness
                  </button>
                </div>
              </div>
              <div class="cmd-grid" style="margin-top:12px">
                <button class="cmd-btn" (click)="send('DISABLE_VOLUME_BUTTONS')">
                  <mat-icon>volume_mute</mat-icon> Disable Vol Buttons
                  <span class="cmd-label">DISABLE_VOLUME_BUTTONS</span>
                </button>
                <button class="cmd-btn" (click)="send('ENABLE_VOLUME_BUTTONS')">
                  <mat-icon>volume_up</mat-icon> Enable Vol Buttons
                  <span class="cmd-label">ENABLE_VOLUME_BUTTONS</span>
                </button>
              </div>
            </div>

            <!-- Kiosk & Launcher -->
            <div class="cmd-section">
              <div class="section-title">🖥️ Kiosk / Launcher</div>
              <div class="cmd-grid">
                <button class="cmd-btn" (click)="send('ENABLE_MDM_LAUNCHER')">
                  <mat-icon>lock_open</mat-icon> Enable Launcher
                  <span class="cmd-label">ENABLE_MDM_LAUNCHER</span>
                </button>
                <button class="cmd-btn" (click)="send('DISABLE_MDM_LAUNCHER')">
                  <mat-icon>lock</mat-icon> Disable Launcher
                  <span class="cmd-label">DISABLE_MDM_LAUNCHER</span>
                </button>
                <button class="cmd-btn" (click)="send('ENABLE_STATUS_BAR')">
                  <mat-icon>expand_less</mat-icon> Show Status Bar
                  <span class="cmd-label">ENABLE_STATUS_BAR</span>
                </button>
                <button class="cmd-btn" (click)="send('DISABLE_STATUS_BAR')">
                  <mat-icon>expand_more</mat-icon> Hide Status Bar
                  <span class="cmd-label">DISABLE_STATUS_BAR</span>
                </button>
                <button class="cmd-btn" (click)="send('ENABLE_RECENT_APPS')">
                  <mat-icon>view_carousel</mat-icon> Enable Recents
                  <span class="cmd-label">ENABLE_RECENT_APPS</span>
                </button>
                <button class="cmd-btn" (click)="send('DISABLE_RECENT_APPS')">
                  <mat-icon>view_carousel</mat-icon> Disable Recents
                  <span class="cmd-label">DISABLE_RECENT_APPS</span>
                </button>
              </div>
              <!-- Set Launcher Apps -->
              <div class="inline-form" style="margin-top:12px">
                <div class="section-title" style="margin-bottom:8px">Set Launcher Apps (one per line)</div>
                <textarea class="pkg-textarea" [(ngModel)]="launcherPackages" rows="3"
                  placeholder="com.example.app1&#10;com.example.app2"></textarea>
                <button mat-stroked-button (click)="setLauncherApps()" style="margin-top:8px" [disabled]="!launcherPackages">
                  <mat-icon>apps</mat-icon> Set Launcher Apps
                </button>
              </div>
            </div>
 
            <!-- App Management -->
            <div class="cmd-section">
              <div class="section-title">📦 App Management</div>
 
              <!-- Clear App Data -->
              <div class="inline-form" style="margin-top:12px">
                <div class="section-title" style="margin-bottom:8px">Clear App Data (Reset App)</div>
                <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-start">
                  <mat-form-field appearance="fill" style="max-width:300px">
                    <mat-label>Package Name</mat-label>
                    <input matInput [(ngModel)]="singlePackage" placeholder="com.example.app">
                  </mat-form-field>
                  <button mat-stroked-button (click)="send('CLEAR_APP_DATA', { packageName: singlePackage })" [disabled]="!singlePackage">
                    <mat-icon>delete_sweep</mat-icon> Clear Data
                  </button>
                </div>
              </div>

              <!-- App Config JSON -->
              <div class="inline-form" style="margin-top:12px">
                <div class="section-title" style="margin-bottom:8px">Assign Student (Updates Launcher & Apps)</div>
                <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-start">
                  <mat-form-field appearance="fill" style="max-width:200px">
                    <mat-label>Student Name</mat-label>
                    <input matInput [(ngModel)]="studentName">
                  </mat-form-field>
                  <mat-form-field appearance="fill" style="max-width:150px">
                    <mat-label>Student ID</mat-label>
                    <input matInput [(ngModel)]="studentId">
                  </mat-form-field>
                  <button mat-flat-button color="primary" (click)="assignStudent()" [disabled]="!studentName || !studentId">
                    <mat-icon>person_add</mat-icon> Assign
                  </button>
                </div>
              </div>

              <!-- Silent Install -->
              <div class="inline-form" style="margin-top:12px">
                <div class="section-title" style="margin-bottom:8px">Silent App Update (Direct APK URL)</div>
                <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-start">
                  <mat-form-field appearance="fill" style="flex:1;min-width:300px">
                    <mat-label>Public APK Link</mat-label>
                    <input matInput [(ngModel)]="apkUrl" placeholder="https://server.com/app.apk">
                  </mat-form-field>
                  <button mat-flat-button color="accent" (click)="installApp()" [disabled]="!apkUrl">
                    <mat-icon>system_update</mat-icon> Push Update
                  </button>
                </div>
              </div>

              <!-- Advanced JSON -->
            </div>

            <!-- Security -->
            <div class="cmd-section">
              <div class="section-title">🔒 Security & Administration</div>
              <div class="cmd-grid">
                <button class="cmd-btn" (click)="send('LOCK_SCREEN')">
                  <mat-icon>screen_lock_portrait</mat-icon> Lock Screen
                  <span class="cmd-label">LOCK_SCREEN</span>
                </button>
                <button class="cmd-btn" (click)="send('GET_DEVICE_INFO')">
                  <mat-icon>info</mat-icon> Get Device Info
                  <span class="cmd-label">GET_DEVICE_INFO</span>
                </button>
                <button class="cmd-btn" (click)="send('BLOCK_USB_DEBUGGING')">
                  <mat-icon>usb_off</mat-icon> Block USB Debug
                  <span class="cmd-label">BLOCK_USB_DEBUGGING</span>
                </button>
                <button class="cmd-btn" (click)="send('ALLOW_USB_DEBUGGING')">
                  <mat-icon>usb</mat-icon> Allow USB Debug
                  <span class="cmd-label">ALLOW_USB_DEBUGGING</span>
                </button>
                <button class="cmd-btn" (click)="send('BLOCK_FACTORY_RESET')">
                  <mat-icon>lock</mat-icon> Block Factory Reset
                  <span class="cmd-label">BLOCK_FACTORY_RESET</span>
                </button>
                <button class="cmd-btn" (click)="send('ALLOW_FACTORY_RESET')">
                  <mat-icon>lock_open</mat-icon> Allow Factory Reset
                  <span class="cmd-label">ALLOW_FACTORY_RESET</span>
                </button>
                <button class="cmd-btn" (click)="confirmSend('REBOOT', 'Reboot this device?')">
                  <mat-icon>restart_alt</mat-icon> Reboot
                  <span class="cmd-label">REBOOT</span>
                </button>
                <button class="cmd-btn danger" (click)="confirmSend('REMOVE_MDM', 'Remove MDM from this device? The device will no longer be managed.')">
                  <mat-icon>remove_circle</mat-icon> Remove MDM
                  <span class="cmd-label">REMOVE_MDM</span>
                </button>
                <button class="cmd-btn danger" (click)="confirmSend('FACTORY_RESET', '⚠️ Factory reset will wipe all data on this device. This cannot be undone.')">
                  <mat-icon>warning</mat-icon> Factory Reset
                  <span class="cmd-label">FACTORY_RESET</span>
                </button>
              </div>
            </div>

          </div>
        </mat-tab>

        <!-- ── TAB 3: Command History ───────────────────────────────────── -->
        <mat-tab label="History">
          <div style="padding:24px 0">
            <div style="display:flex;justify-content:flex-end;margin-bottom:16px">
              <button mat-stroked-button (click)="loadHistory()" style="color:var(--text-secondary);border-color:var(--border)">
                <mat-icon>refresh</mat-icon> Refresh
              </button>
            </div>

            @if (historyLoading()) {
              <div class="loading-overlay"><mat-spinner diameter="24"></mat-spinner></div>
            } @else if (history().length === 0) {
              <div class="empty-state">
                <mat-icon>history</mat-icon>
                <p>No commands sent yet.</p>
              </div>
            } @else {
              <div class="card" style="padding:0;overflow:hidden">
                <table>
                  <thead>
                    <tr>
                      <th>Command</th>
                      <th>Status</th>
                      <th>Result</th>
                      <th>Sent</th>
                      <th>Resolved</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (log of history(); track log.commandId) {
                      <tr>
                        <td>
                          <div class="primary">{{ log.type }}</div>
                          @if (hasPayload(log.payload)) {
                            <div class="mono" style="font-size:10px;color:var(--text-muted)">{{ log.payload | json }}</div>
                          }
                        </td>
                        <td>
                          <span class="badge" [class]="statusClass(log.status)">{{ log.status }}</span>
                        </td>
                        <td style="max-width:200px;word-break:break-word">{{ log.resultMsg || '—' }}</td>
                        <td>{{ log.sentAt | date:'MMM d, HH:mm:ss' }}</td>
                        <td>{{ log.resolvedAt ? (log.resolvedAt | date:'HH:mm:ss') : '—' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        </mat-tab>

      </mat-tab-group>
    }
  `,
  styles: [`
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0;
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      overflow: hidden;
      max-width: 700px;
    }

    .info-row {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 14px 18px;
      border-bottom: 1px solid var(--border);

      &:nth-child(odd) { border-right: 1px solid var(--border); }
    }

    .info-label {
      font-size: 11px;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.07em;
    }

    .info-value {
      font-size: 13px;
      color: var(--text-primary);
    }

    .inline-form {
      background: var(--bg-raised);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 14px;
      box-shadow: var(--shadow);
    }

    .pkg-textarea {
      width: 100%;
      max-width: 480px;
      background: var(--bg-base);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      color: var(--text-primary);
      font-family: 'IBM Plex Mono', monospace;
      font-size: 12px;
      padding: 10px;
      resize: vertical;
      outline: none;

      &:focus { border-color: var(--accent); }
    }
  `]
})
export class DeviceDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private deviceService = inject(DeviceService);
  private commandService = inject(CommandService);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);

  device = signal<Device | null>(null);
  loading = signal(true);
  history = signal<CommandLog[]>([]);
  historyLoading = signal(false);
  configError = signal(false);

  // Form fields
  wifiSsid = '';
  wifiPassword = '';
  volume = 50;
  brightness = 80;
  launcherPackages = '';
  allowlistPackages = '';
  singlePackage = '';
  appConfigJson = '';
  apkUrl = '';
  studentName = '';
  studentId = '';

  get deviceId(): string { return this.route.snapshot.paramMap.get('deviceId') ?? ''; }

  ngOnInit(): void {
    this.loadDevice();
    this.loadHistory();
  }

  loadDevice(): void {
    this.loading.set(true);
    this.deviceService.getDevice(this.deviceId).subscribe({
      next: (d) => { this.device.set(d); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  loadHistory(): void {
    this.historyLoading.set(true);
    this.deviceService.getCommandHistory(this.deviceId).subscribe({
      next: (h) => { this.history.set(h); this.historyLoading.set(false); },
      error: () => this.historyLoading.set(false)
    });
  }

  send(type: string, payload: Record<string, unknown> = {}): void {
    this.commandService.sendCommand(this.deviceId, { type, payload }).subscribe({
      next: (r) => {
        const msg = r.success ? `✓ ${type} sent` : `Device offline — logged`;
        this.snackBar.open(msg, 'OK', { duration: 3000 });
        this.loadHistory();
      },
      error: (e) => this.snackBar.open(e.error?.error || 'Command failed', 'OK', { duration: 4000 })
    });
  }

  confirmSend(type: string, message: string): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: { message, confirmLabel: type }
    });
    ref.afterClosed().subscribe(confirmed => { if (confirmed) this.send(type); });
  }

  connectWifi(): void {
    this.send('CONNECT_WIFI', { ssid: this.wifiSsid, password: this.wifiPassword });
  }

  setLauncherApps(): void {
    const packages = this.launcherPackages.split('\n').map(s => s.trim()).filter(Boolean);
    this.send('SET_LAUNCHER_APPS', { packages });
  }

  setAllowlist(): void {
    const packages = this.allowlistPackages.split('\n').map(s => s.trim()).filter(Boolean);
    this.send('SET_APP_ALLOWLIST', { packages });
  }

  setAppConfig(): void {
    try {
      const config = JSON.parse(this.appConfigJson);
      this.configError.set(false);
      this.send('SET_APP_CONFIG', { config });
    } catch {
      this.configError.set(true);
    }
  }

  assignStudent(): void {
    const config = {
      student_name: this.studentName,
      student_id: this.studentId
    };
    this.send('SET_APP_CONFIG', { config });
  }

  installApp(): void {
    if (!this.apkUrl) return;
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        message: `This will silently download and install the APK from ${this.apkUrl}. Continue?`,
        confirmLabel: 'Push Update'
      }
    });
    ref.afterClosed().subscribe(confirmed => {
      if (confirmed) this.send('INSTALL_APP', { url: this.apkUrl });
    });
  }

  infoRows(): { label: string; value: string }[] {
    const d = this.device();
    if (!d) return [];
    return [
      { label: 'Device Name', value: d.deviceName },
      { label: 'Device ID', value: d.deviceId },
      { label: 'Manufacturer', value: d.manufacturer },
      { label: 'Model', value: d.model },
      { label: 'Android Version', value: d.androidVersion },
      { label: 'SDK Version', value: d.sdkVersion },
      { label: 'Serial Number', value: d.serialNumber },
      { label: 'Battery Level', value: d.batteryLevel !== null ? `${d.batteryLevel}%` : '—' },
      { label: 'Registered', value: new Date(d.registeredAt).toLocaleString() },
      { label: 'Last Seen', value: new Date(d.lastSeen).toLocaleString() },
    ];
  }

  statusClass(status: string): string {
    const map: Record<string, string> = {
      SENT: 'sent', SUCCESS: 'success',
      FAILURE: 'failure', DEVICE_OFFLINE: 'device-offline'
    };
    return map[status] ?? '';
  }

  hasPayload(payload: Record<string, unknown>): boolean {
    return Object.keys(payload ?? {}).length > 0;
  }
}
