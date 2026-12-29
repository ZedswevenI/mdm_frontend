import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink, RouterModule } from '@angular/router';
import { PolicyService } from '../../../core/services/policy.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { AppCatalogService } from '../../../core/services/appCatelog.service';
import { AuthService } from '../../../core/services/auth.service';
import { PolicyGroup, Batch, PolicyCommand } from '../../../core/models';

interface CommandMeta {
  label: string;
  description: string;
  icon: string;
  color: string;
}

@Component({
  selector: 'app-policy-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterModule],
  templateUrl: './policy-detail.component.html',
  styleUrl: './policy-detail.component.scss'
})
export class PolicyDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private policyService = inject(PolicyService);
  private toast = inject(ToastService);
  private confirmSvc = inject(ConfirmService);
  private catalogSvc = inject(AppCatalogService);
  isAdmin = inject(AuthService).isAdmin();

  policy = signal<PolicyGroup | null>(null);
  batches = signal<Batch[]>([]);
  loading = signal(true);
  applying = signal(false);
  duplicating = signal(false);

  get policyId(): string {
    return this.route.snapshot.paramMap.get('policyId') ?? '';
  }

  ngOnInit(): void {
    this.loadDetails();
    if (!this.catalogSvc.apps().length) this.catalogSvc.list().subscribe();
  }

  loadDetails(): void {
    this.loading.set(true);
    this.policyService.viewPolicy(this.policyId).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.policy.set(res.data.policy);
          this.batches.set(res.data.batches);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  applyPolicy(): void {
    this.applying.set(true);
    this.policyService.applyPolicy(this.policyId).subscribe({
      next: (res) => {
        const d = res.data;
        this.toast.success(`Applied — ${d?.sent ?? 0} sent, ${d?.offline ?? 0} offline, ${d?.noDevice ?? 0} no device`);
        this.applying.set(false);
        this.loadDetails();
      },
      error: (e) => {
        this.toast.error(e.error?.message || 'Apply failed');
        this.applying.set(false);
      }
    });
  }

  duplicate(): void {
    this.duplicating.set(true);
    this.policyService.duplicatePolicy(this.policyId).subscribe({
      next: (res) => {
        if (res.success) {
          this.toast.success('Policy duplicated successfully');
          this.router.navigate(['/policy']);
        } else {
          this.toast.error(res.message || 'Duplicate failed');
        }
        this.duplicating.set(false);
      },
      error: (e) => {
        this.toast.error(e.error?.message || 'Duplicate failed');
        this.duplicating.set(false);
      }
    });
  }

  async deactivate(): Promise<void> {
    const confirmed = await this.confirmSvc
      .confirm({
        title: 'Deactivate Policy',
        message: `Deactivate "${this.policy()?.name}"? Devices will keep their current state but the policy won't be applicable.`,
        confirmLabel: 'Deactivate',
        type: 'warning'
      })
      .toPromise();

    if (!confirmed) return;

    this.policyService.updatePolicy({ policyId: this.policyId, isActive: false }).subscribe({
      next: (res) => {
        if (res.success) {
          this.toast.success('Policy deactivated');
          this.router.navigate(['/policy']);
        } else this.toast.error('Failed to deactivate');
      },
      error: () => this.toast.error('Failed to deactivate')
    });
  }

  // ── Command helpers ────────────────────────────────────────────────────────
  cmdMeta(type: string): CommandMeta {
    const map: Record<string, CommandMeta> = {
      ENABLE_WIFI: { label: 'Wi-Fi Enabled', description: 'Device can connect to wireless networks.', icon: 'bi-wifi', color: 'success' },
      DISABLE_WIFI: { label: 'Wi-Fi Disabled', description: 'Wi-Fi is locked and disabled.', icon: 'bi-wifi-off', color: 'danger' },
      ENABLE_MOBILE_DATA: { label: 'Mobile Data Enabled', description: 'Device can use cellular data.', icon: 'bi-reception-4', color: 'success' },
      DISABLE_MOBILE_DATA: { label: 'Mobile Data Disabled', description: 'Mobile data connection is blocked.', icon: 'bi-reception-0', color: 'danger' },
      ENABLE_STATUS_BAR: { label: 'Status Bar Enabled', description: 'Notification drawer and status panel accessible.', icon: 'bi-layout-text-window-reverse', color: 'success' },
      DISABLE_STATUS_BAR: { label: 'Status Bar Disabled', description: 'Top status bar is hidden and blocked.', icon: 'bi-layout-text-window-reverse', color: 'danger' },
      ALLOW_USB_DEBUGGING: { label: 'USB Debugging Allowed', description: 'Developer USB connection permitted.', icon: 'bi-usb-symbol', color: 'warning' },
      BLOCK_USB_DEBUGGING: { label: 'USB Debugging Blocked', description: 'USB debugging is permanently disabled.', icon: 'bi-usb-symbol', color: 'success' },
      ALLOW_FACTORY_RESET: { label: 'Factory Reset Allowed', description: 'Users can erase and reset device.', icon: 'bi-arrow-counterclockwise', color: 'warning' },
      BLOCK_FACTORY_RESET: { label: 'Factory Reset Blocked', description: 'Factory reset is prevented.', icon: 'bi-arrow-counterclockwise', color: 'success' },
      ALLOW_SAFE_BOOT: { label: 'Safe Mode Allowed', description: 'Device can be rebooted into Safe Mode, which disables this app.', icon: 'bi-shield-exclamation', color: 'warning' },
      BLOCK_SAFE_BOOT: { label: 'Safe Mode Blocked', description: 'Safe Mode option is removed from the power menu.', icon: 'bi-shield-check', color: 'success' },
      ALLOW_APP_STORES: { label: 'App Stores Visible', description: 'Play Store and Galaxy Store are visible and usable.', icon: 'bi-shop', color: 'warning' },
      BLOCK_APP_STORES: { label: 'App Stores Hidden', description: 'Play Store and Galaxy Store are hidden — no sideloading outside the catalog.', icon: 'bi-shop-window', color: 'success' },
      ENABLE_MDM_LAUNCHER: { label: 'Kiosk Launcher Enabled', description: 'Device locked into MDM kiosk home screen.', icon: 'bi-tv', color: 'info' },
      DISABLE_MDM_LAUNCHER: { label: 'Kiosk Launcher Disabled', description: 'Default system launcher is used.', icon: 'bi-tv', color: 'muted' },
      ENABLE_RECENT_APPS: { label: 'Task Switcher Enabled', description: 'Users can switch between recent apps.', icon: 'bi-grid-3x3', color: 'success' },
      DISABLE_RECENT_APPS: { label: 'Task Switcher Disabled', description: 'Recent apps button is blocked.', icon: 'bi-grid-3x3', color: 'danger' },
      ENABLE_VOLUME_BUTTONS: { label: 'Volume Keys Enabled', description: 'Hardware volume buttons work normally.', icon: 'bi-volume-up', color: 'success' },
      DISABLE_VOLUME_BUTTONS: { label: 'Volume Keys Disabled', description: 'Physical volume buttons are locked.', icon: 'bi-volume-mute', color: 'danger' },
      SET_VOLUME: { label: 'Default Volume Set', description: 'Volume level configured.', icon: 'bi-volume-up', color: 'info' },
      SET_BRIGHTNESS: { label: 'Default Brightness Set', description: 'Screen brightness configured.', icon: 'bi-brightness-high', color: 'info' },
      ENABLE_STUDENT_PIN: { label: 'Student PIN On', description: 'Each student protects the tablet with a PIN.', icon: 'bi-key', color: 'success' },
      DISABLE_STUDENT_PIN: { label: 'Student PIN Off', description: 'Anyone who holds the tablet can use it.', icon: 'bi-key', color: 'warning' },
      ALLOW_SCREEN_CAPTURE: { label: 'Screenshots Allowed', description: 'Students can take pictures of the screen. Never in exams.', icon: 'bi-camera', color: 'warning' },
      BLOCK_SCREEN_CAPTURE: { label: 'Screenshots Blocked', description: 'No pictures or videos of the screen.', icon: 'bi-camera', color: 'success' },
      ALLOW_CAMERA: { label: 'Camera Allowed', description: 'Apps can use the camera.', icon: 'bi-camera-video', color: 'success' },
      BLOCK_CAMERA: { label: 'Camera Blocked', description: 'No app can use the camera.', icon: 'bi-camera-video-off', color: 'danger' },
      ALLOW_BLUETOOTH: { label: 'Bluetooth Allowed', description: 'Wireless headphones and keyboards work.', icon: 'bi-bluetooth', color: 'success' },
      BLOCK_BLUETOOTH: { label: 'Bluetooth Blocked', description: 'No wireless accessories.', icon: 'bi-bluetooth', color: 'danger' },
      SET_SCHEDULE: { label: 'School Hours Set', description: 'Other apps are available after school.', icon: 'bi-clock', color: 'info' },
      SET_APP_ALLOWLIST: { label: 'App Allowlist Configured', description: 'Only these apps can run on device.', icon: 'bi-grid-3x3-gap', color: 'info' },
      SET_LAUNCHER_APPS: { label: 'Launcher Apps Set', description: 'These apps appear on kiosk home screen.', icon: 'bi-app-indicator', color: 'info' },
      SET_WALLPAPER: { label: 'Wallpaper Configured', description: 'Custom wallpaper will be applied to device.', icon: 'bi-image', color: 'info' }
    };
    return map[type] ?? { label: type.replace(/_/g, ' '), description: '', icon: 'bi-gear', color: 'muted' };
  }

  allowlistApps(): { packageName: string; appUrl: string }[] {
    const cmd = this.policy()?.commands.find((c) => c.type === 'SET_APP_ALLOWLIST');
    const apps = cmd?.payload?.['apps'] as { packageName: string; appUrl: string }[];
    const pkgs = cmd?.payload?.['packages'] as string[];
    if (apps?.length) return apps;
    if (pkgs?.length) return pkgs.map((p) => ({ packageName: p, appUrl: '' }));
    return [];
  }

  launcherPackages(): string[] {
    const cmd = this.policy()?.commands.find((c) => c.type === 'SET_LAUNCHER_APPS');
    return (cmd?.payload?.['packages'] as string[]) ?? [];
  }

  wallpaperUrl(): string | null {
    return (this.policy()?.commands.find((c) => c.type === 'SET_WALLPAPER')?.payload?.['url'] as string) ?? null;
  }

  appNameForPkg(pkg: string): string {
    return this.catalogSvc.apps().find((a) => a.packageName === pkg)?.appName ?? pkg;
  }

  commandsWithoutPayloadCmds(): PolicyCommand[] {
    const skip = new Set(['SET_APP_ALLOWLIST', 'SET_LAUNCHER_APPS', 'SET_WALLPAPER']);
    return (this.policy()?.commands ?? []).filter((c) => !skip.has(c.type));
  }
}
