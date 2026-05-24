import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

export interface ConfirmDialogData { message: string; confirmLabel?: string; }

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div class="dialog-wrap">
      <div class="dialog-header">
        <mat-icon class="warn-icon">warning</mat-icon>
        <h2>Confirm Action</h2>
      </div>
      <p class="dialog-msg">{{ data.message }}</p>
      <div class="dialog-actions">
        <button mat-stroked-button (click)="ref.close(false)">Cancel</button>
        <button mat-flat-button color="warn" (click)="ref.close(true)">{{ data.confirmLabel || 'Confirm' }}</button>
      </div>
    </div>
  `,
  styles: [`
    .dialog-wrap { padding: 24px; max-width: 380px; }
    .dialog-header { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; h2 { font-size: 16px; font-weight: 600; margin: 0; } }
    .warn-icon { color: var(--danger); font-size: 22px; }
    .dialog-msg { color: var(--text-secondary); font-size: 14px; line-height: 1.6; margin-bottom: 24px; }
    .dialog-actions { display: flex; gap: 10px; justify-content: flex-end; }
  `],
})
export class ConfirmDialogComponent {
  data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
  ref  = inject(MatDialogRef<ConfirmDialogComponent>);
}
