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
interface SchoolPeriod { days: number[]; start: string; end: string; }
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
  // Student tablets are locked unless someone deliberately opens them
  kioskLauncherEnabled = true;
  screenshotsAllowed = false;
  cameraAllowed = true;
  bluetoothAllowed = true;
  studentPin = true;
  volumeButtonsEnabled = true;
  volumeLevel: number | null = null;
  selectedAllowlistApps: { packageName: string; appUrl: string }[] = [];
  selectedWallpaperUrl = '';
  // School hours: outside them the students may open extra apps
  readonly dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  hoursOn = false;
  periods: SchoolPeriod[] = [];
  afterHoursApps: string[] = [];
  private timeZone = 'Asia/Kolkata';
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
    { num: 2, label: 'Apps', icon: 'bi-grid-3x3-gap' },
    { num: 3, label: 'Tablet', icon: 'bi-tablet' },
    { num: 4, label: 'Wallpaper', icon: 'bi-image' }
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
          this.parseCommands(p.commands);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  /** What a policy does not mention stays as the tablet has it, so the form must show exactly that. */
  private parseCommands(commands: PolicyCommand[]): void {
    const isOn = (yes: string, no: string, fallback: boolean) => {
      const found = commands.filter((c) => c.type === yes || c.type === no).at(-1);
      return found ? found.type === yes : fallback;
    };
    const last = (type: string) => commands.filter((c) => c.type === type).at(-1)?.payload;
    this.kioskLauncherEnabled = isOn('ENABLE_MDM_LAUNCHER', 'DISABLE_MDM_LAUNCHER', true);
    this.screenshotsAllowed = isOn('ALLOW_SCREEN_CAPTURE', 'BLOCK_SCREEN_CAPTURE', true);
    this.cameraAllowed = isOn('ALLOW_CAMERA', 'BLOCK_CAMERA', true);
    this.bluetoothAllowed = isOn('ALLOW_BLUETOOTH', 'BLOCK_BLUETOOTH', true);
    this.studentPin = isOn('ENABLE_STUDENT_PIN', 'DISABLE_STUDENT_PIN', true);
    this.volumeButtonsEnabled = isOn('ENABLE_VOLUME_BUTTONS', 'DISABLE_VOLUME_BUTTONS', true);
    this.volumeLevel = (last('SET_VOLUME')?.['level'] as number) ?? null;
    this.selectedWallpaperUrl = (last('SET_WALLPAPER')?.['url'] as string) ?? '';
    const hours = last('SET_SCHEDULE') as { timeZone: string; periods: SchoolPeriod[]; afterHoursApps: (string | { packageName: string })[] } | undefined;
    this.hoursOn = !!hours;
    this.timeZone = hours?.timeZone ?? 'Asia/Kolkata';
    this.periods = (hours?.periods ?? []).map((p) => ({ days: [...p.days], start: p.start, end: p.end }));
    this.afterHoursApps = (hours?.afterHoursApps ?? []).map((a) => (typeof a === 'string' ? a : a.packageName));
    const allowlist = last('SET_APP_ALLOWLIST');
    const apps = (allowlist?.['apps'] ?? allowlist?.['packages'] ?? []) as (string | { packageName: string; appUrl?: string })[];
    this.selectedAllowlistApps = apps.map((a) => (typeof a === 'string' ? { packageName: a, appUrl: '' } : { packageName: a.packageName, appUrl: a.appUrl ?? '' }));
  }

  hoursChanged(): void {
    if (this.hoursOn && !this.periods.length) this.addPeriod();
  }

  addPeriod(): void {
    this.periods.push({ days: [1, 2, 3, 4, 5, 6], start: '08:00', end: '17:00' });
  }

  toggleDay(p: SchoolPeriod, day: number): void {
    p.days = p.days.includes(day) ? p.days.filter((d) => d !== day) : [...p.days, day].sort();
  }

  /** Apps that are not already open all day, and those chosen before that left the catalog. */
  extraApps(): { packageName: string; name: string }[] {
    const names = new Set([...this.catalogApps().map((a) => a.packageName).filter((p) => p !== 'com.z7i.mdm' && !this.isAllowlisted(p)), ...this.afterHoursApps]);
    return [...names].map((packageName) => ({ packageName, name: this.appName(packageName) }));
  }

  toggleExtra(packageName: string): void {
    this.afterHoursApps = this.afterHoursApps.includes(packageName) ? this.afterHoursApps.filter((p) => p !== packageName) : [...this.afterHoursApps, packageName];
  }

  /** What is wrong with the school hours, or nothing. */
  hoursProblem(): string {
    if (!this.hoursOn) return '';
    if (this.periods.some((p) => !p.days.length)) return 'School hours: choose at least one day in every line';
    if (this.periods.some((p) => !p.start || !p.end || p.start === p.end)) return 'School hours: enter a start and a different end in every line';
    return '';
  }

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

  toggleBatch(batchId: string): void {
    const idx = this.selectedBatches.indexOf(batchId);
    if (idx >= 0) this.selectedBatches.splice(idx, 1);
    else this.selectedBatches.push(batchId);
  }

  isBatchSelected(id: string): boolean {
    return this.selectedBatches.includes(id);
  }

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

  isAllowlisted(packageName: string): boolean {
    return this.selectedAllowlistApps.some((a) => a.packageName === packageName);
  }

  /** Chosen earlier but no longer in the catalog. Shown, so nobody approves an app without seeing it. */
  missingApps(): string[] {
    return this.selectedAllowlistApps.map((a) => a.packageName).filter((p) => !this.catalogApps().some((c) => c.packageName === p));
  }

  removeApp(packageName: string): void {
    this.selectedAllowlistApps = this.selectedAllowlistApps.filter((a) => a.packageName !== packageName);
  }

  appName(packageName: string): string {
    return this.catalogApps().find((a) => a.packageName === packageName)?.appName ?? packageName;
  }

  selectAllApps(): void {
    this.selectedAllowlistApps = this.catalogApps().map((a) => ({
      packageName: a.packageName,
      appUrl: a.appUrl || ''
    }));
  }

  clearAllApps(): void {
    this.selectedAllowlistApps = [];
  }

  selectWallpaper(url: string): void {
    this.selectedWallpaperUrl = this.selectedWallpaperUrl === url ? '' : url;
  }

  private buildCommands(): PolicyCommand[] {
    // Always blocked for students. The current tablet app does it by itself; older versions need to be told
    const fixed = ['ENABLE_WIFI', 'BLOCK_USB_DEBUGGING', 'BLOCK_FACTORY_RESET', 'BLOCK_SAFE_BOOT', 'BLOCK_APP_STORES', 'DISABLE_STATUS_BAR', 'DISABLE_RECENT_APPS'];
    const cmds: PolicyCommand[] = [
      ...fixed,
      this.volumeButtonsEnabled ? 'ENABLE_VOLUME_BUTTONS' : 'DISABLE_VOLUME_BUTTONS',
      this.screenshotsAllowed ? 'ALLOW_SCREEN_CAPTURE' : 'BLOCK_SCREEN_CAPTURE',
      this.cameraAllowed ? 'ALLOW_CAMERA' : 'BLOCK_CAMERA',
      this.bluetoothAllowed ? 'ALLOW_BLUETOOTH' : 'BLOCK_BLUETOOTH',
      this.studentPin ? 'ENABLE_STUDENT_PIN' : 'DISABLE_STUDENT_PIN',
      this.kioskLauncherEnabled ? 'ENABLE_MDM_LAUNCHER' : 'DISABLE_MDM_LAUNCHER'
    ].map((type) => ({ type, payload: {} }));
    if (this.volumeLevel != null && String(this.volumeLevel).trim() !== '') cmds.push({ type: 'SET_VOLUME', payload: { level: Math.min(100, Math.max(0, Math.round(Number(this.volumeLevel)))) } });
    // Also when empty, or older tablets would keep the last list
    cmds.push({ type: 'SET_APP_ALLOWLIST', payload: { apps: [...this.selectedAllowlistApps] } });
    if (this.hoursOn) cmds.push({ type: 'SET_SCHEDULE', payload: { timeZone: this.timeZone, periods: this.periods, afterHoursApps: this.afterHoursApps } });
    if (this.selectedWallpaperUrl.trim()) cmds.push({ type: 'SET_WALLPAPER', payload: { url: this.selectedWallpaperUrl.trim() } });
    return cmds;
  }

  save(): void {
    if (!this.name.trim()) {
      this.toast.error('Policy name is required');
      return;
    }
    const problem = this.hoursProblem();
    if (problem) {
      this.activeStep.set(3);
      this.toast.error(problem);
      return;
    }
    const commands = this.buildCommands();
    const body = { name: this.name.trim(), description: this.description.trim(), commands, batches: this.selectedBatches };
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

  get previewItems() {
    return [
      { label: 'Kiosk lock', on: this.kioskLauncherEnabled, icon: 'bi-tv' },
      { label: 'Student PIN', on: this.studentPin, icon: 'bi-key' },
      { label: 'Screenshots', on: this.screenshotsAllowed, icon: 'bi-camera' },
      { label: 'Camera', on: this.cameraAllowed, icon: 'bi-camera-video' },
      { label: 'Bluetooth', on: this.bluetoothAllowed, icon: 'bi-bluetooth' },
      { label: 'Volume keys', on: this.volumeButtonsEnabled, icon: 'bi-volume-up' },
      { label: 'School hours', on: this.hoursOn, icon: 'bi-clock' }
    ];
  }

  get wallpapers() {
    return this.wallpaperSvc.wallpapers();
  }
}
