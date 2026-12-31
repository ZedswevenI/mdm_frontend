import { Component, OnInit, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PagerComponent } from '../../shared/components/pager.component';
import { paged } from '../../shared/paged';
import { BatchService } from '../../core/services/batch.service';
import { StudentService } from '../../core/services/student.service';
import { PolicyService } from '../../core/services/policy.service';
import { DeviceService } from '../../core/services/device.service';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { ClassAction, OverviewService, describe } from '../../core/services/overview.service';
import { Batch, Student, PolicyGroup, Device } from '../../core/models';

@Component({
  selector: 'app-batches',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, PagerComponent],
  templateUrl: './batches.component.html',
  styleUrl: './batches.component.scss',
})
export class BatchesComponent implements OnInit {
  private batchSvc   = inject(BatchService);
  private studentSvc = inject(StudentService);
  private policySvc  = inject(PolicyService);
  private deviceSvc  = inject(DeviceService);
  private overview   = inject(OverviewService);
  private confirm    = inject(ConfirmService);
  private toast      = inject(ToastService);
  private router     = inject(Router);
  readonly isAdmin   = inject(AuthService).isAdmin();

  // ── Something for the whole class ─────────────────────────────────────────
  classMessage = '';
  sending = signal(false);

  act(action: ClassAction): void {
    const batch = this.activeBatch();
    if (!batch || this.sending()) return;
    const name = batch.batchName;
    const ask: Record<ClassAction, [string, string]> = {
      LOCK: ['Lock class', `Lock all tablets of ${name}? The students cannot use them until you unlock the class.`],
      UNLOCK: ['Unlock class', `Unlock all tablets of ${name}? Also tablets that were locked one by one are opened.`],
      LOCK_SCREEN: ['Screens off', `Switch off the screens of all tablets of ${name}? The students can switch them on again.`],
      MESSAGE: ['Send message', `Show this message on all tablets of ${name}? “${this.classMessage.trim()}”`],
    };
    const [title, message] = ask[action];
    this.confirm.confirm({ title, message, confirmLabel: title, type: action === 'LOCK' ? 'danger' : 'warning' }).subscribe((yes) => {
      if (!yes) return;
      this.sending.set(true);
      this.overview.classAction(batch.batchId, action, action === 'MESSAGE' ? this.classMessage.trim() : undefined).subscribe({
        next: (r) => { this.sending.set(false); if (action === 'MESSAGE') this.classMessage = ''; this.toast.success(r.data ? describe(r.data) : 'Sent'); this.loadDevices(); },
        error: (e) => { this.sending.set(false); this.toast.error(e.error?.message || 'Could not be sent'); },
      });
    });
  }

  // ── Data ──────────────────────────────────────────────────────────────────
  batches  = signal<Batch[]>([]);
  students = signal<Student[]>([]);
  policies = signal<PolicyGroup[]>([]);
  devices  = signal<Device[]>([]);

  // ── Loading ────────────────────────────────────────────────────────────────
  loadingBatches  = signal(true);
  loadingStudents = signal(true);
  loadingPolicies = signal(true);
  loadingDevices  = signal(true);

  loading = computed(() =>
    this.loadingBatches() || this.loadingStudents() ||
    this.loadingPolicies() || this.loadingDevices()
  );

  // ── Filters ────────────────────────────────────────────────────────────────
  batchSearch  = signal('');
  statusFilter = signal<'all' | 'active' | 'inactive'>('all');

  // ── Slide-over panel ──────────────────────────────────────────────────────
  activeBatch   = signal<Batch | null>(null);
  panelSearch   = signal('');
  panelOpen     = signal(false);

  // ── Remap student modal ───────────────────────────────────────────────────
  remapStudent       = signal<Student | null>(null);
  remapTargetBatchId = signal('');
  remapping          = signal(false);
  remapTargetBatches = computed(() => {
    const currentId = this.activeBatch()?.batchId;
    return this.batches().filter(b => b.isActive && b.batchId !== currentId);
  });

  // ── Global stats ──────────────────────────────────────────────────────────
  totalBatches       = computed(() => this.batches().length);
  activeBatchesCount = computed(() => this.batches().filter(b => b.isActive).length);
  totalStudents      = computed(() => this.students().length);
  studentsWithDevice = computed(() => this.students().filter(s => s.deviceId).length);

  // ── Filtered batch list ────────────────────────────────────────────────────
  filteredBatches = computed(() => {
    const s  = this.batchSearch().toLowerCase();
    const sf = this.statusFilter();
    return this.batches().filter(b => {
      const matchSearch = !s || b.batchName.toLowerCase().includes(s);
      const matchStatus = sf === 'all' ||
        (sf === 'active' && b.isActive) ||
        (sf === 'inactive' && !b.isActive);
      return matchSearch && matchStatus;
    });
  });
  pager = paged(() => this.filteredBatches(), 24);

  // ── Panel students ────────────────────────────────────────────────────────
  panelStudents = computed(() => {
    const b = this.activeBatch();
    if (!b) return [];
    return this.students().filter(s => s.batchId === b.batchId);
  });

  panelFilteredStudents = computed(() => {
    const s = this.panelSearch().toLowerCase();
    if (!s) return this.panelStudents();
    return this.panelStudents().filter(st =>
      st.name.toLowerCase().includes(s) ||
      st.enrollmentNumber.toLowerCase().includes(s)
    );
  });
  panelPager = paged(() => this.panelFilteredStudents(), 25);

