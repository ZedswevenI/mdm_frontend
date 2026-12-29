import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { A11yModule } from '@angular/cdk/a11y';
import { ConfirmService } from '../../../core/services/confirm.service';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, A11yModule],
  template: `
    @if (confirmSvc.activeDialog(); as dialog) {
      <div class="confirm-backdrop" cdkTrapFocus [cdkTrapFocusAutoCapture]="true" (click)="confirmSvc.resolve(false)"
        (keydown.escape)="confirmSvc.resolve(false)">
        <div class="confirm-modal-wrapper" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title"
          aria-describedby="confirm-text" (click)="$event.stopPropagation()">
          <div class="confirm-modal-header" [class]="dialog.type || 'warning'">
            <div class="header-icon-box">
              <i class="bi" [class]="getIconClass(dialog.type)"></i>
            </div>
            <h3 class="modal-title" id="confirm-title">{{ dialog.title || 'Confirm Action' }}</h3>
          </div>
          
          <div class="confirm-modal-body">
            <p id="confirm-text">{{ dialog.message }}</p>
          </div>
          
          <div class="confirm-modal-footer">
            <button 
              type="button" 
              class="btn btn-secondary-custom" 
              (click)="confirmSvc.resolve(false)">
              {{ dialog.cancelLabel || 'Cancel' }}
            </button>
            <button 
              type="button" 
              class="btn" 
              [class]="getButtonClass(dialog.type)" 
              (click)="confirmSvc.resolve(true)">
              {{ dialog.confirmLabel || 'Confirm' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .confirm-backdrop {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(17, 24, 39, 0.6);
      backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10050;
      padding: 20px;
      animation: fadeIn 0.2s ease-out;
    }

    .confirm-modal-wrapper {
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg, 16px);
      width: 100%;
      max-width: 440px;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      animation: scaleUp 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    .confirm-modal-header {
      padding: 24px 24px 16px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 12px;

      .header-icon-box {
        width: 48px;
        height: 48px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.5rem;
      }

      &.danger {
        .header-icon-box {
          background: rgba(239, 68, 68, 0.1);
          color: var(--danger, #ef4444);
        }
      }
      &.warning {
        .header-icon-box {
          background: rgba(245, 158, 11, 0.1);
          color: var(--warning, #f59e0b);
        }
      }
      &.success {
        .header-icon-box {
          background: rgba(16, 185, 129, 0.1);
          color: var(--success, #10b981);
        }
      }
      &.primary {
        .header-icon-box {
          background: rgba(29, 78, 216, 0.1);
          color: var(--accent, #1d4ed8);
        }
      }

      .modal-title {
        margin: 0;
        font-size: 1.25rem;
        font-weight: 700;
        color: var(--text-primary);
        font-family: 'DM Sans', sans-serif;
      }
    }

    .confirm-modal-body {
      padding: 0 24px 24px;
      text-align: center;
      
      p {
        margin: 0;
        font-size: 0.95rem;
        color: var(--text-secondary);
        line-height: 1.6;
        font-family: 'DM Sans', sans-serif;
      }
    }

    .confirm-modal-footer {
      padding: 16px 24px 24px;
      display: flex;
      gap: 12px;
      justify-content: center;

      button {
        flex: 1;
        padding: 10px 16px;
        font-size: 0.875rem;
        font-weight: 600;
        border-radius: var(--radius-md, 8px);
        transition: all 0.15s ease-in-out;
        font-family: 'DM Sans', sans-serif;
      }

      .btn-secondary-custom {
        background: var(--bg-raised);
        border: 1px solid var(--border);
        color: var(--text-secondary);
        
        &:hover {
          background: var(--bg-hover);
          color: var(--text-primary);
        }
      }

      .btn-danger-custom {
        background: var(--danger, #ef4444);
        border: 1px solid transparent;
        color: #ffffff;
        
        &:hover {
          filter: brightness(0.9);
        }
      }

      .btn-warning-custom {
        background: var(--warning, #f59e0b);
        border: 1px solid transparent;
        color: #ffffff;
        
        &:hover {
          filter: brightness(0.9);
        }
      }

      .btn-success-custom {
        background: var(--success, #10b981);
        border: 1px solid transparent;
        color: #ffffff;
        
        &:hover {
          filter: brightness(0.9);
        }
      }

      .btn-primary-custom {
        background: var(--accent, #1d4ed8);
        border: 1px solid transparent;
        color: #ffffff;
        
        &:hover {
          background: var(--accent-hover, #1e40af);
        }
      }
    }

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes scaleUp {
      from { transform: scale(0.95); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }
  `]
})
export class ConfirmDialogComponent {
  confirmSvc = inject(ConfirmService);

  getIconClass(type?: string): string {
    switch (type) {
      case 'danger': return 'bi-exclamation-octagon-fill';
      case 'success': return 'bi-check-circle-fill';
      case 'primary': return 'bi-info-circle-fill';
      case 'warning':
      default:
        return 'bi-exclamation-triangle-fill';
    }
  }

  getButtonClass(type?: string): string {
    switch (type) {
      case 'danger': return 'btn-danger-custom';
      case 'success': return 'btn-success-custom';
      case 'primary': return 'btn-primary-custom';
      case 'warning':
      default:
        return 'btn-warning-custom';
    }
  }
}
