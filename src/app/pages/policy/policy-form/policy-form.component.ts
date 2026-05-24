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
import { PolicyService } from '../../../core/services/policy.service';
import { BatchService } from '../../../core/services/batch.service';
import { PolicyGroup, Batch, PolicyCommand, VALID_COMMANDS } from '../../../core/models';

@Component({
  selector: 'app-policy-form',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, MatIconModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatProgressSpinnerModule, MatSnackBarModule, MatCheckboxModule],
  templateUrl: './policy-form.component.html',
  styleUrl: './policy-form.component.scss',
})
export class PolicyFormComponent implements OnInit {
  private route         = inject(ActivatedRoute);
  private router        = inject(Router);
  private policyService = inject(PolicyService);
  private batchService  = inject(BatchService);
  private snackBar      = inject(MatSnackBar);

  policy      = signal<PolicyGroup | null>(null);
  batches     = signal<Batch[]>([]);
  loading     = signal(false);
  saving      = signal(false);

  readonly allCommands = VALID_COMMANDS;

  // Form state
  name        = '';
  description = '';
  selectedBatches: string[] = [];
  commands: PolicyCommand[] = [];
  newCmdType    = '';
  newCmdPayload = '';
  payloadError  = signal(false);

  get policyId(): string { return this.route.snapshot.paramMap.get('policyId') ?? ''; }
  get isEdit(): boolean  { return !!this.policyId; }

  ngOnInit(): void {
    this.loadBatches();
    if (this.isEdit) this.loadPolicy();
  }

  loadBatches(): void {
    this.batchService.listBatches().subscribe({
      next: (res) => { if (res.success && res.data) this.batches.set(res.data.batches); },
      error: () => {},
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
          this.commands = p.commands.map(c => ({ ...c }));
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  addCommand(): void {
    if (!this.newCmdType) return;
    let payload: Record<string, unknown> = {};
    if (this.newCmdPayload.trim()) {
      try { payload = JSON.parse(this.newCmdPayload); this.payloadError.set(false); }
      catch { this.payloadError.set(true); return; }
    }
    this.commands.push({ type: this.newCmdType, payload });
    this.newCmdType = '';
    this.newCmdPayload = '';
  }

  removeCommand(index: number): void { this.commands.splice(index, 1); }

  toggleBatch(batchId: string): void {
    const idx = this.selectedBatches.indexOf(batchId);
    if (idx >= 0) this.selectedBatches.splice(idx, 1);
    else this.selectedBatches.push(batchId);
  }

  isBatchSelected(batchId: string): boolean { return this.selectedBatches.includes(batchId); }

  save(): void {
    if (!this.name || !this.commands.length) {
      this.snackBar.open('Name and at least one command are required', 'OK', { duration: 3000 });
      return;
    }
    this.saving.set(true);
    const body = { name: this.name, description: this.description, commands: this.commands, batches: this.selectedBatches };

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
