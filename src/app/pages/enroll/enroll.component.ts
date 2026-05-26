import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SettingsService } from '../../core/services/settings.service';

interface QrData {
  certChecksum: string;
  payload: Record<string, unknown>;
}

@Component({
  selector: 'app-enroll',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule],
  templateUrl: './enroll.component.html',
  styleUrl: './enroll.component.scss'
})
export class EnrollComponent implements OnInit {
  private settings = inject(SettingsService);

  qrUrl = signal<string | null>(null);
  qrData = signal<QrData | null>(null);
  qrLoading = signal(false);
  qrError = signal<string | null>(null);

  private get base() {
    return this.settings.baseUrl();
  }

  ngOnInit(): void {
    this.loadQr();
    this.loadQrData();
  }

  loadQr(): void {
    this.qrLoading.set(true);
    this.qrError.set(null);
    fetch(`${this.base}/api/mob/enroll/qr`, { method: 'GET' })
      .then((r) => {
        if (!r.ok) throw new Error(`Server returned ${r.status}`);
        return r.blob();
      })
      .then((blob) => {
        if (this.qrUrl()) URL.revokeObjectURL(this.qrUrl()!);
        this.qrUrl.set(URL.createObjectURL(blob));
        this.qrLoading.set(false);
      })
      .catch((err) => {
        this.qrError.set(err.message || 'Failed to load QR.');
        this.qrLoading.set(false);
      });
  }

  loadQrData(): void {
    fetch(`${this.base}/api/mob/enroll/qr-data`, { method: 'GET' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.success) this.qrData.set(data.data);
      })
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
