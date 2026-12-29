import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { SettingsService } from '../../core/services/settings.service';
import { StaffService } from '../../core/services/staff.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';

interface QrData {
  certChecksum: string;
  payload: Record<string, unknown>;
}

@Component({
  selector: 'app-enroll',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './enroll.component.html',
  styleUrl: './enroll.component.scss'
})
export class EnrollComponent implements OnInit {
  private settings = inject(SettingsService);
  private http = inject(HttpClient);
  private staff = inject(StaffService);
  private toast = inject(ToastService);
  private confirmSvc = inject(ConfirmService);

  codeLabel = '';
  codeUses  = 1;
  codeHours = 24;
  code      = signal<{ token: string; expiresAt: string } | null>(null);
  codeBusy  = signal(false);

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

  createCode(): void {
    const maxUses = Math.round(Number(this.codeUses)), hours = Math.round(Number(this.codeHours));
    if (!(maxUses >= 1 && maxUses <= 500 && hours >= 1 && hours <= 168)) { this.toast.warning('Tablets: 1 to 500. Hours: 1 to 168.'); return; }
    this.codeBusy.set(true);
    this.staff.createSetupCode({ label: this.codeLabel.trim(), maxUses, hours }).subscribe({
      next: res => { this.code.set(res.data ?? null); this.codeBusy.set(false); },
      error: (e: HttpErrorResponse) => { this.toast.error(e.error?.message || 'Could not create a code'); this.codeBusy.set(false); }
    });
  }

  async withdrawCodes(): Promise<void> {
    const sure = await this.confirmSvc.confirm({
      title: 'Withdraw all codes',
      message: 'Every open setup code stops working, including the QR code on this page. Tablets that are already set up are not affected.',
      confirmLabel: 'Withdraw', type: 'warning'
    }).toPromise();
    if (!sure) return;
    this.staff.withdrawSetupCodes().subscribe({
      next: res => { this.code.set(null); this.toast.success(`${res.data?.revoked ?? 0} code(s) withdrawn`); this.loadQr(); },
      error: (e: HttpErrorResponse) => this.toast.error(e.error?.message || 'Failed')
    });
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