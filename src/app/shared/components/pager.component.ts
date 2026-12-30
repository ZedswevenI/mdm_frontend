import { Component, computed, input, output } from '@angular/core';

/** Page numbers under a long list. Hidden while everything fits on one page. */
@Component({
  selector: 'app-pager',
  standalone: true,
  template: `
    @if (pages() > 1) {
    <nav class="d-flex flex-wrap align-items-center gap-2 mt-3" aria-label="Pages">
      <span class="text-muted me-auto" style="font-size: 0.875rem;">{{ (page() - 1) * size() + 1 }}–{{ last() }} of {{ total() }}</span>
      <button type="button" class="btn btn-outline-secondary btn-sm" aria-label="Previous page" [disabled]="page() === 1" (click)="pageChange.emit(page() - 1)"><i class="bi bi-chevron-left"></i></button>
      @for (p of shown(); track p) {
      <button type="button" class="btn btn-sm" [class]="p === page() ? 'btn-primary' : 'btn-outline-secondary'" [attr.aria-current]="p === page() ? 'page' : null" (click)="pageChange.emit(p)">{{ p }}</button>
      }
      <button type="button" class="btn btn-outline-secondary btn-sm" aria-label="Next page" [disabled]="page() === pages()" (click)="pageChange.emit(page() + 1)"><i class="bi bi-chevron-right"></i></button>
    </nav>
    }`
})
export class PagerComponent {
  readonly page = input.required<number>();
  readonly size = input.required<number>();
  readonly total = input.required<number>();
  readonly pageChange = output<number>();
  pages = computed(() => Math.ceil(this.total() / this.size()));
  last = computed(() => Math.min(this.page() * this.size(), this.total()));
  shown = computed(() => {
    const from = Math.max(1, Math.min(this.page() - 2, this.pages() - 4));
    return Array.from({ length: Math.min(5, this.pages()) }, (_, i) => from + i);
  });
}
