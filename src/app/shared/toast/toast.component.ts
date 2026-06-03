import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="mdm-toast-container">
      @for (toast of toastSvc.toasts(); track toast.id) {
        <div class="mdm-toast">
          <i class="bi toast-{{ toast.type }}" [class]="iconClass(toast.type)"></i>
          <span>{{ toast.message }}</span>
          <button class="toast-close" (click)="toastSvc.dismiss(toast.id)">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastComponent {
  toastSvc = inject(ToastService);

  iconClass(type: string): string {
    const icons: Record<string, string> = {
      success: 'bi bi-check-circle-fill toast-success',
      danger:  'bi bi-exclamation-circle-fill toast-danger',
      warning: 'bi bi-exclamation-triangle-fill toast-warning',
      info:    'bi bi-info-circle-fill toast-info',
    };
    return icons[type] ?? 'bi bi-info-circle-fill toast-info';
  }
}
