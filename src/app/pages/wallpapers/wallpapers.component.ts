import { Component, OnInit, inject, signal, computed, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PagerComponent } from '../../shared/components/pager.component';
import { paged } from '../../shared/paged';
import { WallpaperService, WallpaperItem } from '../../core/services/wallpaper.service';
import { ToastService } from '../../core/services/toast.service';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';

const MAX_SIZE_MB   = 2;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

@Component({
  selector: 'app-wallpapers',
  standalone: true,
  imports: [CommonModule, FormsModule, PagerComponent],
  templateUrl: './wallpapers.component.html',
  styleUrl: './wallpapers.component.scss',
})
export class WallpapersComponent implements OnInit {
  private svc        = inject(WallpaperService);
  private toast      = inject(ToastService);
  private confirmSvc = inject(ConfirmService);
  isAdmin = inject(AuthService).isAdmin();

  @ViewChild('fileInput') fileInputRef!: ElementRef<HTMLInputElement>;

  loading    = signal(true);
  uploading  = signal(false);
  deleting   = signal<string | null>(null);
  search     = signal('');

  // Upload state
  selectedFile   = signal<File | null>(null);
  previewUrl     = signal<string | null>(null);
  uploadError    = signal('');

  // Preview modal
  previewWallpaper = signal<WallpaperItem | null>(null);

  readonly wallpapers = this.svc.wallpapers;

  filtered = computed(() => {
    const s = this.search().toLowerCase();
    if (!s) return this.wallpapers();
    return this.wallpapers().filter(w => w.filename.toLowerCase().includes(s));
  });
  pager = paged(() => this.filtered(), 12);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.svc.list().subscribe({
      next:  () => this.loading.set(false),
      error: () => { this.toast.error('Failed to load wallpapers'); this.loading.set(false); }
    });
  }

  // ── File selection ─────────────────────────────────────────────────────────
  triggerFileInput(): void { this.fileInputRef.nativeElement.click(); }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file  = input.files?.[0];
    if (!file) return;

    this.uploadError.set('');

    if (!ALLOWED_TYPES.includes(file.type)) {
      this.toast.error('Only JPEG, PNG and WebP pictures are possible');
      input.value = '';
      return;
    }

    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      this.toast.error(`The picture is too large. At most ${MAX_SIZE_MB} MB`);
      input.value = '';
      return;
    }

    this.selectedFile.set(file);

    // Generate preview
    const reader = new FileReader();
    reader.onload = (e) => this.previewUrl.set(e.target?.result as string);
    reader.readAsDataURL(file);

    input.value = '';
  }

  clearSelection(): void {
    this.selectedFile.set(null);
    this.previewUrl.set(null);
    this.uploadError.set('');
  }

  upload(): void {
    const file = this.selectedFile();
    if (!file) return;

    this.uploading.set(true);
    this.svc.upload(file).subscribe({
      next: (res) => {
        if (res.success) {
          this.toast.success('Wallpaper uploaded successfully');
          this.clearSelection();
        } else {
          this.toast.error(res.message || 'Upload failed');
        }
        this.uploading.set(false);
      },
      error: (e) => {
        this.toast.error(e.error?.message || 'Upload failed');
        this.uploading.set(false);
      }
    });
  }

  // ── Delete ─────────────────────────────────────────────────────────────────
  async deleteWallpaper(w: WallpaperItem): Promise<void> {
    const confirmed = await this.confirmSvc.confirm({
      title:        'Delete Wallpaper',
      message:      `Delete "${w.filename}"?`,
      confirmLabel: 'Delete',
      type:         'danger'
    }).toPromise();

    if (!confirmed) return;

    this.deleting.set(w.filename);
    this.svc.delete(w.filename).subscribe({
      next: (res) => {
        if (res.success) this.toast.success('Wallpaper deleted');
        else this.toast.error('Delete failed');
        this.deleting.set(null);
      },
      error: (e) => { this.toast.error(e.error?.message || 'Delete failed'); this.deleting.set(null); }
    });
  }

  // ── Preview modal ──────────────────────────────────────────────────────────
  openPreview(w: WallpaperItem): void  { this.previewWallpaper.set(w); }
  closePreview(): void                 { this.previewWallpaper.set(null); }

  // ── Helpers ────────────────────────────────────────────────────────────────
  formatSize(bytes: number): string {
    if (bytes < 1024)          return `${bytes} B`;
    if (bytes < 1024 * 1024)   return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  copyUrl(url: string): void {
    navigator.clipboard.writeText(url).then(() => this.toast.success('URL copied to clipboard'));
  }
}