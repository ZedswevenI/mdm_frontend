import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Observable } from 'rxjs';
import { ApiResponse } from '../../core/models';
import { SettingsService } from '../../core/services/settings.service';
import { AuthService } from '../../core/services/auth.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatSnackBarModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent implements OnInit {
  settings = inject(SettingsService);
  auth = inject(AuthService);
  private snackBar = inject(MatSnackBar);

  readonly canEditUrl = !environment.production;
  currentPassword = '';
  newPassword = '';
  repeatPassword = '';
  savingPassword = signal(false);
  passwordError = signal('');

  /** Null until the server has answered. */
  codesOn = signal<boolean | null>(null);
  setup = signal<{ secret: string; qr: string } | null>(null);
  spareCodes = signal<string[]>([]);
  codesPassword = '';
  phoneCode = '';
  codesBusy = signal(false);
  codesError = signal('');

  baseUrl = '';
  defaultUrl = environment.apiBaseUrl;
  testing = signal(false);
  testResult = signal<{ ok: boolean; message: string } | null>(null);

  ngOnInit(): void {
    this.baseUrl = this.settings.baseUrl();
    this.auth.profile().subscribe({ next: (r) => this.codesOn.set(!!r.data?.mfaEnabledAt), error: () => this.codesOn.set(false) });
  }

  setupCodes(): void { this.codes(this.auth.setupCodes(this.codesPassword), (d) => this.setup.set(d)); }

  enableCodes(): void { this.codes(this.auth.enableCodes(this.phoneCode), (d) => { this.setup.set(null); this.codesOn.set(true); this.spareCodes.set(d.recoveryCodes); }); }

  disableCodes(): void { this.codes(this.auth.disableCodes(this.codesPassword, this.phoneCode), () => this.codesOn.set(false)); }

  codesNoted(): void { this.spareCodes.set([]); }

  private codes<T>(request: Observable<ApiResponse<T>>, done: (data: T) => void): void {
    this.codesBusy.set(true);
    this.codesError.set('');
    request.subscribe({
      next: (r) => { this.codesBusy.set(false); this.codesPassword = this.phoneCode = ''; done(r.data as T); },
      error: (e) => { this.codesBusy.set(false); this.codesPassword = this.phoneCode = ''; this.codesError.set(e.error?.message || 'That did not work. Try again.'); },
    });
  }

  save(): void {
    this.settings.saveUrl(this.baseUrl.trim());
    this.snackBar.open('Settings saved', 'OK', { duration: 2000 });
  }

  changePassword(): void {
    if (this.newPassword.length < 12) { this.passwordError.set('Use at least 12 characters'); return; }
    if (this.newPassword !== this.repeatPassword) { this.passwordError.set('The new passwords do not match'); return; }
    this.passwordError.set('');
    this.savingPassword.set(true);
    this.auth.changePassword(this.currentPassword, this.newPassword).subscribe({
      next: () => {
        this.savingPassword.set(false);
        this.currentPassword = this.newPassword = this.repeatPassword = '';
        this.snackBar.open('Password changed. Your other sessions were signed out.', 'OK', { duration: 4000 });
      },
      error: (e) => {
        this.savingPassword.set(false);
        this.passwordError.set(e.error?.message || 'Could not change the password');
      },
    });
  }

  resetToDefault(): void {
    this.settings.resetToDefault();
    this.baseUrl = this.defaultUrl;
    this.snackBar.open('Reset to environment default', 'OK', { duration: 2000 });
    this.testResult.set(null);
  }

  testConnection(): void {
    this.testing.set(true);
    this.testResult.set(null);
    const url = this.baseUrl.replace(/\/$/, '');
    fetch(`${url}/health`)
      .then(r => r.json())
      .then(data => { this.testResult.set({ ok: true, message: `Connected! Server time: ${data.time}` }); this.testing.set(false); })
      .catch(() => { this.testResult.set({ ok: false, message: 'Connection failed. Check the URL and server status.' }); this.testing.set(false); });
  }
}
