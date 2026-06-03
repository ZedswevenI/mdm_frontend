import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AppCatalogService, CatalogApp } from '../../core/services/appCatelog.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';

@Component({
  selector: 'app-apps',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './apps.component.html',
  styleUrl: './apps.component.scss',
})
export class AppsComponent implements OnInit {
  catalog    = inject(AppCatalogService);
  toast      = inject(ToastService);
  confirmSvc = inject(ConfirmService);

  loading    = signal(true);
  saving     = signal(false);
  search     = signal('');
  showForm   = signal(false);
  editingId  = signal<string | null>(null);

  formName    = '';
  formPackage = '';
  formUrl     = '';
  formError   = signal('');

  filtered = computed(() => {
    const s = this.search().toLowerCase();
    if (!s) return this.catalog.apps();
    return this.catalog.apps().filter(a =>
      a.appName.toLowerCase().includes(s) ||
      a.packageName.toLowerCase().includes(s)
    );
  });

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