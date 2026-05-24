import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { StudentService } from '../../../core/services/student.service';
import { BatchService } from '../../../core/services/batch.service';
import { Student, Batch } from '../../../core/models';

@Component({
  selector: 'app-student-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, MatIconModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatProgressSpinnerModule, MatSnackBarModule],
  templateUrl: './student-list.component.html',
  styleUrl: './student-list.component.scss',
})
export class StudentListComponent implements OnInit {
  private studentService = inject(StudentService);
  private batchService   = inject(BatchService);
  private snackBar       = inject(MatSnackBar);

  students     = signal<Student[]>([]);
  batches      = signal<Batch[]>([]);
  loading      = signal(true);
  syncing      = signal(false);
  total        = signal(0);
  search       = '';
  batchFilter  = '';
  page         = 1;
  limit        = 50;

  ngOnInit(): void { this.loadBatches(); this.loadStudents(); }

  loadBatches(): void {
    this.batchService.listBatches().subscribe({
      next: (res) => { if (res.success && res.data) this.batches.set(res.data.batches); },
      error: () => {},
    });
  }

  loadStudents(): void {
    this.loading.set(true);
    const filters: Record<string, unknown> = { page: this.page, limit: this.limit };
    if (this.search) filters['search'] = this.search;
    if (this.batchFilter) filters['batchId'] = this.batchFilter;
    this.studentService.listStudents(filters).subscribe({
      next: (res) => { if (res.success && res.data) { this.students.set(res.data.students); this.total.set(res.data.total); } this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  sync(): void {
    this.syncing.set(true);
    this.studentService.syncStudents(this.batchFilter || undefined).subscribe({
      next: (res) => {
        this.snackBar.open(`Synced: ${res.data?.studentsUpserted ?? 0} students`, 'OK', { duration: 3000 });
        this.syncing.set(false);
        this.loadStudents();
      },
      error: () => { this.snackBar.open('Sync failed', 'OK', { duration: 3000 }); this.syncing.set(false); },
    });
  }

  applyFilters(): void { this.page = 1; this.loadStudents(); }

  batchName(batchId: string): string {
    return this.batches().find(b => b.batchId === batchId)?.batchName ?? batchId;
  }
}
