import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly KEY_URL = 'mdm_base_url';

  readonly baseUrl = signal<string>(
    localStorage.getItem(this.KEY_URL) ?? 'https://mdmapi.z7i.in'
  );

  saveUrl(baseUrl: string): void {
    const url = baseUrl.replace(/\/$/, '');
    this.baseUrl.set(url);
    localStorage.setItem(this.KEY_URL, url);
  }
}
