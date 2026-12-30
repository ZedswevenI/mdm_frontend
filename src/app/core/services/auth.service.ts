import { Injectable, signal, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse, LoginRequest, LoginResponse, AuthUser } from '../models';
import { DeviceStoreService } from './device-store.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(ApiService);
  private router = inject(Router);
  private deviceStore = inject(DeviceStoreService);
  readonly currentUser = signal<AuthUser | null>(this.loadUser());
  readonly token = signal<string | null>(localStorage.getItem('mdm_token'));

  constructor() {
    const token = localStorage.getItem('mdm_token');
    if (token) {
      // Defer until construction finishes — calling deviceStore.init() here
      // fires an HTTP request through authInterceptor, which injects AuthService
      // and triggers NG0200 (circular dependency) while we're still constructing.
      queueMicrotask(() => this.deviceStore.init(token));
    }
  }

  private loadUser(): AuthUser | null {
    const raw = localStorage.getItem('mdm_user');
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  login(payload: LoginRequest): Observable<ApiResponse<LoginResponse>> {
    return this.api.post<ApiResponse<LoginResponse>>('/api/web/auth/login', payload).pipe(
      tap((res) => {
        if (res.success && res.data?.accessToken) {
          const { accessToken, admin } = res.data;
          localStorage.setItem('mdm_token', accessToken);
          localStorage.setItem('mdm_user', JSON.stringify(admin));
          this.token.set(accessToken);
          this.currentUser.set(admin);
          this.deviceStore.init(accessToken);
        }
      })
    );
  }

  logout(): void {
    this.deviceStore.destroy();
    localStorage.removeItem('mdm_token');
    localStorage.removeItem('mdm_user');
    this.token.set(null);
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  isLoggedIn(): boolean {
    return !!this.token();
  }

  isAdmin(): boolean {
    return this.hasRole('super_admin', 'admin');
  }

  changePassword(currentPassword: string, newPassword: string): Observable<ApiResponse<{ accessToken: string }>> {
    return this.api.post<ApiResponse<{ accessToken: string }>>('/api/web/auth/change-password', { currentPassword, newPassword }).pipe(
      tap((res) => this.continueWith(res))
    );
  }

  // ── Login codes from the phone ──────────────────────────────────────────────
  setupCodes(password: string): Observable<ApiResponse<{ secret: string; qr: string }>> {
    return this.api.post('/api/web/auth/mfa/setup', { password });
  }

  enableCodes(code: string): Observable<ApiResponse<{ recoveryCodes: string[]; accessToken: string }>> {
    return this.api.post<ApiResponse<{ recoveryCodes: string[]; accessToken: string }>>('/api/web/auth/mfa/enable', { code }).pipe(tap((res) => this.continueWith(res)));
  }

  disableCodes(password: string, code: string): Observable<ApiResponse<unknown>> {
    return this.api.post('/api/web/auth/mfa/disable', { password, code });
  }

  profile(): Observable<ApiResponse<{ mfaEnabledAt?: string | null }>> {
    return this.api.post('/api/web/auth/profile');
  }

  /** Older tokens stop working, so continue with the new one. */
  private continueWith(res: ApiResponse<{ accessToken: string }>): void {
    if (!res.success || !res.data) return;
    localStorage.setItem('mdm_token', res.data.accessToken);
    this.token.set(res.data.accessToken);
    this.deviceStore.destroy();
    this.deviceStore.init(res.data.accessToken);
  }

  hasRole(...roles: string[]): boolean {
    const role = this.currentUser()?.role;
    return !!role && roles.includes(role);
  }
}
