import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

export interface ConfirmDialogData {
  message: string;
  confirmLabel?: string;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div style="padding:24px;max-width:380px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px">
        <mat-icon style="color:var(--danger);font-size:22px">warning</mat-icon>
        <h2 style="font-size:16px;font-weight:600;margin:0">Confirm Action</h2>
      </div>
      <p style="color:var(--text-secondary);font-size:14px;line-height:1.6;margin-bottom:24px">
        {{ data.message }}
      </p>
      <div style="display:flex;gap:10px;justify-content:flex-end">
        <button mat-stroked-button (click)="ref.close(false)" style="color:var(--text-secondary);border-color:var(--border)">
          Cancel
        </button>
        <button mat-flat-button color="warn" (click)="ref.close(true)">
          {{ data.confirmLabel || 'Confirm' }}
        </button>
      </div>
    </div>
  `
})
export class ConfirmDialogComponent {
  data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
  ref = inject(MatDialogRef<ConfirmDialogComponent>);
}
