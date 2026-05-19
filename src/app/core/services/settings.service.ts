import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly KEY_API = 'mdm_admin_key';
  private readonly KEY_URL = 'mdm_base_url';

  readonly apiKey  = signal<string>(localStorage.getItem(this.KEY_API) ?? '');
  readonly baseUrl = signal<string>(localStorage.getItem(this.KEY_URL) ?? 'http://localhost:3000');

  save(apiKey: string, baseUrl: string): void {
    const url = baseUrl.replace(/\/$/, '');
    this.apiKey.set(apiKey);
    this.baseUrl.set(url);
    localStorage.setItem(this.KEY_API, apiKey);
    localStorage.setItem(this.KEY_URL, url);
  }

  isConfigured(): boolean {
    return !!this.apiKey() && !!this.baseUrl();
  }
}
