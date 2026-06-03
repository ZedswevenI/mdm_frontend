import { Component, inject, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from './core/services/auth.service';
import { ToastComponent } from './shared/toast/toast.component';
import { ConfirmDialogComponent } from './shared/components/confirm-dialog/confirm-dialog.component';

interface NavItem {
  path: string;
  icon: string;
  label: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    CommonModule,
    ToastComponent,
    ConfirmDialogComponent
  ],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss',
})
export class AppShellComponent {
  auth = inject(AuthService);
  private router = inject(Router);

  sidebarOpen = signal(false);
  isDark = signal(localStorage.getItem('mdm_theme') === 'dark');

  navGroups: NavGroup[] = [
    {
      label: 'Monitoring',
      items: [
        { path: '/dashboard', icon: 'bi-grid-1x2-fill', label: 'Dashboard' },
        { path: '/devices', icon: 'bi-phone-fill', label: 'Devices' }
      ]
    },
    {
      label: 'Education',
      items: [
        { path: '/students', icon: 'bi-mortarboard-fill', label: 'Students' },
        { path: '/batches', icon: 'bi-people-fill', label: 'Batches' }
      ]
    },
    {
      label: 'Management',
      items: [
        { path: '/policy', icon: 'bi-shield-check', label: 'Policies' },
        { path: '/apps', icon: 'bi-grid-3x3-gap-fill', label: 'Allowed Apps' },
        { path: '/wallpapers', icon: 'bi-images', label: 'Wallpapers' },
        { path: '/enroll', icon: 'bi-qr-code-scan', label: 'Enroll' },
        { path: '/users', icon: 'bi-person-badge-fill', label: 'Users' },
      ]
    }
  ];

  constructor() {
    this.applyTheme();
  }

  getUserInitials(): string {
    const name = this.auth.currentUser()?.full_name || '';
    if (!name) return 'A';
    return name
      .split(' ')
      .filter(part => part.length > 0)
      .map(part => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  toggleTheme(): void {
    this.isDark.set(!this.isDark());
    localStorage.setItem('mdm_theme', this.isDark() ? 'dark' : 'light');
    this.applyTheme();
  }

  private applyTheme(): void {
    document.documentElement.classList.toggle('dark-theme', this.isDark());
  }

  logout(): void {
    this.auth.logout();
  }
}
