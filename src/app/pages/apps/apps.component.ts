import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PagerComponent } from '../../shared/components/pager.component';
import { paged } from '../../shared/paged';
import { AppCatalogService, CatalogApp } from '../../core/services/appCatelog.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { AuthService } from '../../core/services/auth.service';
import { BatchService } from '../../core/services/batch.service';
import { Batch } from '../../core/models';

@Component({
  selector: 'app-apps',
  standalone: true,
  imports: [CommonModule, FormsModule, PagerComponent],
  templateUrl: './apps.component.html',
  styleUrl: './apps.component.scss',
})
export class AppsComponent implements OnInit {
  catalog    = inject(AppCatalogService);
  toast      = inject(ToastService);
  confirmSvc = inject(ConfirmService);
  private batchSvc = inject(BatchService);
  isAdmin    = inject(AuthService).isAdmin();

  loading    = signal(true);
  saving     = signal(false);
  search     = signal('');
  showForm   = signal(false);
  editingId  = signal<string | null>(null);

  formName    = '';
  formPackage = '';
  formUrl     = '';
  formError   = signal('');

  busy        = signal<string | null>(null);
  refreshing  = signal<CatalogApp | null>(null);
  batches     = signal<Batch[]>([]);
  refreshAll  = false;
  refreshBatches: string[] = [];

  filtered = computed(() => {
    const s = this.search().toLowerCase();
    if (!s) return this.catalog.apps();
    return this.catalog.apps().filter(a =>
      a.appName.toLowerCase().includes(s) ||
      a.packageName.toLowerCase().includes(s)
    );
  });
  pager = paged(() => this.filtered());

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.catalog.list().subscribe({
      next:  () => this.loading.set(false),
      error: () => { this.toast.error('Failed to load apps'); this.loading.set(false); }
    });
  }

  openAdd(): void {
    this.editingId.set(null);
    this.formName = ''; this.formPackage = ''; this.formUrl = '';
    this.formError.set('');
    this.showForm.set(true);
  }

  openEdit(app: CatalogApp): void {
    this.editingId.set(app.appId);
    this.formName    = app.appName;
    this.formPackage = app.packageName;
    this.formUrl     = app.appUrl;
    this.formError.set('');
    this.showForm.set(true);
  }

  cancelForm(): void {
    this.showForm.set(false);
    this.editingId.set(null);
    this.formError.set('');
  }

  save(): void {
    if (!this.formName.trim())    { this.formError.set('App name is required'); return; }
    if (!this.formPackage.trim()) { this.formError.set('Package name is required'); return; }

    const pkgRegex = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;
    if (!pkgRegex.test(this.formPackage.trim())) {
      this.formError.set('Invalid package name (e.g. com.example.app)');
      return;
    }

    this.saving.set(true);
    const body = { appName: this.formName.trim(), packageName: this.formPackage.trim(), appUrl: this.formUrl.trim() };

    const op = this.editingId()
      ? this.catalog.update(this.editingId()!, body)
      : this.catalog.create(body);

    op.subscribe({
      next: (res) => {
        if (res.success) {
          this.toast.success(this.editingId() ? 'App updated' : 'App added to catalog');
          this.cancelForm();
        } else {
          this.formError.set(res.message || 'Save failed');
        }
        this.saving.set(false);
      },
      error: (e) => {
        this.formError.set(e.error?.message || 'Save failed');
        this.saving.set(false);
      }
    });
  }

  /** ready: tablets install it. unchecked: they wait. preinstalled: nothing to install */
  fileState(app: CatalogApp): 'ready' | 'unchecked' | 'preinstalled' {
    return !app.appUrl ? 'preinstalled' : app.sha256 ? 'ready' : 'unchecked';
  }

  checkFile(app: CatalogApp, acceptNewSigner = false): void {
    this.busy.set(app.appId);
    this.catalog.check(app.appId, acceptNewSigner).subscribe({
      next: () => { this.busy.set(null); this.toast.success(`${app.appName}: file checked. Tablets install it now.`); },
      error: async (e) => {
        this.busy.set(null);
        if (e.status !== 409) { this.toast.error(e.error?.message || 'The file could not be checked'); return; }
        const sure = await this.confirmSvc.confirm({
          title: 'Different signing key',
          message: `The new file of ${app.appName} is signed with a different key than before. Android will not update the app where it is installed. Continue only if you know why the key changed.`,
          confirmLabel: 'Accept new key', type: 'danger'
        }).toPromise();
        if (sure) this.checkFile(app, true);
      }
    });
  }

  setOption(app: CatalogApp, option: 'clearOnUpdate' | 'examApp'): void {
    this.busy.set(app.appId);
    this.catalog.setOptions(app.appId, { [option]: !app[option] }).subscribe({
      next: () => { this.busy.set(null); this.toast.success(`${app.appName} updated`); },
      error: (e) => { this.busy.set(null); this.load(); this.toast.error(e.error?.message || 'Failed'); }
    });
  }

  openRefresh(app: CatalogApp): void {
    this.refreshAll = false;
    this.refreshBatches = [];
    this.refreshing.set(app);
    if (!this.batches().length) this.batchSvc.listBatches().subscribe({ next: (res) => this.batches.set(res.data?.batches ?? []) });
  }

  toggleBatch(id: string): void {
    this.refreshBatches = this.refreshBatches.includes(id) ? this.refreshBatches.filter(b => b !== id) : [...this.refreshBatches, id];
  }

  sendRefresh(): void {
    const app = this.refreshing();
    if (!app || (!this.refreshAll && !this.refreshBatches.length)) return;
    this.busy.set(app.appId);
    this.catalog.refresh(app.packageName, this.refreshAll ? 'all' : this.refreshBatches).subscribe({
      next: () => { this.busy.set(null); this.refreshing.set(null); this.toast.success(`${app.appName} is being refreshed. Tablets that are off do it when they are online again.`); },
      error: (e) => { this.busy.set(null); this.toast.error(e.error?.message || 'Failed'); }
    });
  }

  async deleteApp(app: CatalogApp): Promise<void> {
    const confirmed = await this.confirmSvc.confirm({
      title:        'Remove App',
      message:      `Remove "${app.appName}" (${app.packageName}) from catalog?`,
      confirmLabel: 'Remove',
      type:         'danger'
    }).toPromise();

    if (!confirmed) return;

    this.catalog.delete(app.appId).subscribe({
      next:  (res) => { if (res.success) this.toast.success('App removed'); else this.toast.error('Failed'); },
      error: () => this.toast.error('Failed to remove app')
    });
  }
}