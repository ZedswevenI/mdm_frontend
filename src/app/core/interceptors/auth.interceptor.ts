import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { SettingsService } from '../services/settings.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth  = inject(AuthService);
  const router = inject(Router);
  // Only our own server may see the token
  const isApi = req.url.startsWith(`${inject(SettingsService).baseUrl()}/`);
  const token = isApi ? auth.token() : null;
  const authedReq = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authedReq).pipe(
    catchError((err) => {
      // Stale/expired session — clear it and send the user back to login
      // instead of leaving pages stuck on an empty state.
      if (err?.status === 401 && isApi && auth.isLoggedIn()) {
        auth.logout();
      }
      // An administrator has to set up login codes before anything else works
      if (err?.status === 403 && isApi && err.error?.code === 'MFA_SETUP_REQUIRED') router.navigate(['/settings']);
      return throwError(() => err);
    })
  );
};
