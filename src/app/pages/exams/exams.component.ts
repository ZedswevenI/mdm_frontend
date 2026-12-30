import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PagerComponent } from '../../shared/components/pager.component';
import { paged } from '../../shared/paged';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { BatchService } from '../../core/services/batch.service';
import { CommandService } from '../../core/services/command.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { ExamMonitor, ExamRow, ExamState, OverviewService, describe } from '../../core/services/overview.service';
import { Batch } from '../../core/models';

const STATES: Record<ExamState, [string, string]> = {
  writing: ['Writing', 'status-success'], left: ['Left without handing in', 'status-danger'], finished: ['Finished', 'status-info'], ready: ['Ready to start', 'status-warning'],
  'not started': ['Not started', 'status-muted'], 'old app': ['Old app', 'status-muted'], 'no tablet': ['No tablet', 'status-muted'],
};

/** For the supervisor during an exam: who is writing, who left, whose battery is low. */
@Component({ selector: 'app-exams', standalone: true, imports: [DatePipe, FormsModule, RouterLink, PagerComponent], templateUrl: './exams.component.html' })
export class ExamsComponent implements OnInit {
  private svc = inject(OverviewService);
  private batchSvc = inject(BatchService);
  private commands = inject(CommandService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);
  readonly isAdmin = inject(AuthService).isAdmin();
  readonly states = Object.entries(STATES) as [ExamState, [string, string]][];

  batches = signal<Batch[]>([]);
  batchId = '';
  state = signal<ExamState | ''>('');
  data = signal<ExamMonitor | null>(null);
  error = signal('');
  message = '';
  sending = signal(false);
  private asked = 0;

  rows = computed(() => {
    const order: ExamState[] = ['left', 'writing', 'ready', 'not started', 'finished', 'old app', 'no tablet'];
    return (this.data()?.rows ?? []).filter((r) => !this.state() || r.state === this.state()).sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state) || a.name.localeCompare(b.name));
  });
  pager = paged(() => this.rows(), 50);

  ngOnInit(): void {
    this.batchSvc.listBatches().subscribe({ next: (r) => this.batches.set(r.data?.batches ?? []) });
    this.load();
    interval(10000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => { if (!document.hidden) this.load(); });
  }

  load(): void {
    const mine = ++this.asked;
    this.svc.exams(this.batchId).subscribe({
      // An answer for the class chosen before must not replace the present one
      next: (r) => { if (mine === this.asked) { this.data.set(r.data ?? null); this.error.set(''); } },
      error: (e) => { if (mine === this.asked) this.error.set(e.error?.message || 'No connection. Trying again…'); },
    });
  }

  label(s: ExamState): string { return STATES[s][0]; }
  look(s: ExamState): string { return STATES[s][1]; }

  end(row: ExamRow): void {
    this.confirm.confirm({ title: 'End exam', message: `End the exam lock on the tablet of ${row.name}? The exam itself is not handed in: the student does that in Z Exam first.`, confirmLabel: 'End exam', type: 'warning' }).subscribe((yes) => {
      if (yes) this.commands.sendCommand(row.deviceId!, { type: 'END_EXAM', payload: {} }).subscribe({ next: () => { this.toast.success('Sent'); setTimeout(() => this.load(), 2000); }, error: (e) => this.toast.error(e.error?.message || 'Could not be sent') });
    });
  }

  sendMessage(): void {
    this.sending.set(true);
    this.svc.classAction(this.batchId, 'MESSAGE', this.message.trim()).subscribe({
      next: (r) => { this.sending.set(false); this.message = ''; this.toast.success(r.data ? describe(r.data) : 'Sent'); },
      error: (e) => { this.sending.set(false); this.toast.error(e.error?.message || 'Could not be sent'); },
    });
  }
}
