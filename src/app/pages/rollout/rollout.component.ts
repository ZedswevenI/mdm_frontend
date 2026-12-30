import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PagerComponent } from '../../shared/components/pager.component';
import { paged } from '../../shared/paged';
import { RouterLink } from '@angular/router';
import { Overview, OverviewService, TroubleKind } from '../../core/services/overview.service';
import { exportExcel } from '../../shared/export-excel';

const KINDS: [TroubleKind, string][] = [['rule', 'Rule not active'], ['cable', 'Not set up by cable'], ['install', 'App not installed'], ['offline', 'Offline for days'], ['battery', 'Battery low'], ['nobody', 'Nobody has it']];

/** How far the change to the new app is, and which tablets need somebody. */
@Component({ selector: 'app-rollout', standalone: true, imports: [FormsModule, RouterLink, PagerComponent], templateUrl: './rollout.component.html' })
export class RolloutComponent implements OnInit {
  private svc = inject(OverviewService);
  readonly kinds = KINDS;
  data = signal<Overview | null>(null);
  loading = signal(true);
  error = signal('');
  kind = signal<TroubleKind | ''>('');
  search = signal('');

  attention = computed(() => {
    const words = this.search().toLowerCase().split(/\s+/).filter(Boolean);
    return (this.data()?.attention ?? []).filter((a) => {
      const text = [a.tablet, a.model, a.student, a.enrollmentNumber, a.className].join(' ').toLowerCase();
      return (!this.kind() || a.problems.some((p) => p.kind === this.kind())) && words.every((w) => text.includes(w));
    });
  });
  pager = paged(() => this.attention(), 25);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.svc.overview().subscribe({
      next: (r) => { this.data.set(r.data ?? null); this.error.set(''); this.loading.set(false); },
      error: (e) => { this.error.set(e.error?.message || 'The overview could not be loaded'); this.loading.set(false); },
    });
  }

  count(kind: TroubleKind): number { return (this.data()?.attention ?? []).filter((a) => a.problems.some((p) => p.kind === kind)).length; }
  percent(part: number, whole: number): number { return whole ? Math.round((part / whole) * 100) : 0; }
  texts(problems: { text: string }[]): string { return problems.map((p) => p.text).join(' · '); }

  export(): void {
    exportExcel(this.attention().map((a) => ({ Tablet: a.tablet, Model: a.model, Student: a.student ?? '', 'Enrolment number': a.enrollmentNumber ?? '', Class: a.className ?? '', Online: a.online ? 'yes' : 'no', Problem: this.texts(a.problems) })), 'Needs attention', [20, 14, 28, 18, 18, 8, 60], 'tablets-need-attention.xlsx');
  }
}
