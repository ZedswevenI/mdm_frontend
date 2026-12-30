import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PagerComponent } from '../../shared/components/pager.component';
import { paged } from '../../shared/paged';
import { RouterLink } from '@angular/router';
import { BatchService } from '../../core/services/batch.service';
import { OverviewService, Violation } from '../../core/services/overview.service';
import { Batch } from '../../core/models';
import { exportExcel } from '../../shared/export-excel';

const TYPES: Record<string, string> = {
  POLICY_VIOLATION: 'Opened a forbidden app', APP_BLOCKED: 'Tried a blocked app', UNKNOWN_APP_INSTALL_ATTEMPT: 'Tried to install an app', MDM_TAMPER_ATTEMPT: 'Tried to remove the MDM', ADMIN_RIGHTS_REVOKE_ATTEMPT: 'Tried to take away the MDM’s rights',
  RECOVERY_CODE_REFUSED: 'Guessed a staff code', STUDENT_PIN_BLOCKED: 'Wrong PIN too often', CALL_REJECTED: 'Somebody called the tablet',
};
const day = (offset: number) => { const d = new Date(Date.now() - offset * 86400000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** Which student tried what. For a talk with the student or the parents, also as an Excel file. */
@Component({ selector: 'app-violations', standalone: true, imports: [DatePipe, FormsModule, RouterLink, PagerComponent], templateUrl: './violations.component.html' })
export class ViolationsComponent implements OnInit {
  private svc = inject(OverviewService);
  private batchSvc = inject(BatchService);
  batches = signal<Batch[]>([]);
  rows = signal<Violation[]>([]);
  loading = signal(true);
  error = signal('');
  search = signal('');
  batchId = '';
  from = day(6);
  to = day(0);

  shown = computed(() => {
    const words = this.search().toLowerCase().split(/\s+/).filter(Boolean);
    return this.rows().filter((r) => { const text = [r.name, r.enrollmentNumber, r.className, r.app, this.type(r.type)].join(' ').toLowerCase(); return words.every((w) => text.includes(w)); });
  });
  pager = paged(() => this.shown(), 25);
  students = computed(() => new Set(this.shown().map((r) => r.studentId)).size);
  attempts = computed(() => this.shown().reduce((n, r) => n + r.count, 0));

  ngOnInit(): void {
    this.batchSvc.listBatches().subscribe({ next: (r) => this.batches.set(r.data?.batches ?? []) });
    this.load();
  }

  load(): void {
    if (!this.from || !this.to) return;
    this.loading.set(true);
    this.error.set('');
    this.svc.violations({ ...(this.batchId && { batchId: this.batchId }), from: new Date(`${this.from}T00:00:00`).toISOString(), to: new Date(`${this.to}T23:59:59.999`).toISOString() }).subscribe({
      next: (r) => { this.rows.set(r.data?.rows ?? []); this.loading.set(false); },
      error: (e) => { this.rows.set([]); this.error.set(e.error?.message || 'The report could not be loaded. Choose a shorter period.'); this.loading.set(false); },
    });
  }

  type(t: string): string { return TYPES[t] ?? t; }

  export(): void {
    exportExcel(this.shown().map((r) => ({ Student: r.name, 'Enrolment number': r.enrollmentNumber, Class: r.className, What: this.type(r.type), App: r.app, Times: r.count, 'Last time': new Date(r.last).toLocaleString('en-IN') })), 'Violations', [28, 18, 18, 28, 40, 8, 22], `violations-${this.from}-to-${this.to}.xlsx`);
  }
}
