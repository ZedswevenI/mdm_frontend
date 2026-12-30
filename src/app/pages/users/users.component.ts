import { Component, OnInit, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PagerComponent } from '../../shared/components/pager.component';
import { paged } from '../../shared/paged';
import { UserService } from '../../core/services/user.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { AuthService } from '../../core/services/auth.service';
import { MdmUser } from '../../core/models';

/** A different first password for every user. Letters and digits that are easy to confuse are left out. */
const newPassword = (): string => {
  const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const random = crypto.getRandomValues(new Uint32Array(14));
  return Array.from(random, (n) => chars[n % chars.length]).join('');
};

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule, PagerComponent],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent implements OnInit {
  private userSvc    = inject(UserService);
  private toast      = inject(ToastService);
  private confirmSvc = inject(ConfirmService);
  readonly ownId     = inject(AuthService).currentUser()?.userId;

  users      = signal<MdmUser[]>([]);
  loading    = signal(true);
  saving     = signal(false);
  showModal  = signal(false);
  editingUser = signal<MdmUser | null>(null);

  // Filters
  search       = signal('');
  roleFilter   = signal<'all' | 'admin' | 'operator'>('all');
  statusFilter = signal<'all' | 'active' | 'inactive'>('all');

  // Form fields
  formName  = '';
  formEmail = '';
  formPhone = '';
  formRole  = 'operator';
  formError = signal('');

  // Stats
  activeCount   = computed(() => this.users().filter(u => u.isActive).length);
  adminCount    = computed(() => this.users().filter(u => u.role === 'admin').length);
  operatorCount = computed(() => this.users().filter(u => u.role === 'operator').length);

  filtered = computed(() => {
    const s  = this.search().toLowerCase();
    const rf = this.roleFilter();
    const sf = this.statusFilter();
    return this.users().filter(u => {
      const matchSearch = !s ||
        u.full_name.toLowerCase().includes(s) ||
        u.email.toLowerCase().includes(s) ||
        u.phone.toLowerCase().includes(s);
      const matchRole   = rf === 'all' || u.role === rf;
      const matchStatus = sf === 'all' ||
        (sf === 'active' && u.isActive) ||
        (sf === 'inactive' && !u.isActive);
      return matchSearch && matchRole && matchStatus;
    });
  });
  pager = paged(() => this.filtered());

  get isEdit(): boolean { return !!this.editingUser(); }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.userSvc.listUsers().subscribe({
      next: (res) => {
        if (res.success && res.data) this.users.set(res.data.users);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  // ── Modal ─────────────────────────────────────────────────────────────────
  openCreate(): void {
    this.editingUser.set(null);
    this.formName  = '';
    this.formEmail = '';
    this.formPhone = '';
    this.formRole  = 'operator';
    this.formError.set('');
    this.showModal.set(true);
  }

  openEdit(user: MdmUser): void {
    this.editingUser.set(user);
    this.formName  = user.full_name;
    this.formEmail = user.email;
    this.formPhone = user.phone;
    this.formRole  = user.role;
    this.formError.set('');
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.editingUser.set(null);
    this.formError.set('');
  }

  // ── Save ──────────────────────────────────────────────────────────────────
  save(): void {
    if (!this.formName.trim())  { this.formError.set('Full name is required'); return; }
    if (!this.formEmail.trim()) { this.formError.set('Email is required'); return; }
    if (!this.formPhone.trim()) { this.formError.set('Phone number is required'); return; }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.formEmail.trim())) {
      this.formError.set('Enter a valid email address');
      return;
    }

    if (!/^\d{10}$/.test(this.formPhone.trim())) {
      this.formError.set('Phone must be exactly 10 digits');
      return;
    }

    this.saving.set(true);

    if (this.isEdit) {
      this.userSvc.updateUser({
        userId:    this.editingUser()!.userId,
        full_name: this.formName.trim(),
        email:     this.formEmail.trim(),
        phone:     this.formPhone.trim(),
        role:      this.formRole,
      }).subscribe({
        next: (res) => {
          if (res.success) {
            this.toast.success('User updated successfully');
            this.closeModal();
            this.load();
          } else {
            this.formError.set(res.message || 'Update failed');
          }
          this.saving.set(false);
        },
        error: (e) => {
          this.formError.set(e.error?.message || 'Update failed');
          this.saving.set(false);
        },
      });
    } else {
      const password = newPassword();
      this.userSvc.createUser({
        full_name: this.formName.trim(),
        email:     this.formEmail.trim(),
        phone:     this.formPhone.trim(),
        password,
        role:      this.formRole,
      }).subscribe({
        next: (res) => {
          if (res.success) {
            this.confirmSvc.confirm({
              title:        'User created',
              message:      `First password for ${this.formEmail.trim()}: ${password}  —  shown only once. Ask them to change it under Settings.`,
              confirmLabel: 'I have noted it',
              cancelLabel:  'Close',
              type:         'primary',
            });
            this.closeModal();
            this.load();
          } else {
            this.formError.set(res.message || 'Create failed');
          }
          this.saving.set(false);
        },
        error: (e) => {
          this.formError.set(e.error?.message || 'Create failed');
          this.saving.set(false);
        },
      });
    }
  }

  async resetLoginCodes(user: MdmUser): Promise<void> {
    const confirmed = await this.confirmSvc.confirm({
      title:        'Reset login codes',
      message:      `Only do this if you are sure that ${user.full_name} is asking for it, for example in person. Until a new phone is set up, the password alone is enough to sign in.`,
      confirmLabel: 'Reset codes',
      type:         'warning',
    }).toPromise();
    if (!confirmed) return;
    this.userSvc.resetLoginCodes(user.userId).subscribe({
      next: () => { this.toast.success('Login codes reset'); this.load(); },
      error: (e) => this.toast.error(e.error?.message || 'Could not reset the login codes'),
    });
  }

  // ── Toggle active ─────────────────────────────────────────────────────────
  async toggleUser(user: MdmUser): Promise<void> {
    const action = user.isActive ? 'Deactivate' : 'Activate';
    const confirmed = await this.confirmSvc.confirm({
      title:        `${action} User`,
      message:      `${action} ${user.full_name}? ${user.isActive ? 'They will lose access to the MDM system.' : 'They will regain access.'}`,
      confirmLabel: action,
      type:         user.isActive ? 'warning' : 'primary',
    }).toPromise();

    if (!confirmed) return;

    this.userSvc.toggleUser(user.userId, !user.isActive).subscribe({
      next: (res) => {
        if (res.success) {
          this.toast.success(`User ${user.isActive ? 'deactivated' : 'activated'}`);
          this.load();
        } else {
          this.toast.error(res.message || 'Failed');
        }
      },
      error: () => this.toast.error('Failed to update user'),
    });
  }

  roleBadgeClass(role: string): string {
    return role === 'admin' ? 'status-info' : 'status-muted';
  }
}