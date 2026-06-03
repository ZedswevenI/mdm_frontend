import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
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

  baseUrl = '';
  defaultUrl = environment.apiBaseUrl;
  testing = signal(false);
  testResult = signal<{ ok: boolean; message: string } | null>(null);

  ngOnInit(): void { this.baseUrl = this.settings.baseUrl(); }

  save(): void {
    this.settings.saveUrl(this.baseUrl.trim());
    this.snackBar.open('Settings saved', 'OK', { duration: 2000 });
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
