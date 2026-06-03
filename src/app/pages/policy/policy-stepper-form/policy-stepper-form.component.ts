import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { PolicyService } from '../../../core/services/policy.service';
import { BatchService } from '../../../core/services/batch.service';
import { PolicyGroup, Batch, PolicyCommand } from '../../../core/models';

@Component({
  selector: 'app-policy-stepper-form',
  standalone: true,
  imports: [
    CommonModule, RouterLink, FormsModule, MatIconModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatProgressSpinnerModule,
    MatSnackBarModule, MatCheckboxModule, MatSlideToggleModule
  ],
  templateUrl: './policy-stepper-form.component.html',
  styleUrl: './policy-stepper-form.component.scss',
})
export class PolicyStepperFormComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private policyService = inject(PolicyService);
  private batchService = inject(BatchService);
  private snackBar = inject(MatSnackBar);

  policy = signal<PolicyGroup | null>(null);
  batches = signal<Batch[]>([]);
  loading = signal(false);
  saving = signal(false);

  // Stepper state
  activeStep = signal(1);

  // General Details
  name = '';
  description = '';
  selectedBatches: string[] = [];

  // Toggle Restrictions States (Default values mapped)
  wifiEnabled = true;
  mobileDataEnabled = false;
  statusBarEnabled = false;
  usbDebuggingEnabled = false;
  factoryResetAllowed = false;
  kioskLauncherEnabled = false;
  recentAppsEnabled = false;
  volumeButtonsEnabled = false;

  // Numeric/Text Configuration States
  volumeLevel: number | null = null;
  appAllowlist: string[] = [];
  launcherApps = '';

  get policyId(): string { return this.route.snapshot.paramMap.get('policyId') ?? ''; }
  get isEdit(): boolean { return !!this.policyId; }
  get selectedBatchNames(): string[] {
    return this.batches()
      .filter(b => this.selectedBatches.includes(b.batchId))
      .map(b => b.batchName);
  }

  ngOnInit(): void {
    this.loadBatches();
    if (this.isEdit) this.loadPolicy();
  }

  loadBatches(): void {
    this.batchService.listBatches().subscribe({
      next: (res) => { if (res.success && res.data) this.batches.set(res.data.batches); },
      error: () => { },
    });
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

          // Reset default values first
          this.wifiEnabled = true;
          this.mobileDataEnabled = true;
          this.statusBarEnabled = true;
          this.usbDebuggingEnabled = false;
          this.factoryResetAllowed = false;
          this.kioskLauncherEnabled = false;
          this.recentAppsEnabled = true;
          this.volumeButtonsEnabled = true;
          this.volumeLevel = null;
          this.appAllowlist = [];
          this.launcherApps = '';

          // Parse commands list to set controls
          p.commands.forEach(cmd => {
            if (cmd.type === 'ENABLE_WIFI') this.wifiEnabled = true;
            if (cmd.type === 'DISABLE_WIFI') this.wifiEnabled = false;
            if (cmd.type === 'ENABLE_MOBILE_DATA') this.mobileDataEnabled = true;
            if (cmd.type === 'DISABLE_MOBILE_DATA') this.mobileDataEnabled = false;
            if (cmd.type === 'ENABLE_STATUS_BAR') this.statusBarEnabled = true;
            if (cmd.type === 'DISABLE_STATUS_BAR') this.statusBarEnabled = false;
            if (cmd.type === 'ALLOW_USB_DEBUGGING') this.usbDebuggingEnabled = true;
            if (cmd.type === 'BLOCK_USB_DEBUGGING') this.usbDebuggingEnabled = false;
            if (cmd.type === 'ALLOW_FACTORY_RESET') this.factoryResetAllowed = true;
            if (cmd.type === 'BLOCK_FACTORY_RESET') this.factoryResetAllowed = false;
            if (cmd.type === 'ENABLE_MDM_LAUNCHER') this.kioskLauncherEnabled = true;
            if (cmd.type === 'DISABLE_MDM_LAUNCHER') this.kioskLauncherEnabled = false;
            if (cmd.type === 'ENABLE_RECENT_APPS') this.recentAppsEnabled = true;
            if (cmd.type === 'DISABLE_RECENT_APPS') this.recentAppsEnabled = false;
            if (cmd.type === 'ENABLE_VOLUME_BUTTONS') this.volumeButtonsEnabled = true;
            if (cmd.type === 'DISABLE_VOLUME_BUTTONS') this.volumeButtonsEnabled = false;
            if (cmd.type === 'SET_VOLUME') this.volumeLevel = cmd.payload?.['level'] as number;
            if (cmd.type === 'SET_APP_ALLOWLIST') {
              const pkgs = cmd.payload?.['packages'] as string[];
              if (pkgs) this.appAllowlist = [...pkgs];
            }
            if (cmd.type === 'SET_LAUNCHER_APPS') {
              const pkgs = cmd.payload?.['packages'] as string[];
              if (pkgs) this.launcherApps = pkgs.join(', ');
            }
          });
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  // Stepper navigation helpers
  nextStep(): void {
    if (!this.name.trim()) {
      this.snackBar.open('Please specify a policy group name to continue', 'OK', { duration: 3000 });
      return;
    }
    if (this.activeStep() < 4) {
      this.activeStep.update(s => s + 1);
    }
  }

  prevStep(): void {
    if (this.activeStep() > 1) {
      this.activeStep.update(s => s - 1);
    }
  }

  goToStep(num: number): void {
    if (!this.name.trim()) {
      this.snackBar.open('Please specify a policy group name to continue', 'OK', { duration: 3000 });
      return;
    }
    if (num >= 1 && num <= 4) {
      this.activeStep.set(num);
    }
  }

  toggleBatch(batchId: string): void {
    const idx = this.selectedBatches.indexOf(batchId);
    if (idx >= 0) this.selectedBatches.splice(idx, 1);
    else this.selectedBatches.push(batchId);
  }

  isBatchSelected(batchId: string): boolean { return this.selectedBatches.includes(batchId); }

  addAppToAllowlist(): void {
    this.appAllowlist.push('');
  }

  removeAppFromAllowlist(idx: number): void {
    this.appAllowlist.splice(idx, 1);
  }

  save(): void {
    if (!this.name) {
      this.snackBar.open('Policy Name is required', 'OK', { duration: 3000 });
      return;
    }

    const commands: PolicyCommand[] = [
      { type: this.wifiEnabled ? 'ENABLE_WIFI' : 'DISABLE_WIFI', payload: {} },
      { type: this.mobileDataEnabled ? 'ENABLE_MOBILE_DATA' : 'DISABLE_MOBILE_DATA', payload: {} },
      { type: this.statusBarEnabled ? 'ENABLE_STATUS_BAR' : 'DISABLE_STATUS_BAR', payload: {} },
      { type: this.usbDebuggingEnabled ? 'ALLOW_USB_DEBUGGING' : 'BLOCK_USB_DEBUGGING', payload: {} },
      { type: this.factoryResetAllowed ? 'ALLOW_FACTORY_RESET' : 'BLOCK_FACTORY_RESET', payload: {} },
      { type: this.kioskLauncherEnabled ? 'ENABLE_MDM_LAUNCHER' : 'DISABLE_MDM_LAUNCHER', payload: {} },
      { type: this.recentAppsEnabled ? 'ENABLE_RECENT_APPS' : 'DISABLE_RECENT_APPS', payload: {} },
      { type: this.volumeButtonsEnabled ? 'ENABLE_VOLUME_BUTTONS' : 'DISABLE_VOLUME_BUTTONS', payload: {} },
    ];

    if (this.volumeLevel !== null && this.volumeLevel !== undefined && String(this.volumeLevel).trim() !== '') {
      commands.push({ type: 'SET_VOLUME', payload: { level: Number(this.volumeLevel) } });
    }
    if (this.appAllowlist && this.appAllowlist.length > 0) {
      const packages = this.appAllowlist.map(p => p.trim()).filter(Boolean);
      if (packages.length > 0) {
        commands.push({ type: 'SET_APP_ALLOWLIST', payload: { packages } });
      }
    }
    if (this.launcherApps && this.launcherApps.trim()) {
      const packages = this.launcherApps.split(',').map(p => p.trim()).filter(Boolean);
      commands.push({ type: 'SET_LAUNCHER_APPS', payload: { packages } });
    }

    this.saving.set(true);
    const body = { name: this.name, description: this.description, commands, batches: this.selectedBatches };

    const op = this.isEdit
      ? this.policyService.updatePolicy({ policyId: this.policyId, ...body })
      : this.policyService.createPolicy(body);

    op.subscribe({
      next: (res) => {
        this.snackBar.open(res.success ? `Policy ${this.isEdit ? 'updated' : 'created'}!` : (res.message || 'Failed'), 'OK', { duration: 3000 });
        this.saving.set(false);
        if (res.success) this.router.navigate(['/policy']);
      },
      error: (e) => { this.snackBar.open(e.error?.message || 'Failed', 'OK', { duration: 3000 }); this.saving.set(false); },
    });
  }
}
