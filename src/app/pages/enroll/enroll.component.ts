import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { SettingsService } from '../../core/services/settings.service';

interface QrData {
  certChecksum: string;
  payload: Record<string, unknown>;
}

@Component({
  selector: 'app-enroll',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './enroll.component.html',
  styleUrl: './enroll.component.scss'
})
export class EnrollComponent implements OnInit {
  private settings = inject(SettingsService);
  private http = inject(HttpClient);

  qrUrl     = signal<string | null>(null);
  qrData    = signal<QrData | null>(null);
  qrLoading = signal(false);
  qrError   = signal<string | null>(null);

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
    // Sent with the login token: the code can contain the enrolment Wi-Fi password
    this.http.get(`${this.base}/api/mob/enroll/qr`, { responseType: 'blob' }).subscribe({
      next: blob => {
        if (this.qrUrl()) URL.revokeObjectURL(this.qrUrl()!);
        this.qrUrl.set(URL.createObjectURL(blob));
        this.qrLoading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.qrError.set(
          err.status === 403 ? 'Only administrators can enroll devices.' :
          err.status === 404 ? 'The MDM app file has not been uploaded to the server.' : 'Failed to load QR.'
        );
        this.qrLoading.set(false);
      }
    });
  }

  loadQrData(): void {
    this.http.get<{ success: boolean; data: QrData }>(`${this.base}/api/mob/enroll/qr-data`).subscribe({
      next: res => { if (res.success) this.qrData.set(res.data); },
      error: () => {}
    });
  }

  payloadEntries(): { key: string; value: string }[] {
    const d = this.qrData();
    if (!d) return [];
    return Object.entries(d.payload).map(([key, value]) => ({
      key:   key.replace('android.app.extra.', ''),
      value: String(value)
    }));
  }
}