import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { BatchService } from '../../core/services/batch.service';
import { StudentService } from '../../core/services/student.service';
import { Batch } from '../../core/models';

@Component({
  selector: 'app-batches',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, MatButtonModule, MatProgressSpinnerModule, MatSnackBarModule],
  templateUrl: './batches.component.html',
  styleUrl: './batches.component.scss',
})
export class BatchesComponent implements OnInit {
  private batchService   = inject(BatchService);
  private studentService = inject(StudentService);
  private snackBar       = inject(MatSnackBar);

  batches  = signal<Batch[]>([]);
  loading  = signal(true);
  syncing  = signal(false);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.batchService.listBatches().subscribe({
      next: (res) => { if (res.success && res.data) this.batches.set(res.data.batches); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  sync(): void {
    this.syncing.set(true);
    this.studentService.syncStudents().subscribe({
      next: (res) => {
        this.snackBar.open(`Synced: ${res.data?.batchesUpserted ?? 0} batches, ${res.data?.studentsUpserted ?? 0} students`, 'OK', { duration: 3000 });
        this.syncing.set(false);
        this.load();
      },
      error: () => { this.snackBar.open('Sync failed', 'OK', { duration: 3000 }); this.syncing.set(false); },
    });
  }
}
