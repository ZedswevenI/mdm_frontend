import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { PolicyService } from '../../../core/services/policy.service';
import { PolicyGroup } from '../../../core/models';

@Component({
  selector: 'app-policy-list',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, MatButtonModule, MatProgressSpinnerModule, MatSnackBarModule],
  templateUrl: './policy-list.component.html',
  styleUrl: './policy-list.component.scss',
})
export class PolicyListComponent implements OnInit {
  private policyService = inject(PolicyService);
  private snackBar      = inject(MatSnackBar);

  policies  = signal<PolicyGroup[]>([]);
  loading   = signal(true);
  applying  = signal<string | null>(null);
  viewMode  = signal<'grid' | 'list'>('grid');

  ngOnInit(): void {
    const savedMode = localStorage.getItem('policy_view_mode');
    if (savedMode === 'grid' || savedMode === 'list') {
      this.viewMode.set(savedMode);
    }
    this.load();
  }

  toggleViewMode(): void {
    const newMode = this.viewMode() === 'grid' ? 'list' : 'grid';
    this.viewMode.set(newMode);
    localStorage.setItem('policy_view_mode', newMode);
  }

  load(): void {
    this.loading.set(true);
    this.policyService.listPolicies().subscribe({
      next: (res) => { if (res.success && res.data) this.policies.set(res.data.policies); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  apply(policyId: string): void {
    this.applying.set(policyId);
    this.policyService.applyPolicy(policyId).subscribe({
      next: (res) => {
        const d = res.data;
        this.snackBar.open(`Applied: ${d?.sent ?? 0} sent, ${d?.offline ?? 0} offline, ${d?.noDevice ?? 0} no device`, 'OK', { duration: 4000 });
        this.applying.set(null);
        this.load();
      },
      error: (e) => { this.snackBar.open(e.error?.message || 'Apply failed', 'OK', { duration: 3000 }); this.applying.set(null); },
    });
  }
}
