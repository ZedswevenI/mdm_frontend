import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { SettingsService } from '../services/settings.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const settings = inject(SettingsService);
  const key = settings.apiKey();

  if (!key) return next(req);

  const cloned = req.clone({
    setHeaders: { 'X-Admin-Key': key },
  });
  return next(cloned);
};
