// import { Component, inject, signal } from '@angular/core';
// import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
// import { CommonModule } from '@angular/common';
// import { AuthService } from './core/services/auth.service';
// import { ToastComponent } from './shared/toast/toast.component';
// import { ConfirmDialogComponent } from './shared/components/confirm-dialog/confirm-dialog.component';

// interface NavItem {
//   path: string;
//   icon: string;
//   label: string;
// }

// interface NavGroup {
//   label: string;
//   items: NavItem[];
// }

// @Component({
//   selector: 'app-shell',
//   standalone: true,
//   imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule, ToastComponent, ConfirmDialogComponent],
//   templateUrl: './app-shell.component.html',
//   styleUrl: './app-shell.component.scss'
// })
// export class AppShellComponent {
//   auth = inject(AuthService);
//   private router = inject(Router);

//   sidebarOpen = signal(false);
//   isDark = signal(localStorage.getItem('mdm_theme') === 'dark');

//   navGroups: NavGroup[] = [
//     {
//       label: 'Monitoring',
//       items: [
//         { path: '/dashboard', icon: 'bi-grid-1x2-fill', label: 'Dashboard' },
//         { path: '/analytics', icon: 'bi-activity', label: 'Analytics' },
//         { path: '/devices', icon: 'bi-phone-fill', label: 'Devices' }
//       ]
//     },
//     {
//       label: 'Education',
//       items: [
//         { path: '/students', icon: 'bi-mortarboard-fill', label: 'Students' },
//         { path: '/batches', icon: 'bi-people-fill', label: 'Batches' }
//       ]
//     },
//     {
//       label: 'Management',
//       items: [
//         { path: '/policy', icon: 'bi-shield-check', label: 'Policies' },
//         { path: '/apps', icon: 'bi-grid-3x3-gap-fill', label: 'Allowed Apps' },
//         { path: '/wallpapers', icon: 'bi-images', label: 'Wallpapers' },
//         { path: '/enroll', icon: 'bi-qr-code-scan', label: 'Enroll' },
//         { path: '/users', icon: 'bi-person-badge-fill', label: 'Users' }
//       ]
//     }
//   ];

//   constructor() {
//     this.applyTheme();
//   }

//   getUserInitials(): string {
//     const name = this.auth.currentUser()?.full_name || '';
//     if (!name) return 'A';
//     return name
//       .split(' ')
//       .filter((part) => part.length > 0)
//       .map((part) => part[0])
//       .join('')
//       .slice(0, 2)
//       .toUpperCase();
//   }

//   toggleTheme(): void {
//     this.isDark.set(!this.isDark());
//     localStorage.setItem('mdm_theme', this.isDark() ? 'dark' : 'light');
//     this.applyTheme();
//   }

//   private applyTheme(): void {
//     document.documentElement.classList.toggle('dark-theme', this.isDark());
//   }

//   logout(): void {
//     this.auth.logout();
//   }
// }

import { Component, inject, signal, HostListener } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from './core/services/auth.service';
// import { DeviceService } from './core/services/device.service';
// import { StudentService } from './core/services/student.service';
// import { AnalyticsService } from './core/services/analytics.service';
import { ToastComponent } from './shared/toast/toast.component';
import { ConfirmDialogComponent } from './shared/components/confirm-dialog/confirm-dialog.component';
// import { interval, Subscription } from 'rxjs';
// import { startWith, switchMap } from 'rxjs/operators';
import { DeviceStoreService } from './core/services/device-store.service';
import { AnalyticsService } from './core/services/analytics.service';
import { StudentService } from './core/services/student.service';

interface NavItem {
  path: string;
  icon: string;
  label: string;
  badgeKey?: string;
  adminOnly?: boolean;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule, ToastComponent, ConfirmDialogComponent],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss'
})
export class AppShellComponent {
  auth = inject(AuthService);
  private router = inject(Router);
  private deviceStore = inject(DeviceStoreService);
  private studentSvc = inject(StudentService);
  private analyticsSvc = inject(AnalyticsService);
  sidebarOpen = signal(false);
  collapsed = signal(localStorage.getItem('mdm_sidebar') === 'collapsed');
  isDark = signal(localStorage.getItem('mdm_theme') === 'dark');
  userMenuOpen = signal(false);
  onlineCount = this.deviceStore.onlineCount;
  securityCount = signal(0);
  pendingPolicies = signal(0);
  noDeviceStudents = signal(0);