  panelPolicy = computed(() => {
    const b = this.activeBatch();
    if (!b) return null;
    return this.policies().find(p =>
      p.batches.includes(b.batchId) && p.isActive
    ) ?? null;
  });

  ngOnInit(): void { this.loadAll(); }

  loadAll(): void {
    this.loadBatches();
    this.loadStudents();
    this.loadPolicies();
    this.loadDevices();
  }

  loadBatches(): void {
    this.loadingBatches.set(true);
    this.batchSvc.listBatches().subscribe({
      next: (res) => {
        if (res.success && res.data) this.batches.set(res.data.batches);
        this.loadingBatches.set(false);
      },
      error: () => this.loadingBatches.set(false),
    });
  }

  loadStudents(): void {
    this.loadingStudents.set(true);
    this.studentSvc.listStudents({ limit: 5000 }).subscribe({
      next: (res) => {
        if (res.success && res.data) this.students.set(res.data.students);
        this.loadingStudents.set(false);
      },
      error: () => this.loadingStudents.set(false),
    });
  }

  loadPolicies(): void {
    this.loadingPolicies.set(true);
    this.policySvc.listPolicies().subscribe({
      next: (res) => {
        if (res.success && res.data) this.policies.set(res.data.policies);
        this.loadingPolicies.set(false);
      },
      error: () => this.loadingPolicies.set(false),
    });
  }

  loadDevices(): void {
    this.loadingDevices.set(true);
    this.deviceSvc.getDevices().subscribe({
      next: (res) => {
        if (res.success && res.data) this.devices.set(res.data.devices);
        this.loadingDevices.set(false);
      },
      error: () => this.loadingDevices.set(false),
    });
  }

  // ── Panel open/close ──────────────────────────────────────────────────────
  openPanel(batch: Batch): void {
    this.activeBatch.set(batch);
    this.panelPager.goTo(1);
    this.panelSearch.set('');
    this.panelOpen.set(true);
  }

  closePanel(): void {
    this.panelOpen.set(false);
    setTimeout(() => {
      this.activeBatch.set(null);
      this.panelSearch.set('');
    }, 280); // wait for slide-out animation
  }

  isActive(batchId: string): boolean {
    return this.activeBatch()?.batchId === batchId && this.panelOpen();
  }

  openStudent(studentId: string): void {
    this.closePanel();
    this.router.navigate(['/students', studentId]);
  }

  openRemapModal(student: Student, event: Event): void {
    event.stopPropagation();
    this.remapStudent.set(student);
    this.remapTargetBatchId.set('');
  }

  closeRemapModal(): void {
    if (this.remapping()) return;
    this.remapStudent.set(null);
    this.remapTargetBatchId.set('');
  }

  confirmRemap(): void {
    const student = this.remapStudent();
    const targetBatchId = this.remapTargetBatchId();
    if (!student || !targetBatchId || this.remapping()) return;

    this.remapping.set(true);
    this.studentSvc.remapBatch(student.studentId, targetBatchId).subscribe({
      next: (res) => {
        this.remapping.set(false);
        if (res.success) {
          this.students.update(list =>
            list.map(s => s.studentId === student.studentId ? { ...s, batchId: targetBatchId } : s)
          );
          const targetName = res.data?.batchName || this.batches().find(b => b.batchId === targetBatchId)?.batchName || 'new batch';
          this.toast.success(`${student.name} remapped to ${targetName}`);
          this.remapStudent.set(null);
          this.remapTargetBatchId.set('');
        } else {
          this.toast.error(res.message || 'Failed to remap student');
        }
      },
      error: (e) => {
        this.remapping.set(false);
        this.toast.error(e.error?.message || 'Failed to remap student');
      },
    });
  }

  // ── Per-batch helpers ─────────────────────────────────────────────────────
  private byBatch = computed(() => {
    const map = new Map<string, Student[]>();
    for (const s of this.students()) map.set(s.batchId, [...(map.get(s.batchId) ?? []), s]);
    return map;
  });
  private deviceById = computed(() => new Map(this.devices().map(d => [d.deviceId, d])));

  studentsInBatch(batchId: string): Student[] {
    return this.byBatch().get(batchId) ?? [];
  }

  policyForBatch(batchId: string): PolicyGroup | null {
    return this.policies().find(p =>
      p.batches.includes(batchId) && p.isActive
    ) ?? null;
  }

  deviceForStudent(student: Student): Device | null {
    if (!student.deviceId) return null;
    return this.deviceById().get(student.deviceId) ?? null;
  }

  assignedCount(batchId: string): number {
    return this.studentsInBatch(batchId).filter(s => s.deviceId).length;
  }

  onlineCount(batchId: string): number {
    return this.studentsInBatch(batchId).filter(s => {
      if (!s.deviceId) return false;
      return this.deviceById().get(s.deviceId)?.connected ?? false;
    }).length;
  }

  tabEnabledCount(batchId: string): number {
    return this.studentsInBatch(batchId).filter(s => s.tabAccessEnabled).length;
  }

  activeStudentCount(batchId: string): number {
    return this.studentsInBatch(batchId).filter(s => s.isActive).length;
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  avatarColor(name: string): string {
    const colors = [
      '#1d4ed8','#059669','#d97706','#dc2626',
      '#7c3aed','#0891b2','#be185d','#16a34a',
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  }

  batteryColor(level: number | null): string {
    if (level === null) return 'var(--text-muted)';
    if (level >= 50) return 'var(--success)';
    if (level >= 20) return 'var(--warning)';
    return 'var(--danger)';
  }
}