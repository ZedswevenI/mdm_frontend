import { Component, inject, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from './core/services/auth.service';

interface NavItem { path: string; icon: string; label: string; }

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule, MatIconModule, MatTooltipModule, MatMenuModule, MatButtonModule],
  template: `
    <div class="app-layout">
      <!-- Mobile overlay -->
      @if (sidebarOpen()) {
        <div class="sidebar-overlay" (click)="sidebarOpen.set(false)"></div>
      }

      <!-- Sidebar -->
      <aside class="sidebar" [class.open]="sidebarOpen()">
        <div class="sidebar-brand">
          <div class="brand-icon"><mat-icon>shield</mat-icon></div>
          <div class="brand-text">
            <span class="brand-name">Suguna</span>
            <span class="brand-sub">MDM Console</span>
          </div>
          <button class="close-btn" (click)="sidebarOpen.set(false)">
            <mat-icon>close</mat-icon>
          </button>
        </div>

        <nav class="sidebar-nav">
          @for (item of navItems; track item.path) {
            <a class="nav-item" [routerLink]="item.path" routerLinkActive="active"
               (click)="sidebarOpen.set(false)">
              <mat-icon>{{ item.icon }}</mat-icon>
              <span>{{ item.label }}</span>
            </a>
          }
        </nav>

        <div class="sidebar-footer">
          <button class="nav-item theme-btn" (click)="toggleTheme()">
            <mat-icon>{{ isDark() ? 'light_mode' : 'dark_mode' }}</mat-icon>
            <span>{{ isDark() ? 'Light Mode' : 'Dark Mode' }}</span>
          </button>
          <a class="nav-item" routerLink="/settings" routerLinkActive="active" (click)="sidebarOpen.set(false)">
            <mat-icon>settings</mat-icon><span>Settings</span>
          </a>
          <button class="nav-item logout-btn" (click)="logout()">
            <mat-icon>logout</mat-icon><span>Logout</span>
          </button>
        </div>
      </aside>

      <!-- Main -->
      <div class="shell-main">
        <!-- Top bar (mobile) -->
        <header class="topbar">
          <button class="menu-btn" (click)="sidebarOpen.set(true)">
            <mat-icon>menu</mat-icon>
          </button>
          <span class="topbar-title">Suguna MDM</span>
          <div class="topbar-user">
            <mat-icon>account_circle</mat-icon>
            <span>{{ auth.currentUser()?.full_name }}</span>
          </div>
        </header>

        <main class="main-content">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: [`
    .app-layout { display: flex; height: 100vh; overflow: hidden; position: relative; }

    /* ── Sidebar ─────────────────────────────────────────── */
    .sidebar {
      width: 240px; flex-shrink: 0;
      background: var(--bg-surface);
      border-right: 1px solid var(--border);
      display: flex; flex-direction: column;
      height: 100vh; overflow-y: auto;
      transition: transform 0.25s ease;
      z-index: 100;
    }

    .sidebar-brand {
      display: flex; align-items: center; gap: 10px;
      padding: 18px 14px; border-bottom: 1px solid var(--border);
    }
    .brand-icon {
      width: 34px; height: 34px; border-radius: 8px;
      background: var(--accent-dim); border: 1px solid var(--accent-glow);
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      mat-icon { color: var(--accent); font-size: 18px; }
    }
    .brand-text { flex: 1; display: flex; flex-direction: column; }
    .brand-name { font-size: 14px; font-weight: 700; color: var(--text-primary); }
    .brand-sub  { font-size: 10px; color: var(--text-muted); letter-spacing: 0.08em; text-transform: uppercase; }
    .close-btn  { display: none; background: none; border: none; cursor: pointer; color: var(--text-muted); }

    .sidebar-nav { flex: 1; padding: 8px; display: flex; flex-direction: column; gap: 2px; }
    .sidebar-footer { padding: 8px; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 2px; }

    .nav-item {
      display: flex; align-items: center; gap: 10px;
      padding: 9px 12px; border-radius: 6px;
      color: var(--text-secondary); text-decoration: none;
      font-size: 13px; font-weight: 500;
      transition: all 0.12s; cursor: pointer;
      background: transparent; border: none; width: 100%;
      mat-icon { font-size: 18px; width: 18px; height: 18px; flex-shrink: 0; }
      &:hover { background: var(--bg-hover); color: var(--text-primary); }
      &.active { background: var(--accent-dim); color: var(--accent); border: 1px solid var(--accent-glow); }
    }
    .theme-btn, .logout-btn { text-align: left; }
    .logout-btn:hover { background: var(--danger-dim) !important; color: var(--danger) !important; }

    /* ── Main area ───────────────────────────────────────── */
    .shell-main { flex: 1; display: flex; flex-direction: column; overflow: hidden; }

    .topbar {
      display: none; align-items: center; gap: 12px;
      padding: 0 16px; height: 56px; flex-shrink: 0;
      background: var(--bg-surface); border-bottom: 1px solid var(--border);
    }
    .menu-btn { background: none; border: none; cursor: pointer; color: var(--text-primary); display: flex; align-items: center; }
    .topbar-title { font-size: 15px; font-weight: 600; color: var(--text-primary); flex: 1; }
    .topbar-user { display: flex; align-items: center; gap: 6px; color: var(--text-secondary); font-size: 12px; }

    .main-content { flex: 1; overflow-y: auto; padding: 28px 32px; background: var(--bg-base); }

    /* ── Overlay ─────────────────────────────────────────── */
    .sidebar-overlay { display: none; }

    /* ── Responsive ──────────────────────────────────────── */
    @media (max-width: 768px) {
      .sidebar {
        position: fixed; left: 0; top: 0; height: 100%;
        transform: translateX(-100%);
        &.open { transform: translateX(0); box-shadow: 4px 0 24px rgba(0,0,0,0.15); }
      }
      .close-btn { display: flex; }
      .topbar { display: flex; }
      .main-content { padding: 20px 16px; }
      .sidebar-overlay {
        display: block; position: fixed; inset: 0;
        background: rgba(0,0,0,0.4); z-index: 99;
      }
    }
  `]
})
export class AppShellComponent {
  auth = inject(AuthService);
  private router = inject(Router);

  sidebarOpen = signal(false);
  isDark = signal(localStorage.getItem('mdm_theme') === 'dark');

  navItems: NavItem[] = [
    { path: '/dashboard', icon: 'dashboard',     label: 'Dashboard' },
    { path: '/devices',   icon: 'phone_android', label: 'Devices' },
    { path: '/students',  icon: 'school',         label: 'Students' },
    { path: '/batches',   icon: 'groups',         label: 'Batches' },
    { path: '/policy',    icon: 'policy',         label: 'Policies' },
    { path: '/users',     icon: 'manage_accounts',label: 'Users' },
    { path: '/enroll',    icon: 'qr_code_2',      label: 'Enroll' },
  ];

  constructor() { this.applyTheme(); }

  toggleTheme(): void {
    this.isDark.set(!this.isDark());
    localStorage.setItem('mdm_theme', this.isDark() ? 'dark' : 'light');
    this.applyTheme();
  }

  private applyTheme(): void {
    document.documentElement.classList.toggle('dark-theme', this.isDark());
  }

  logout(): void { this.auth.logout(); }
}
