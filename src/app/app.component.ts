import { Component, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CommonModule } from '@angular/common';

interface NavItem {
  path: string;
  icon: string;
  label: string;
  exact?: boolean;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule, MatTooltipModule, CommonModule],
  template: `
    <div class="app-layout">
      <!-- Sidebar -->
      <aside class="sidebar">
        <div class="sidebar-brand">
          <div class="brand-icon">
            <mat-icon>shield</mat-icon>
          </div>
          <div class="brand-text">
            <span class="brand-name">Suguna</span>
            <span class="brand-sub">MDM Console</span>
          </div>
        </div>

        <nav class="sidebar-nav">
          @for (item of navItems; track item.path) {
            <a
              class="nav-item"
              [routerLink]="item.path"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: !!item.exact }"
              [matTooltip]="item.label"
              matTooltipPosition="right"
            >
              <mat-icon>{{ item.icon }}</mat-icon>
              <span>{{ item.label }}</span>
            </a>
          }
        </nav>

        <div class="sidebar-footer">
          <button class="nav-item theme-toggle" (click)="toggleTheme()" [matTooltip]="isDark() ? 'Switch to Light' : 'Switch to Dark'">
            <mat-icon>{{ isDark() ? 'light_mode' : 'dark_mode' }}</mat-icon>
            <span>{{ isDark() ? 'Light Mode' : 'Dark Mode' }}</span>
          </button>
          <a class="nav-item" routerLink="/settings" routerLinkActive="active">
            <mat-icon>settings</mat-icon>
            <span>Settings</span>
          </a>
        </div>
      </aside>

      <!-- Main -->
      <main class="main-content">
        <router-outlet />
      </main>
    </div>
  `,
  styles: [`
    .sidebar {
      width: var(--sidebar-width);
      background: var(--bg-surface);
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      height: 100vh;
    }

    .sidebar-brand {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 20px 16px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 8px;
    }

    .brand-icon {
      width: 36px;
      height: 36px;
      background: var(--accent-dim);
      border: 1px solid var(--accent-glow);
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;

      mat-icon { color: var(--accent); font-size: 20px; }
    }

    .brand-text {
      display: flex;
      flex-direction: column;
    }

    .brand-name {
      font-size: 15px;
      font-weight: 700;
      letter-spacing: -0.01em;
      color: var(--text-primary);
    }

    .brand-sub {
      font-size: 10px;
      color: var(--text-muted);
      letter-spacing: 0.08em;
      text-transform: uppercase;
      font-family: 'IBM Plex Mono', monospace;
    }

    .sidebar-nav {
      flex: 1;
      padding: 0 8px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .sidebar-footer {
      padding: 8px;
      border-top: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 12px;
      border-radius: 6px;
      color: var(--text-secondary);
      text-decoration: none;
      font-size: 13px;
      font-weight: 500;
      transition: all 0.12s;
      cursor: pointer;
      background: transparent;
      border: none;
      width: 100%;
      box-sizing: border-box;

      mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
        flex-shrink: 0;
      }

      &:hover {
        background: var(--bg-hover);
        color: var(--text-primary);
      }

      &.active {
        background: var(--accent-dim);
        color: var(--accent);
        border: 1px solid var(--accent-glow);
      }
    }

    .theme-toggle {
      border: 1px solid transparent;
      &:active { transform: scale(0.98); }
    }
  `]
})
export class AppComponent {
  isDark = signal(localStorage.getItem('theme') !== 'light');

  navItems: NavItem[] = [
    { path: '/dashboard', icon: 'dashboard',     label: 'Dashboard' },
    { path: '/devices',   icon: 'phone_android', label: 'Devices' },
    { path: '/enroll',    icon: 'qr_code_2',     label: 'Enroll' },
  ];

  constructor() {
    this.applyTheme();
  }

  toggleTheme(): void {
    this.isDark.set(!this.isDark());
    localStorage.setItem('theme', this.isDark() ? 'dark' : 'light');
    this.applyTheme();
  }

  private applyTheme(): void {
    if (this.isDark()) {
      document.documentElement.classList.remove('light-theme');
    } else {
      document.documentElement.classList.add('light-theme');
    }
  }
}
