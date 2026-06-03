import { Component, inject, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from './core/services/auth.service';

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
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule, MatIconModule, MatTooltipModule, MatMenuModule, MatButtonModule],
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
        { path: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
        { path: '/devices', icon: 'phone_android', label: 'Devices' }
      ]
    },
    {
      label: 'Education',
      items: [
        { path: '/students', icon: 'school', label: 'Students' },
        { path: '/batches', icon: 'groups', label: 'Batches' }
      ]
    },
    {
      label: 'Management',
      items: [
        { path: '/policy', icon: 'policy', label: 'Policies' },
        { path: '/users', icon: 'manage_accounts', label: 'Users' },
        { path: '/enroll', icon: 'qr_code_2', label: 'Enroll' }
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
