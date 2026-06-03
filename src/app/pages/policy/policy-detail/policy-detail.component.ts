import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { PolicyService } from '../../../core/services/policy.service';
import { PolicyGroup, Batch } from '../../../core/models';

@Component({
  selector: 'app-policy-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, MatButtonModule, MatProgressSpinnerModule, MatSnackBarModule],
  templateUrl: './policy-detail.component.html',
  styleUrl: './policy-detail.component.scss',
})
export class PolicyDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private policyService = inject(PolicyService);
  private snackBar = inject(MatSnackBar);

  policy = signal<PolicyGroup | null>(null);
  batches = signal<Batch[]>([]);
  loading = signal(true);
  applying = signal(false);

  get policyId(): string { return this.route.snapshot.paramMap.get('policyId') ?? ''; }

  ngOnInit(): void {
    this.loadDetails();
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
      error: () => this.loading.set(false),
    });
  }

  getCommandLabel(type: string): string {
    const map: Record<string, string> = {
      ENABLE_WIFI: 'Enable Wi-Fi',
      DISABLE_WIFI: 'Disable Wi-Fi',
      ENABLE_MOBILE_DATA: 'Enable Mobile Data',
      DISABLE_MOBILE_DATA: 'Disable Mobile Data',
      ENABLE_STATUS_BAR: 'Enable Status Bar',
      DISABLE_STATUS_BAR: 'Disable Status Bar',
      LOCK_SCREEN: 'Lock Screen',
      ALLOW_USB_DEBUGGING: 'Allow USB Debugging',
      BLOCK_USB_DEBUGGING: 'Block USB Debugging',
      ALLOW_FACTORY_RESET: 'Allow Factory Reset',
      BLOCK_FACTORY_RESET: 'Block Factory Reset',
      ENABLE_MDM_LAUNCHER: 'Enable MDM Launcher Kiosk',
      DISABLE_MDM_LAUNCHER: 'Disable MDM Launcher Kiosk',
      ENABLE_RECENT_APPS: 'Enable Recent Apps Key',
      DISABLE_RECENT_APPS: 'Disable Recent Apps Key',
      ENABLE_VOLUME_BUTTONS: 'Enable Hardware Volume Keys',
      DISABLE_VOLUME_BUTTONS: 'Disable Hardware Volume Keys',
      SET_VOLUME: 'Set Default Volume Level',
      SET_BRIGHTNESS: 'Set Screen Brightness Level',
      SET_APP_ALLOWLIST: 'Kiosk App Allowlist',
    };
    return map[type] || type.replace(/_/g, ' ');
  }

  getCommandDescription(type: string): string {
    const map: Record<string, string> = {
      ENABLE_WIFI: 'Wi-Fi connectivity is permitted on the device.',
      DISABLE_WIFI: 'Wi-Fi is locked down and disabled.',
      ENABLE_MOBILE_DATA: 'Mobile data access is allowed.',
      DISABLE_MOBILE_DATA: 'Mobile network data connection is disabled.',
      ENABLE_STATUS_BAR: 'Devices show notification drawer and status options.',
      DISABLE_STATUS_BAR: 'Top status bar area is blocked and hidden.',
      LOCK_SCREEN: 'Enforces security lock screen requirements.',
      ALLOW_USB_DEBUGGING: 'USB debugging options can be toggled by developer settings.',
      BLOCK_USB_DEBUGGING: 'USB debugging is permanently blocked and disabled.',
      ALLOW_FACTORY_RESET: 'Device master reset capability is permitted.',
      BLOCK_FACTORY_RESET: 'Prevents users from factory resetting devices.',
      ENABLE_MDM_LAUNCHER: 'Enforces custom Z7I secure kiosk mode launcher.',
      DISABLE_MDM_LAUNCHER: 'Default system launcher is permitted.',
      ENABLE_RECENT_APPS: 'Users can toggle between multiple running applications.',
      DISABLE_RECENT_APPS: 'Limits user access to recent apps task manager.',
      ENABLE_VOLUME_BUTTONS: 'Hardware volume change buttons operate normally.',
      DISABLE_VOLUME_BUTTONS: 'Disables physical side keys for sound/volume.',
      SET_VOLUME: 'Initial default sound and volume limit setup.',
      SET_BRIGHTNESS: 'Default brightness target configured.',
      SET_APP_ALLOWLIST: 'Specifies which applications can run in kiosk mode.',
    };
    return map[type] || 'No extra configuration details.';
  }

  applyPolicy(): void {
    this.applying.set(true);
    this.policyService.applyPolicy(this.policyId).subscribe({
      next: (res) => {
        const d = res.data;
        this.snackBar.open(`Applied: ${d?.sent ?? 0} sent, ${d?.offline ?? 0} offline`, 'OK', { duration: 4000 });
        this.applying.set(false);
        this.loadDetails();
      },
      error: (e) => {
        this.snackBar.open(e.error?.message || 'Apply failed', 'OK', { duration: 3000 });
        this.applying.set(false);
      },
    });
  }

  deletePolicy(): void {
    if (confirm('Are you sure you want to delete this policy group?')) {
      // In the api, there is an updatePolicy endpoint that we can use to mark isActive: false or we can call updatePolicy.
      // Let's use updatePolicy({ policyId, isActive: false })
      this.policyService.updatePolicy({ policyId: this.policyId, isActive: false }).subscribe({
        next: (res) => {
          this.snackBar.open(res.success ? 'Policy group disabled!' : 'Delete failed', 'OK', { duration: 3000 });
          if (res.success) this.router.navigate(['/policy']);
        },
        error: () => this.snackBar.open('Delete failed', 'OK', { duration: 3000 }),
      });
    }
  }
}
