import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent),
  },
  {
    path: 'devices',
    loadComponent: () => import('./pages/devices/device-list/device-list.component').then(m => m.DeviceListComponent),
  },
  {
    path: 'devices/:deviceId',
    loadComponent: () => import('./pages/devices/device-detail/device-detail.component').then(m => m.DeviceDetailComponent),
  },
  {
    path: 'enroll',
    loadComponent: () => import('./pages/enroll/enroll.component').then(m => m.EnrollComponent),
  },
  {
    path: 'settings',
    loadComponent: () => import('./pages/settings/settings.component').then(m => m.SettingsComponent),
  },
  { path: '**', redirectTo: 'dashboard' },
];
