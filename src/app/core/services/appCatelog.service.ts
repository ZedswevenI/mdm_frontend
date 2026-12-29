import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../models';

export interface CatalogApp {
  _id: string;
  appId: string;
  appName: string;
  packageName: string;
  appUrl: string;
  sha256: string | null;
  checkedAt: string | null;
  clearOnUpdate: boolean;
  examApp: boolean;
  createdAt: string;
}

export interface CatalogAppListData {
  total: number;
  apps: CatalogApp[];
}

@Injectable({ providedIn: 'root' })
export class AppCatalogService {
  private api = inject(ApiService);
  private _apps = signal<CatalogApp[]>([]);
  readonly apps = this._apps.asReadonly();

  list(search?: string): Observable<ApiResponse<CatalogAppListData>> {
    return this.api.post<ApiResponse<CatalogAppListData>>('/api/web/apps/list', search ? { search } : {}).pipe(
      tap(res => {
        if (res.success && res.data) this._apps.set(res.data.apps);
      })
    );
  }

  create(body: { appName: string; packageName: string; appUrl?: string }): Observable<ApiResponse<CatalogApp>> {
    return this.api.post<ApiResponse<CatalogApp>>('/api/web/apps/create', body).pipe(
      tap(res => {
        if (res.success && res.data) this._apps.update(list => [...list, res.data!]);
      })
    );
  }

  update(appId: string, body: { appName?: string; packageName?: string; appUrl?: string }): Observable<ApiResponse<CatalogApp>> {
    return this.api.post<ApiResponse<CatalogApp>>('/api/web/apps/update', { appId, ...body }).pipe(
      tap(res => {
        if (res.success && res.data) {
          this._apps.update(list => list.map(a => (a.appId === appId ? res.data! : a)));
        }
      })
    );
  }

  /** The server downloads the file once and records it. Tablets install nothing that was not checked. */
  check(appId: string, acceptNewSigner = false): Observable<ApiResponse<{ sha256: string }>> {
    return this.api.post<ApiResponse<{ sha256: string }>>('/api/web/v2/apps/check', { appId, ...(acceptNewSigner && { acceptNewSigner }) }).pipe(
      tap(res => {
        if (res.success && res.data) this.patch(appId, { sha256: res.data.sha256, checkedAt: new Date().toISOString() });
      })
    );
  }

  setOptions(appId: string, options: { clearOnUpdate?: boolean; examApp?: boolean }): Observable<ApiResponse<unknown>> {
    return this.api.post<ApiResponse<unknown>>('/api/web/v2/apps/options', { appId, ...options }).pipe(
      tap(res => { if (res.success) this.patch(appId, options); })
    );
  }

  /** Deletes the app's data once on the tablets of these classes, or on all tablets. */
  refresh(packageName: string, batches: string[] | 'all'): Observable<ApiResponse<unknown>> {
    return this.api.post('/api/web/v2/apps/refresh', batches === 'all' ? { packageName, allTablets: true } : { packageName, batches });
  }

  private patch(appId: string, changes: Partial<CatalogApp>): void {
    this._apps.update(list => list.map(a => (a.appId === appId ? { ...a, ...changes } : a)));
  }

  delete(appId: string): Observable<ApiResponse<unknown>> {
    return this.api.post<ApiResponse<unknown>>('/api/web/apps/delete', { appId }).pipe(
      tap(res => {
        if (res.success) this._apps.update(list => list.filter(a => a.appId !== appId));
      })
    );
  }
}
