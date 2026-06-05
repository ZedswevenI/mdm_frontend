import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PolicyService } from '../../../core/services/policy.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { PolicyGroup } from '../../../core/models';

@Component({
  selector: 'app-policy-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './policy-list.component.html',
  styleUrl: './policy-list.component.scss',
})
export class PolicyListComponent implements OnInit {
  private policyService = inject(PolicyService);
  private toast         = inject(ToastService);
  private confirmSvc    = inject(ConfirmService);
  policies  = signal<PolicyGroup[]>([]);
  loading   = signal(true);
  applying  = signal<string | null>(null);
  duplicating = signal<string | null>(null);
  viewMode  = signal<'grid' | 'list'>('grid');

  ngOnInit(): void {
    const saved = localStorage.getItem('policy_view_mode');
    if (saved === 'grid' || saved === 'list') this.viewMode.set(saved);
    this.load();
  }

  toggleViewMode(): void {
    const next = this.viewMode() === 'grid' ? 'list' : 'grid';
    this.viewMode.set(next);
    localStorage.setItem('policy_view_mode', next);
  }

  load(): void {
    this.loading.set(true);
    this.policyService.listPolicies().subscribe({
      next: (res) => {
        if (res.success && res.data) this.policies.set(res.data.policies);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  apply(policyId: string): void {
    this.applying.set(policyId);
    this.policyService.applyPolicy(policyId).subscribe({
      next: (res) => {
        const d = res.data;
        this.toast.success(`Applied — ${d?.sent ?? 0} sent, ${d?.offline ?? 0} offline, ${d?.noDevice ?? 0} no device`);
        this.applying.set(null);
        this.load();
      },
      error: (e) => {
        this.toast.error(e.error?.message || 'Apply failed');
        this.applying.set(null);
      },
    });
  }

  duplicate(policy: PolicyGroup): void {
    this.duplicating.set(policy.policyId);
    this.policyService.duplicatePolicy(policy.policyId).subscribe({
      next: (res) => {
        if (res.success) {
          this.toast.success(`"${policy.name}" duplicated successfully`);
          this.load();
        } else {
          this.toast.error(res.message || 'Duplicate failed');
        }
        this.duplicating.set(null);
      },
      error: (e) => {
        this.toast.error(e.error?.message || 'Duplicate failed');
        this.duplicating.set(null);
      },
    });
  }

  async deactivate(policy: PolicyGroup): Promise<void> {
    const confirmed = await this.confirmSvc.confirm({
      title: 'Deactivate Policy',
      message: `Deactivate "${policy.name}"? It will no longer be applicable to devices.`,
      confirmLabel: 'Deactivate',
      cancelLabel: 'Cancel',
      type: 'warning'
    }).toPromise();
    if (!confirmed) return;
    this.policyService.updatePolicy({ policyId: policy.policyId, isActive: false }).subscribe({
      next: (res) => {
        if (res.success) { this.toast.success('Policy deactivated'); this.load(); }
        else this.toast.error('Failed to deactivate');
      },
      error: () => this.toast.error('Failed to deactivate'),
    });
  }

  wallpaperUrl(policy: PolicyGroup): string | null {
    return policy.commands.find(c => c.type === 'SET_WALLPAPER')?.payload?.['url'] as string ?? null;
  }

  allowedAppsCount(policy: PolicyGroup): number {
  const cmd = policy.commands.find(c => c.type === 'SET_APP_ALLOWLIST');
  const apps = cmd?.payload?.['apps'] as { packageName: string }[];
  const pkgs = cmd?.payload?.['packages'] as string[];
  return apps?.length ?? pkgs?.length ?? 0;
}
}