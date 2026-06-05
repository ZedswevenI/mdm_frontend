import { Component, OnInit, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PolicyService } from '../../../core/services/policy.service';
import { BatchService } from '../../../core/services/batch.service';
import { AppCatalogService, CatalogApp } from '../../../core/services/appCatelog.service';
import { ApiService } from '../../../core/services/api.service';
import { ToastService } from '../../../core/services/toast.service';
import { PolicyGroup, Batch, PolicyCommand, ApiResponse } from '../../../core/models';
import { WallpaperService } from '../../../core/services/wallpaper.service';
interface WallpaperItem {
  filename: string;
  wallpaperUrl: string;
  size: number;
  uploadedAt: string;
}

@Component({
  selector: 'app-policy-stepper-form',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './policy-stepper-form.component.html',
  styleUrl: './policy-stepper-form.component.scss'
})
export class PolicyStepperFormComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private policyService = inject(PolicyService);
  private batchService = inject(BatchService);
  private catalogSvc = inject(AppCatalogService);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  policy = signal<PolicyGroup | null>(null);
  batches = signal<Batch[]>([]);
  loading = signal(false);
  saving = signal(false);
  activeStep = signal(1);
  name = '';
  description = '';
  selectedBatches: string[] = [];
  wifiEnabled = true;
  mobileDataEnabled = false;
  usbDebuggingEnabled = false;
  factoryResetAllowed = false;
  statusBarEnabled = false;
  recentAppsEnabled = false;
  volumeButtonsEnabled = false;
  volumeLevel: number | null = null;
  brightnessLevel: number | null = null;
  kioskLauncherEnabled = false;
  selectedAllowlistPkgs: string[] = [];
  selectedAllowlistApps: { packageName: string; appUrl: string }[] = [];
  selectedLauncherPkgs: string[] = [];
  selectedWallpaperUrl = '';
  readonly catalogApps = computed(() => this.catalogSvc.apps());
  private wallpaperSvc = inject(WallpaperService);

  get policyId(): string {
    return this.route.snapshot.paramMap.get('policyId') ?? '';
  }
  get isEdit(): boolean {
    return !!this.policyId;
  }

  get selectedBatchNames(): string[] {
    return this.batches()
      .filter((b) => this.selectedBatches.includes(b.batchId))
      .map((b) => b.batchName);
  }

  steps = [
    { num: 1, label: 'Details', icon: 'bi-file-text' },
    { num: 2, label: 'Connectivity', icon: 'bi-wifi' },
    { num: 3, label: 'Security', icon: 'bi-shield-lock' },
    { num: 4, label: 'Interface', icon: 'bi-layout-sidebar' },
    { num: 5, label: 'Kiosk', icon: 'bi-tv' },
    { num: 6, label: 'Wallpaper', icon: 'bi-image' }
  ];

  ngOnInit(): void {
    this.loadBatches();
    this.loadWallpapers();
    this.loadCatalog();
    if (this.isEdit) this.loadPolicy();
  }

  loadBatches(): void {
    this.batchService.listBatches().subscribe({
      next: (res) => {
        if (res.success && res.data) this.batches.set(res.data.batches);
      }
    });
  }

  loadCatalog(): void {
    this.catalogSvc.list().subscribe();
  }

  loadWallpapers(): void {
    this.wallpaperSvc.list().subscribe();
  }

  loadPolicy(): void {
    this.loading.set(true);
    this.policyService.viewPolicy(this.policyId).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          const p = res.data.policy;
          this.policy.set(p);
          this.name = p.name;
          this.description = p.description;
          this.selectedBatches = [...p.batches];
          this.resetDefaults();
          this.parseCommands(p.commands);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  private resetDefaults(): void {
    this.wifiEnabled = true;
    this.mobileDataEnabled = false;
    this.usbDebuggingEnabled = false;
    this.factoryResetAllowed = false;
    this.statusBarEnabled = false;
    this.recentAppsEnabled = false;
    this.volumeButtonsEnabled = false;
    this.volumeLevel = null;
    this.brightnessLevel = null;
    this.kioskLauncherEnabled = false;
    this.selectedAllowlistPkgs = [];
    this.selectedLauncherPkgs = [];
    this.selectedWallpaperUrl = '';
  }

  private parseCommands(commands: PolicyCommand[]): void {
    commands.forEach((cmd) => {
      switch (cmd.type) {
        case 'ENABLE_WIFI':
          this.wifiEnabled = true;
          break;
        case 'DISABLE_WIFI':
          this.wifiEnabled = false;
          break;
        case 'ENABLE_MOBILE_DATA':
          this.mobileDataEnabled = true;
          break;
        case 'DISABLE_MOBILE_DATA':
          this.mobileDataEnabled = false;
          break;
        case 'ALLOW_USB_DEBUGGING':
          this.usbDebuggingEnabled = true;
          break;
        case 'BLOCK_USB_DEBUGGING':
          this.usbDebuggingEnabled = false;
          break;
        case 'ALLOW_FACTORY_RESET':
          this.factoryResetAllowed = true;
          break;
        case 'BLOCK_FACTORY_RESET':
          this.factoryResetAllowed = false;
          break;
        case 'ENABLE_STATUS_BAR':
          this.statusBarEnabled = true;
          break;
        case 'DISABLE_STATUS_BAR':
          this.statusBarEnabled = false;
          break;
        case 'ENABLE_RECENT_APPS':
          this.recentAppsEnabled = true;
          break;
        case 'DISABLE_RECENT_APPS':
          this.recentAppsEnabled = false;
          break;
        case 'ENABLE_VOLUME_BUTTONS':
          this.volumeButtonsEnabled = true;
          break;
        case 'DISABLE_VOLUME_BUTTONS':
          this.volumeButtonsEnabled = false;
          break;
        case 'SET_VOLUME':
          this.volumeLevel = cmd.payload?.['level'] as number;
          break;
        case 'SET_BRIGHTNESS':
          this.brightnessLevel = cmd.payload?.['level'] as number;
          break;
        case 'ENABLE_MDM_LAUNCHER':
          this.kioskLauncherEnabled = true;
          break;
        case 'DISABLE_MDM_LAUNCHER':
          this.kioskLauncherEnabled = false;
          break;
        // case 'SET_APP_ALLOWLIST':
        //   this.selectedAllowlistPkgs = (cmd.payload?.['packages'] as string[]) ?? [];
        //   break;
        case 'SET_APP_ALLOWLIST':
          const apps = cmd.payload?.['apps'] as { packageName: string; appUrl: string }[];
          const pkgs = cmd.payload?.['packages'] as string[];
          if (apps?.length) {
            this.selectedAllowlistApps = apps;
          } else if (pkgs?.length) {
            this.selectedAllowlistApps = pkgs.map((p) => {
              const found = this.catalogSvc.apps().find((a) => a.packageName === p);
              return { packageName: p, appUrl: found?.appUrl || '' };
            });
          }
          break;
        case 'SET_LAUNCHER_APPS':
          this.selectedLauncherPkgs = (cmd.payload?.['packages'] as string[]) ?? [];
          break;
        case 'SET_WALLPAPER':
          this.selectedWallpaperUrl = (cmd.payload?.['url'] as string) ?? '';
          break;
      }
    });
  }

  // ── Stepper navigation ────────────────────────────────────────────────────
  goToStep(num: number): void {
    if (num === 1 || this.name.trim()) this.activeStep.set(num);
    else this.toast.warning('Please enter a policy name first');
  }

  nextStep(): void {
    if (!this.name.trim()) {
      this.toast.warning('Please enter a policy name first');
      return;
    }
    if (this.activeStep() < this.steps.length) this.activeStep.update((s) => s + 1);
  }

  prevStep(): void {
    if (this.activeStep() > 1) this.activeStep.update((s) => s - 1);
  }

  // ── Batch toggle ──────────────────────────────────────────────────────────
  toggleBatch(batchId: string): void {
    const idx = this.selectedBatches.indexOf(batchId);
    if (idx >= 0) this.selectedBatches.splice(idx, 1);
    else this.selectedBatches.push(batchId);
  }

  isBatchSelected(id: string): boolean {
    return this.selectedBatches.includes(id);
  }

  // ── App multi-select ──────────────────────────────────────────────────────
  // toggleAllowlist(pkg: string): void {
  //   const idx = this.selectedAllowlistPkgs.indexOf(pkg);
  //   if (idx >= 0) this.selectedAllowlistPkgs.splice(idx, 1);
  //   else this.selectedAllowlistPkgs.push(pkg);
  // }

  toggleAllowlist(app: CatalogApp): void {
    const idx = this.selectedAllowlistApps.findIndex((a) => a.packageName === app.packageName);
    if (idx >= 0) {
      this.selectedAllowlistApps.splice(idx, 1);
    } else {
      this.selectedAllowlistApps.push({
        packageName: app.packageName,
        appUrl: app.appUrl || ''
      });
    }
  }

  // isAllowlisted(pkg: string): boolean {
  //   return this.selectedAllowlistPkgs.includes(pkg);
  // }

  isAllowlisted(packageName: string): boolean {
    return this.selectedAllowlistApps.some((a) => a.packageName === packageName);
  }

  toggleLauncher(pkg: string): void {
    const idx = this.selectedLauncherPkgs.indexOf(pkg);
    if (idx >= 0) this.selectedLauncherPkgs.splice(idx, 1);
    else this.selectedLauncherPkgs.push(pkg);
  }

  isLauncher(pkg: string): boolean {
    return this.selectedLauncherPkgs.includes(pkg);
  }

  // selectAllApps(): void {
  //   this.selectedAllowlistPkgs = this.catalogApps().map((a) => a.packageName);
  // }

  selectAllApps(): void {
    this.selectedAllowlistApps = this.catalogApps().map((a) => ({
      packageName: a.packageName,
      appUrl: a.appUrl || ''
    }));
  }

  // clearAllApps(): void {
  //   this.selectedAllowlistPkgs = [];
  // }

  clearAllApps(): void {
    this.selectedAllowlistApps = [];
  }

  // ── Wallpaper ─────────────────────────────────────────────────────────────
  selectWallpaper(url: string): void {
    this.selectedWallpaperUrl = this.selectedWallpaperUrl === url ? '' : url;
  }

  // ── Build commands ────────────────────────────────────────────────────────
  private buildCommands(): PolicyCommand[] {
    const cmds: PolicyCommand[] = [
      { type: this.wifiEnabled ? 'ENABLE_WIFI' : 'DISABLE_WIFI', payload: {} },
      { type: this.mobileDataEnabled ? 'ENABLE_MOBILE_DATA' : 'DISABLE_MOBILE_DATA', payload: {} },
      { type: this.usbDebuggingEnabled ? 'ALLOW_USB_DEBUGGING' : 'BLOCK_USB_DEBUGGING', payload: {} },
      { type: this.factoryResetAllowed ? 'ALLOW_FACTORY_RESET' : 'BLOCK_FACTORY_RESET', payload: {} },
      { type: this.statusBarEnabled ? 'ENABLE_STATUS_BAR' : 'DISABLE_STATUS_BAR', payload: {} },
      { type: this.recentAppsEnabled ? 'ENABLE_RECENT_APPS' : 'DISABLE_RECENT_APPS', payload: {} },
      { type: this.volumeButtonsEnabled ? 'ENABLE_VOLUME_BUTTONS' : 'DISABLE_VOLUME_BUTTONS', payload: {} },
      { type: this.kioskLauncherEnabled ? 'ENABLE_MDM_LAUNCHER' : 'DISABLE_MDM_LAUNCHER', payload: {} }
    ];

    if (this.volumeLevel != null && String(this.volumeLevel).trim() !== '') cmds.push({ type: 'SET_VOLUME', payload: { level: Number(this.volumeLevel) } });
    if (this.brightnessLevel != null && String(this.brightnessLevel).trim() !== '') cmds.push({ type: 'SET_BRIGHTNESS', payload: { level: Number(this.brightnessLevel) } });
    // if (this.selectedAllowlistPkgs.length > 0) cmds.push({ type: 'SET_APP_ALLOWLIST', payload: { packages: [...this.selectedAllowlistPkgs] } });
    if (this.selectedAllowlistApps.length > 0)
      cmds.push({
        type: 'SET_APP_ALLOWLIST',
        payload: { apps: [...this.selectedAllowlistApps] }
      });
    if (this.selectedLauncherPkgs.length > 0) cmds.push({ type: 'SET_LAUNCHER_APPS', payload: { packages: [...this.selectedLauncherPkgs] } });
    if (this.selectedWallpaperUrl.trim()) cmds.push({ type: 'SET_WALLPAPER', payload: { url: this.selectedWallpaperUrl.trim() } });
    return cmds;
  }

  // ── Save ──────────────────────────────────────────────────────────────────
  save(): void {
    if (!this.name.trim()) {
      this.toast.error('Policy name is required');
      return;
    }

    const commands = this.buildCommands();
    const body = { name: this.name.trim(), description: this.description.trim(), commands, batches: this.selectedBatches };
    console.log("body ",body)
    this.saving.set(true);
    const op = this.isEdit ? this.policyService.updatePolicy({ policyId: this.policyId, ...body }) : this.policyService.createPolicy(body);

    op.subscribe({
      next: (res) => {
        if (res.success) {
          this.toast.success(`Policy ${this.isEdit ? 'updated' : 'created'} successfully`);
          this.router.navigate(['/policy']);
        } else {
          this.toast.error(res.message || 'Save failed');
        }
        this.saving.set(false);
      },
      error: (e) => {
        this.toast.error(e.error?.message || 'Save failed');
        this.saving.set(false);
      }
    });
  }

  // ── Preview helpers ───────────────────────────────────────────────────────
  previewItems = computed(() => [
    { label: 'Wi-Fi', on: this.wifiEnabled, icon: 'bi-wifi' },
    { label: 'Mobile Data', on: this.mobileDataEnabled, icon: 'bi-reception-4' },
    { label: 'USB Debugging', on: this.usbDebuggingEnabled, icon: 'bi-usb-symbol' },
    { label: 'Factory Reset', on: this.factoryResetAllowed, icon: 'bi-arrow-counterclockwise' },
    { label: 'Status Bar', on: this.statusBarEnabled, icon: 'bi-layout-text-window-reverse' },
    { label: 'Task Switcher', on: this.recentAppsEnabled, icon: 'bi-grid-3x3' },
    { label: 'Volume Keys', on: this.volumeButtonsEnabled, icon: 'bi-volume-up' },
    { label: 'Kiosk Launcher', on: this.kioskLauncherEnabled, icon: 'bi-tv' }
  ]);

  get wallpapers() {
    return this.wallpaperSvc.wallpapers();
  }
}
