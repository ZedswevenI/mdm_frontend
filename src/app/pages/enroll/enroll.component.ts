import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { HttpClient } from '@angular/common/http';
import { SettingsService } from '../../core/services/settings.service';

interface QrData {
  certChecksum: string;
  payload: Record<string, unknown>;
}

@Component({
  selector: 'app-enroll',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule, MatSnackBarModule],
  template: `
    <div class="page-header">
      <div>
        <h1>Enroll Device</h1>
        <p>Scan the QR code on a factory-reset Android device to begin provisioning</p>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:auto 1fr;gap:32px;align-items:start;max-width:900px">

      <!-- QR Code -->
      <div class="card" style="padding:24px;display:flex;flex-direction:column;align-items:center;gap:16px;min-width:280px">
        <div class="section-title" style="align-self:flex-start">Provisioning QR Code</div>

        @if (qrLoading()) {
          <div style="width:240px;height:240px;display:flex;align-items:center;justify-content:center">
            <mat-spinner diameter="40"></mat-spinner>
          </div>
        } @else if (qrError()) {
          <div style="width:240px;height:240px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:var(--danger)">
            <mat-icon style="font-size:40px;width:40px;height:40px">error_outline</mat-icon>
            <p style="text-align:center;font-size:12px;color:var(--text-muted)">{{ qrError() }}</p>
          </div>
        } @else if (qrUrl()) {
          <div style="background:#fff;padding:12px;border-radius:8px">
            <img [src]="qrUrl()" alt="Enrollment QR Code" style="width:240px;height:240px;display:block">
          </div>
        }

        <div style="display:flex;gap:8px">
          <button mat-stroked-button (click)="loadQr()" style="color:var(--text-secondary);border-color:var(--border)">
            <mat-icon>refresh</mat-icon> Reload
          </button>
          @if (qrUrl()) {
            <a mat-flat-button color="primary" [href]="qrUrl()" download="enroll-qr.png">
              <mat-icon>download</mat-icon> Download
            </a>
          }
        </div>
      </div>

      <!-- Instructions + Payload -->
      <div style="display:flex;flex-direction:column;gap:20px">

        <div class="card">
          <div class="section-title" style="margin-bottom:12px">How to Enroll</div>
          <ol style="display:flex;flex-direction:column;gap:10px;padding-left:20px;color:var(--text-secondary);font-size:13px;line-height:1.6">
            <li>Factory reset the Android device.</li>
            <li>On the <strong style="color:var(--text-primary)">Welcome</strong> screen, tap the screen <strong style="color:var(--text-primary)">6 times</strong> rapidly to open the QR scanner.</li>
            <li>Connect to WiFi when prompted.</li>
            <li>Scan the QR code shown here using the device camera.</li>
            <li>The device will download and install the Suguna MDM agent automatically.</li>
            <li>Once provisioned, the device will appear in the <strong style="color:var(--text-primary)">Devices</strong> list.</li>
          </ol>
        </div>

        @if (qrData()) {
          <div class="card">
            <div class="section-title" style="margin-bottom:12px">Payload Preview</div>
            <div class="payload-row">
              <span class="payload-key">Cert Checksum</span>
              <span class="payload-val mono">{{ qrData()!.certChecksum }}</span>
            </div>
            @for (entry of payloadEntries(); track entry.key) {
              <div class="payload-row">
                <span class="payload-key">{{ entry.key }}</span>
                <span class="payload-val mono">{{ entry.value }}</span>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .payload-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      padding: 9px 0;
      border-bottom: 1px solid var(--border);
      font-size: 12px;

      &:last-child { border-bottom: none; }
    }

    .payload-key {
      color: var(--text-muted);
      word-break: break-all;
    }

    .payload-val {
      color: var(--text-primary);
      word-break: break-all;
    }
  `]
})
export class EnrollComponent implements OnInit {
  private http = inject(HttpClient);
  private settings = inject(SettingsService);
  private snackBar = inject(MatSnackBar);

  qrUrl = signal<string | null>(null);
  qrData = signal<QrData | null>(null);
  qrLoading = signal(false);
  qrError = signal<string | null>(null);

  private get base() { return this.settings.baseUrl(); }

  ngOnInit(): void { this.loadQr(); this.loadQrData(); }

  loadQr(): void {
    this.qrLoading.set(true);
    this.qrError.set(null);

    // The QR endpoint doesn't need the admin key (it's /enroll/qr not /api/*)
    fetch(`${this.base}/enroll/qr`)
      .then(r => {
        if (!r.ok) throw new Error(`Server returned ${r.status}`);
        return r.blob();
      })
      .then(blob => {
        if (this.qrUrl()) URL.revokeObjectURL(this.qrUrl()!);
        this.qrUrl.set(URL.createObjectURL(blob));
        this.qrLoading.set(false);
      })
      .catch(err => {
        this.qrError.set(err.message || 'Failed to load QR. Check APK is present on server.');
        this.qrLoading.set(false);
      });
  }

  loadQrData(): void {
    fetch(`${this.base}/enroll/qr/data`)
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data) this.qrData.set(data); })
      .catch(() => {});
  }

  payloadEntries(): { key: string; value: string }[] {
    const d = this.qrData();
    if (!d) return [];
    return Object.entries(d.payload).map(([key, value]) => ({
      key: key.replace('android.app.extra.', ''),
      value: String(value)
    }));
  }
}
