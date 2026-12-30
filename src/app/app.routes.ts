import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./app-shell.component').then(m => m.AppShellComponent),
    children: [
      { path: 'dashboard', loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent) },
      { path: 'devices', loadComponent: () => import('./pages/devices/device-list/device-list.component').then(m => m.DeviceListComponent) },
      { path: 'devices/:deviceId', loadComponent: () => import('./pages/devices/device-detail/device-detail.component').then(m => m.DeviceDetailComponent) },
      { path: 'students', loadComponent: () => import('./pages/students/student-list/student-list.component').then(m => m.StudentListComponent) },
      { path: 'students/:studentId', loadComponent: () => import('./pages/students/student-detail/student-detail.component').then(m => m.StudentDetailComponent) },
      { path: 'batches', loadComponent: () => import('./pages/batches/batches.component').then(m => m.BatchesComponent) },
      { path: 'policy', loadComponent: () => import('./pages/policy/policy-list/policy-list.component').then(m => m.PolicyListComponent) },
      { path: 'policy/new', canActivate: [adminGuard], loadComponent: () => import('./pages/policy/policy-stepper-form/policy-stepper-form.component').then(m => m.PolicyStepperFormComponent) },
      { path: 'policy/:policyId/view', loadComponent: () => import('./pages/policy/policy-detail/policy-detail.component').then(m => m.PolicyDetailComponent) },
      {
        path: 'policy/:policyId/edit',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/policy/policy-stepper-form/policy-stepper-form.component').then(m => m.PolicyStepperFormComponent)
      },
      { path: 'policy/:policyId', redirectTo: 'policy/:policyId/view' },
      { path: 'rollout', loadComponent: () => import('./pages/rollout/rollout.component').then(m => m.RolloutComponent) },
      { path: 'exams', loadComponent: () => import('./pages/exams/exams.component').then(m => m.ExamsComponent) },
      { path: 'violations', loadComponent: () => import('./pages/violations/violations.component').then(m => m.ViolationsComponent) },
      { path: 'users', canActivate: [adminGuard], loadComponent: () => import('./pages/users/users.component').then(m => m.UsersComponent) },
      { path: 'staff-log', canActivate: [adminGuard], loadComponent: () => import('./pages/staff-log/staff-log.component').then(m => m.StaffLogComponent) },
      { path: 'enroll', canActivate: [adminGuard], loadComponent: () => import('./pages/enroll/enroll.component').then(m => m.EnrollComponent) },
      { path: 'settings', loadComponent: () => import('./pages/settings/settings.component').then(m => m.SettingsComponent) },
      { path: 'apps', loadComponent: () => import('./pages/apps/apps.component').then(m => m.AppsComponent) },
      {
        path: 'wallpapers',
        loadComponent: () => import('./pages/wallpapers/wallpapers.component').then(m => m.WallpapersComponent)
      },
      {
        path: 'analytics',
        loadComponent: () => import('./pages/activity/activity.component').then(m => m.ActivityComponent)
      }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