  navGroups: NavGroup[] = [
    {
      label: 'Monitoring',
      items: [
        { path: '/dashboard', icon: 'bi-grid-1x2-fill', label: 'Dashboard' },
        { path: '/devices', icon: 'bi-phone-fill', label: 'Devices', badgeKey: 'online' },
        { path: '/rollout', icon: 'bi-clipboard-check', label: 'Rollout' },
        { path: '/exams', icon: 'bi-pencil-square', label: 'Exams' },
        { path: '/violations', icon: 'bi-exclamation-octagon', label: 'Violations' },
        { path: '/analytics', icon: 'bi-activity', label: 'Analytics', badgeKey: 'security' }
      ]
    },
    {
      label: 'Education',
      items: [
        { path: '/students', icon: 'bi-mortarboard-fill', label: 'Students', badgeKey: 'noDevice' },
        { path: '/batches', icon: 'bi-people-fill', label: 'Batches' }
      ]
    },
    {
      label: 'Management',
      items: [
        { path: '/policy', icon: 'bi-shield-check', label: 'Policies', badgeKey: 'pending' },
        { path: '/apps', icon: 'bi-grid-3x3-gap-fill', label: 'App Catalog' },
        { path: '/wallpapers', icon: 'bi-images', label: 'Wallpapers' },
        { path: '/users', icon: 'bi-person-badge-fill', label: 'Users', adminOnly: true },
        { path: '/staff-log', icon: 'bi-journal-text', label: 'Staff Log', adminOnly: true },
        { path: '/enroll', icon: 'bi-qr-code-scan', label: 'Enroll', adminOnly: true }
      ]
    }
  ];

  visible(items: NavItem[]): NavItem[] {
    return items.filter((i) => !i.adminOnly || this.auth.isAdmin());
  }

  constructor() {
    this.applyTheme();
     this.loadBadgeStats();
  }

  private loadBadgeStats(): void {
    this.analyticsSvc.getSystemAnalytics().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.securityCount.set(res.data.activity.securityEvents);
          this.pendingPolicies.set(res.data.policies.pendingOnDevices);
        }
      }
    });
    this.studentSvc.listStudents({ limit: 5000 }).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          const noDevice = res.data.students.filter(s => !s.deviceId).length;
          this.noDeviceStudents.set(noDevice);
        }
      }
    });
  }

  getBadge(key?: string): number {
    if (!key) return 0;
    switch (key) {
      case 'online':   return this.onlineCount();
      case 'security': return this.securityCount();
      case 'pending':  return this.pendingPolicies();
      case 'noDevice': return this.noDeviceStudents();
      default:         return 0;
    }
  }

  getBadgeClass(key?: string): string {
    if (!key) return '';
    switch (key) {
      case 'online':
        return 'badge-online';
      case 'security':
        return 'badge-danger';
      case 'pending':
        return 'badge-warning';
      case 'noDevice':
        return 'badge-warning';
      default:
        return 'badge-info';
    }
  }

  // ── Sidebar collapse ──────────────────────────────────────────────────────
  toggleCollapse(): void {
    this.collapsed.set(!this.collapsed());
    localStorage.setItem('mdm_sidebar', this.collapsed() ? 'collapsed' : 'expanded');
    if (this.userMenuOpen()) this.userMenuOpen.set(false);
  }

  // ── Theme ─────────────────────────────────────────────────────────────────
  toggleTheme(): void {
    this.isDark.set(!this.isDark());
    localStorage.setItem('mdm_theme', this.isDark() ? 'dark' : 'light');
    this.applyTheme();
  }

  private applyTheme(): void {
    document.documentElement.classList.toggle('dark-theme', this.isDark());
  }

  // ── User menu ─────────────────────────────────────────────────────────────
  toggleUserMenu(): void {
    this.userMenuOpen.set(!this.userMenuOpen());
  }

  // Close user menu on outside click
  @HostListener('document:click', ['$event'])
  onDocClick(e: Event): void {
    const target = e.target as HTMLElement;
    if (!target.closest('.sidebar-user-card') && !target.closest('.user-dropdown')) {
      this.userMenuOpen.set(false);
    }
  }

  // ── User helpers ──────────────────────────────────────────────────────────
  getUserInitials(): string {
    const name = this.auth.currentUser()?.full_name || '';
    if (!name) return 'A';
    return name
      .split(' ')
      .filter((p) => p.length > 0)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  getRoleBadgeClass(): string {
    const role = this.auth.currentUser()?.role;
    if (role === 'super_admin') return 'role-super';
    if (role === 'admin') return 'role-admin';
    return 'role-operator';
  }

  getRoleLabel(): string {
    const role = this.auth.currentUser()?.role;
    if (role === 'super_admin') return 'Super Admin';
    if (role === 'admin') return 'Admin';
    return 'Operator';
  }

  // ── Logout ────────────────────────────────────────────────────────────────
  logout(): void {
    this.deviceStore?.destroy();
    this.auth.logout();
  }

  ngOnDestroy(): void {
  }
}
