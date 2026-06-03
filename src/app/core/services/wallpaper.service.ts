import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { ApiService } from './api.service';
import { SettingsService } from './settings.service';
import { ApiResponse } from '../models';

export interface WallpaperItem {
  filename: string;
  wallpaperUrl: string;
  size: number;
  uploadedAt: string;
}

export interface WallpaperListData {
  total: number;
  wallpapers: WallpaperItem[];
}

@Injectable({ providedIn: 'root' })
export class WallpaperService {
  private api = inject(ApiService);
  private http = inject(HttpClient);
  private settings = inject(SettingsService);

  private _wallpapers = signal<WallpaperItem[]>([]);
  readonly wallpapers = this._wallpapers.asReadonly();

  list(): Observable<ApiResponse<WallpaperListData>> {
    return this.api.post<ApiResponse<WallpaperListData>>('/api/web/wallpaper/list', {}).pipe(
      tap(res => {
        if (res.success && res.data) this._wallpapers.set(res.data.wallpapers);
      })
    );
  }

  upload(file: File): Observable<ApiResponse<WallpaperItem>> {
    const form = new FormData();
    form.append('wallpaper', file);
    return this.http.post<ApiResponse<WallpaperItem>>(`${this.settings.baseUrl()}/api/web/wallpaper/upload`, form).pipe(
      tap(res => {
        if (res.success && res.data) {
          this._wallpapers.update(list => [res.data!, ...list]);
        }
      })
    );
  }

  delete(filename: string): Observable<ApiResponse<unknown>> {
    return this.api.post<ApiResponse<unknown>>('/api/web/wallpaper/delete', { filename }).pipe(
      tap(res => {
        if (res.success) {
          this._wallpapers.update(list => list.filter(w => w.filename !== filename));
        }
      })
    );
  }
}
