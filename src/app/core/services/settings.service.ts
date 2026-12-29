import { Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly KEY_URL = 'mdm_base_url';

  readonly baseUrl = signal<string>(
    // The address can only be changed in development builds
    (environment.production ? null : localStorage.getItem(this.KEY_URL)) ?? environment.apiBaseUrl
  );

  saveUrl(baseUrl: string): void {
    if (environment.production) return;
    const url = baseUrl.replace(/\/$/, '');
    this.baseUrl.set(url);
    localStorage.setItem(this.KEY_URL, url);
  }

  resetToDefault(): void {
    localStorage.removeItem(this.KEY_URL);
    this.baseUrl.set(environment.apiBaseUrl);
  }
}
