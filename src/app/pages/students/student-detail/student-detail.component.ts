import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { StudentService } from '../../../core/services/student.service';
import { DeviceService } from '../../../core/services/device.service';
import { Student, Device, StudentViewData } from '../../../core/models';

@Component({
  selector: 'app-student-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, MatIconModule, MatButtonModule,
    MatProgressSpinnerModule, MatSnackBarModule, MatFormFieldModule, MatSelectModule],
  templateUrl: './student-detail.component.html',
  styleUrl: './student-detail.component.scss',
})
export class StudentDetailComponent implements OnInit {
  private route          = inject(ActivatedRoute);
  private studentService = inject(StudentService);
  private deviceService  = inject(DeviceService);
  private snackBar       = inject(MatSnackBar);

  student        = signal<Student | null>(null);
  device         = signal<Device | null>(null);
  loading        = signal(true);
  allDevices     = signal<Device[]>([]);
  selectedDevice = '';
  assigning      = signal(false);

  get studentId(): string { return this.route.snapshot.paramMap.get('studentId') ?? ''; }

  ngOnInit(): void { this.load(); this.loadDevices(); }

  load(): void {
    this.loading.set(true);
    this.studentService.viewStudent(this.studentId).subscribe({
      next: (res) => {
        if (res.success && res.data) { this.student.set(res.data.student); this.device.set(res.data.device); }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  loadDevices(): void {
    this.deviceService.getDevices().subscribe({
      next: (res) => { if (res.success && res.data) this.allDevices.set(res.data.devices); },
      error: () => {},
    });
  }

  assignDevice(): void {
    if (!this.selectedDevice) return;
    this.assigning.set(true);
    this.studentService.assignDevice(this.studentId, this.selectedDevice).subscribe({
      next: (res) => {
        this.snackBar.open(res.success ? 'Device assigned!' : (res.message || 'Failed'), 'OK', { duration: 3000 });
        this.assigning.set(false);
        this.load();
      },
      error: (e) => { this.snackBar.open(e.error?.message || 'Failed', 'OK', { duration: 3000 }); this.assigning.set(false); },
    });
  }

  infoRows(): { label: string; value: string }[] {
    const s = this.student();
    if (!s) return [];
    return [
      { label: 'Name', value: s.name },
      { label: 'Enrollment No.', value: s.enrollmentNumber },
      { label: 'Email', value: s.email ?? '—' },
      { label: 'Phone', value: s.phone ?? '—' },
      { label: 'Batch', value: s.batchId },
      { label: 'Tab Access', value: s.tabAccessEnabled ? 'Enabled' : 'Disabled' },
      { label: 'Status', value: s.isActive ? 'Active' : 'Inactive' },
      { label: 'Last Synced', value: s.lastSyncedAt ? new Date(s.lastSyncedAt).toLocaleString() : '—' },
    ];
  }
}
