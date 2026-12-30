import { Component, OnDestroy, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { SettingsService } from '../../core/services/settings.service';
import { StaffService } from '../../core/services/staff.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';

@Component({
  selector: 'app-enroll',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './enroll.component.html',
  styleUrl: './enroll.component.scss'
})
export class EnrollComponent implements OnDestroy {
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
  qrLoading = signal(false);
  qrError   = signal<string | null>(null);
  qrUntil   = signal<Date | null>(null);

  private get base() {
    return this.settings.baseUrl();
  }

  ngOnDestroy(): void {
    if (this.qrUrl()) URL.revokeObjectURL(this.qrUrl()!);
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
      next: res => { this.code.set(null); this.qrUrl.set(null); this.qrUntil.set(null); this.toast.success(`${res.data?.revoked ?? 0} code(s) withdrawn`); },
      error: (e: HttpErrorResponse) => this.toast.error(e.error?.message || 'Failed')
    });
  }

  /** Only when asked: every new QR code ends the last one, which may be in use on another table. */
  loadQr(): void {
    this.qrLoading.set(true);
    this.qrError.set(null);
    // Sent with the login token: the code can contain the enrolment Wi-Fi password
    this.http.get(`${this.base}/api/mob/enroll/qr`, { responseType: 'blob' }).subscribe({
      next: blob => {
        if (this.qrUrl()) URL.revokeObjectURL(this.qrUrl()!);
        this.qrUrl.set(URL.createObjectURL(blob));
        this.qrUntil.set(new Date(Date.now() + 2 * 3600000));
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

}