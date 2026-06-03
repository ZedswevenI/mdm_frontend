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

  delete(appId: string): Observable<ApiResponse<unknown>> {
    return this.api.post<ApiResponse<unknown>>('/api/web/apps/delete', { appId }).pipe(
      tap(res => {
        if (res.success) this._apps.update(list => list.filter(a => a.appId !== appId));
      })
    );
  }
}
