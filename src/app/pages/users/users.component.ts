import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { UserService } from '../../core/services/user.service';
import { MdmUser } from '../../core/models';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatProgressSpinnerModule, MatSnackBarModule, MatDialogModule],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent implements OnInit {
  private userService = inject(UserService);
  private snackBar    = inject(MatSnackBar);

  users   = signal<MdmUser[]>([]);
  loading = signal(true);
  saving  = signal(false);
  showForm = signal(false);

  // Form
  formName = ''; formEmail = ''; formPhone = ''; formPassword = ''; formRole = 'operator';

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.userService.listUsers().subscribe({
      next: (res) => { if (res.success && res.data) this.users.set(res.data.users); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  createUser(): void {
    if (!this.formName || !this.formEmail || !this.formPhone || !this.formPassword) {
      this.snackBar.open('All fields are required', 'OK', { duration: 3000 }); return;
    }
    this.saving.set(true);
    this.userService.createUser({ full_name: this.formName, email: this.formEmail, phone: this.formPhone, password: this.formPassword, role: this.formRole }).subscribe({
      next: (res) => {
        this.snackBar.open(res.success ? 'User created!' : (res.message || 'Failed'), 'OK', { duration: 3000 });
        this.saving.set(false);
        if (res.success) { this.showForm.set(false); this.resetForm(); this.load(); }
      },
      error: (e) => { this.snackBar.open(e.error?.message || 'Failed', 'OK', { duration: 3000 }); this.saving.set(false); },
    });
  }

  toggleUser(user: MdmUser): void {
    this.userService.toggleUser(user.userId, !user.isActive).subscribe({
      next: (res) => { this.snackBar.open(res.message || 'Updated', 'OK', { duration: 2000 }); this.load(); },
      error: () => this.snackBar.open('Failed', 'OK', { duration: 2000 }),
    });
  }

  resetForm(): void { this.formName = ''; this.formEmail = ''; this.formPhone = ''; this.formPassword = ''; this.formRole = 'operator'; }
}
