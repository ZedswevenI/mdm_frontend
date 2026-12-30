import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, SpinnerComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  code = '';
  /** The password was right; now the code from the phone. */
  codeNeeded = signal(false);
  showPass = signal(false);
  loading = signal(false);
  error = signal('');

  submit(): void {
    if (this.loading() || !this.email || !this.password || (this.codeNeeded() && !this.code.trim())) return;
    this.loading.set(true);
    this.error.set('');

    this.auth.login({ email: this.email, password: this.password, ...(this.codeNeeded() && { code: this.code.trim() }) }).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.data?.codeNeeded) { this.codeNeeded.set(true); setTimeout(() => document.getElementById('login-code')?.focus()); }
        else if (res.success) this.router.navigate([res.data?.codeSetupNeeded ? '/settings' : '/dashboard']);
        else this.error.set(res.message || 'Login failed');
      },
      error: (e) => {
        this.loading.set(false);
        this.code = '';
        this.error.set(e.error?.message || 'Invalid email or password');
      },
    });
  }

  startAgain(): void {
    this.codeNeeded.set(false);
    this.code = this.password = '';
    this.error.set('');
  }
}
