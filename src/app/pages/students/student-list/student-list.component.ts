import { Component, OnInit, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { StudentService } from '../../../core/services/student.service';
import { BatchService } from '../../../core/services/batch.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { Student, Batch } from '../../../core/models';

@Component({
  selector: 'app-student-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './student-list.component.html',
  styleUrl: './student-list.component.scss',
})
export class StudentListComponent implements OnInit {
  isAdmin = inject(AuthService).isAdmin();
  private studentSvc = inject(StudentService);
  private batchSvc   = inject(BatchService);
  private toast      = inject(ToastService);
  private confirmSvc = inject(ConfirmService);

  // ── Data ──────────────────────────────────────────────────────────────────
  students = signal<Student[]>([]);
  batches  = signal<Batch[]>([]);
  loading  = signal(true);
  syncing  = signal(false);

  // ── Pagination ────────────────────────────────────────────────────────────
  page       = signal(1);
  limit      = signal(20);
  total      = signal(0);
  totalPages = computed(() => Math.ceil(this.total() / this.limit()));
  pageNumbers = computed(() => {
    const tp = this.totalPages();
    const cp = this.page();
    const pages: number[] = [];
    const start = Math.max(1, cp - 2);
    const end   = Math.min(tp, cp + 2);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  });

  // ── Filters (sent to backend) ─────────────────────────────────────────────
  search      = signal('');
  batchFilter = signal('');

  // ── Client-side filters (applied on returned page data) ───────────────────
  statusFilter    = signal<'all' | 'active' | 'inactive'>('all');
  deviceFilter    = signal<'all' | 'assigned' | 'unassigned'>('all');
  tabAccessFilter = signal<'all' | 'enabled' | 'disabled'>('all');

  // ── Stats (from current page + totals) ────────────────────────────────────
  assignedCount   = computed(() => this.students().filter(s => s.deviceId).length);
  tabEnabledCount = computed(() => this.students().filter(s => s.tabAccessEnabled).length);
  activeCount     = computed(() => this.students().filter(s => s.isActive).length);

  // ── Client-side filtered view ─────────────────────────────────────────────
  filtered = computed(() => {
    const sf = this.statusFilter();
    const df = this.deviceFilter();
    const tf = this.tabAccessFilter();
    return this.students().filter(s => {
      const matchStatus    = sf === 'all' || (sf === 'active' && s.isActive) || (sf === 'inactive' && !s.isActive);
      const matchDevice    = df === 'all' || (df === 'assigned' && !!s.deviceId) || (df === 'unassigned' && !s.deviceId);
      const matchTabAccess = tf === 'all' || (tf === 'enabled' && s.tabAccessEnabled) || (tf === 'disabled' && !s.tabAccessEnabled);
      return matchStatus && matchDevice && matchTabAccess;
    });
  });

  private searchTimeout: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.loadBatches();
    this.load();
  }

  loadBatches(): void {
    this.batchSvc.listBatches().subscribe({
      next: (res) => { if (res.success && res.data) this.batches.set(res.data.batches); },
    });
  }

  load(): void {
    this.loading.set(true);
    const filters: Record<string, unknown> = {
      page:  this.page(),
      limit: this.limit(),
    };
    if (this.search())      filters['search']  = this.search();
    if (this.batchFilter()) filters['batchId'] = this.batchFilter();

    this.studentSvc.listStudents(filters).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.students.set(res.data.students);
          this.total.set(res.data.total);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  // ── Search with debounce ──────────────────────────────────────────────────
  onSearchChange(val: string): void {
    this.search.set(val);
    if (this.searchTimeout) clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => {
      this.page.set(1);
      this.load();
    }, 400);
  }

  onBatchChange(val: string): void {
    this.batchFilter.set(val);
    this.page.set(1);
    this.load();
  }

  // ── Pagination ────────────────────────────────────────────────────────────
  goToPage(p: number): void {
    if (p < 1 || p > this.totalPages()) return;
    this.page.set(p);
    this.load();
  }

  onLimitChange(val: number): void {
    this.limit.set(val);
    this.page.set(1);
    this.load();
  }

  // ── Sync ──────────────────────────────────────────────────────────────────
  async sync(): Promise<void> {
    const confirmed = await this.confirmSvc.confirm({
      title:        'Sync Students',
      message:      this.batchFilter()
        ? `Sync students from IMS for the selected batch?`
        : 'Sync all students from IMS? This will upsert all student and batch records.',
      confirmLabel: 'Sync',
      type:         'primary',
    }).toPromise();

    if (!confirmed) return;

    this.runSync(false);
  }

  private runSync(confirmLargeChange: boolean): void {
    this.syncing.set(true);
    this.studentSvc.syncStudents(this.batchFilter() || undefined, confirmLargeChange).subscribe({
      next: (res) => {
        this.toast.success(`Synced: ${res.data?.studentsUpserted ?? 0} students, ${res.data?.batchesUpserted ?? 0} batches`);
        this.syncing.set(false);
        this.page.set(1);
        this.load();
        this.loadBatches();
      },
      error: (e) => {
        this.syncing.set(false);
        if (e.error?.code !== 'LARGE_CHANGE') {
          this.toast.error(e.error?.message || 'Sync failed — check IMS connection');
          return;
        }
        this.confirmSvc.confirm({
          title:        'Many students would be deactivated',
          message:      `${e.error.message} Continue only if this is expected, for example at the end of a school year.`,
          confirmLabel: 'Deactivate them',
          type:         'danger',
        }).subscribe((ok) => { if (ok) this.runSync(true); });
      },
    });
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  batchName(batchId: string): string {
    return this.batches().find(b => b.batchId === batchId)?.batchName ?? batchId;
  }

  showingFrom = computed(() => ((this.page() - 1) * this.limit()) + 1);
  showingTo   = computed(() => Math.min(this.page() * this.limit(), this.total()));
}