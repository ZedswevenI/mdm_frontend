import { Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly KEY_URL = 'mdm_base_url';

  readonly baseUrl = signal<string>(
    localStorage.getItem(this.KEY_URL) ?? environment.apiBaseUrl
  );

  saveUrl(baseUrl: string): void {
    const url = baseUrl.replace(/\/$/, '');
    this.baseUrl.set(url);
    localStorage.setItem(this.KEY_URL, url);
  }

  resetToDefault(): void {
    localStorage.removeItem(this.KEY_URL);
    this.baseUrl.set(environment.apiBaseUrl);
  }
}
