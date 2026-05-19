import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { HttpClient } from '@angular/common/http';
import { SettingsService } from '../../core/services/settings.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatIconModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatSnackBarModule
  ],
  template: `
    <div class="page-header">
      <div>
        <h1>Settings</h1>
        <p>Configure the MDM backend connection</p>
      </div>
    </div>

    <div style="max-width:560px;display:flex;flex-direction:column;gap:20px">

      <div class="card">
        <div class="section-title" style="margin-bottom:16px">Backend Connection</div>

        <div style="display:flex;flex-direction:column;gap:16px">
          <mat-form-field appearance="fill">
            <mat-label>Backend Base URL</mat-label>
            <mat-icon matPrefix style="margin-right:8px">dns</mat-icon>
            <input matInput [(ngModel)]="baseUrl" placeholder="http://192.168.1.100:3000">
            <mat-hint>No trailing slash. E.g. http://localhost:3000</mat-hint>
          </mat-form-field>

          <mat-form-field appearance="fill">
            <mat-label>Admin API Key (X-Admin-Key)</mat-label>
            <mat-icon matPrefix style="margin-right:8px">key</mat-icon>
            <input matInput [(ngModel)]="apiKey" [type]="showKey() ? 'text' : 'password'" placeholder="your-secret-key">
            <button mat-icon-button matSuffix (click)="showKey.set(!showKey())">
              <mat-icon>{{ showKey() ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
          </mat-form-field>

          <div style="display:flex;gap:10px;align-items:center">
            <button mat-flat-button color="primary" (click)="save()" [disabled]="!apiKey || !baseUrl">
              <mat-icon>save</mat-icon> Save Settings
            </button>
            <button mat-stroked-button (click)="testConnection()" [disabled]="!baseUrl || testing()"
              style="color:var(--text-secondary);border-color:var(--border)">
              <mat-icon>{{ testing() ? 'hourglass_empty' : 'network_check' }}</mat-icon>
              {{ testing() ? 'Testing…' : 'Test Connection' }}
            </button>
          </div>

          @if (testResult()) {
            <div [class]="testResult()!.ok ? 'test-ok' : 'test-fail'">
              <mat-icon>{{ testResult()!.ok ? 'check_circle' : 'error' }}</mat-icon>
              {{ testResult()!.message }}
            </div>
          }
        </div>
      </div>

      <div class="card">
        <div class="section-title" style="margin-bottom:12px">Current Config</div>
        <div class="payload-row">
          <span style="color:var(--text-muted);font-size:12px">Base URL</span>
          <span class="mono" style="font-size:12px;color:var(--text-primary)">{{ settings.baseUrl() || '(not set)' }}</span>
        </div>
        <div class="payload-row">
          <span style="color:var(--text-muted);font-size:12px">Admin Key</span>
          <span class="mono" style="font-size:12px;color:var(--text-primary)">
            {{ settings.apiKey() ? '●●●●●●●●' + settings.apiKey().slice(-4) : '(not set)' }}
          </span>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .payload-row {
      display: grid;
      grid-template-columns: 140px 1fr;
      gap: 8px;
      padding: 10px 0;
      border-bottom: 1px solid var(--border);

      &:last-child { border-bottom: none; }
    }

    .test-ok, .test-fail {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 14px;
      border-radius: var(--radius-md);
      font-size: 13px;
    }

    .test-ok {
      background: var(--success-dim);
      color: var(--success);
      border: 1px solid rgba(0,230,118,0.2);
    }

    .test-fail {
      background: var(--danger-dim);
      color: var(--danger);
      border: 1px solid rgba(255,82,82,0.2);
    }
  `]
})
export class SettingsComponent implements OnInit {
  settings = inject(SettingsService);
  private http = inject(HttpClient);
  private snackBar = inject(MatSnackBar);

  baseUrl = '';
  apiKey  = '';
  showKey  = signal(false);
  testing  = signal(false);
  testResult = signal<{ ok: boolean; message: string } | null>(null);

  ngOnInit(): void {
    this.baseUrl = this.settings.baseUrl();
    this.apiKey  = this.settings.apiKey();
  }

  save(): void {
    this.settings.save(this.apiKey.trim(), this.baseUrl.trim());
    this.snackBar.open('Settings saved', 'OK', { duration: 2000 });
  }

  testConnection(): void {
    this.testing.set(true);
    this.testResult.set(null);
    const url = this.baseUrl.replace(/\/$/, '');

    fetch(`${url}/health`)
      .then(r => r.json())
      .then(data => {
        this.testResult.set({ ok: true, message: `Connected! Server time: ${data.time}` });
        this.testing.set(false);
      })
      .catch(() => {
        this.testResult.set({ ok: false, message: 'Connection failed. Check URL and that the server is running.' });
        this.testing.set(false);
      });
  }
}
