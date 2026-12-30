import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StaffLogEntry, StaffLogService } from '../../core/services/staff-log.service';
import { UserService } from '../../core/services/user.service';
import { MdmUser } from '../../core/models';

const ACTIONS: Record<string, string> = {
  LOGIN: 'Login', PASSWORD_CHANGED: 'Changed own password', LOGIN_CODE_ON: 'Switched login codes on', LOGIN_CODE_OFF: 'Switched login codes off',
  LOGIN_CODE_RESET: 'Reset login codes', USER_CREATED: 'Created a user', USER_CHANGED: 'Changed a user', USER_ACCESS_CHANGED: 'Changed a user’s access',
  COMMAND_SENT: 'Sent a command', COMMAND_SENT_TO_MANY: 'Sent a command to all tablets', TABLET_DELETED: 'Deleted a tablet', STUDENTS_SYNCED: 'Synced students',
  TABLET_ASSIGNED: 'Assigned a tablet', TABLET_TAKEN_BACK: 'Took a tablet back', TABLET_ACCESS_CHANGED: 'Changed tablet access', POLICY_CREATED: 'Created a policy',
  POLICY_CHANGED: 'Changed a policy', POLICY_ASSIGNED: 'Assigned a policy to classes', POLICY_APPLIED: 'Applied a policy', POLICY_COPIED: 'Copied a policy',
  APP_ADDED: 'Added an app', APP_CHANGED: 'Changed an app', APP_REMOVED: 'Removed an app', APP_DATA_REFRESHED: 'Refreshed app data', APP_OPTIONS_CHANGED: 'Changed app options',
  APP_CHECKED: 'Checked an app file', WALLPAPER_UPLOADED: 'Uploaded a wallpaper', WALLPAPER_DELETED: 'Deleted a wallpaper', ENROLMENT_CODE_CREATED: 'Created an enrolment code',
  ENROLMENT_CODES_WITHDRAWN: 'Withdrew all enrolment codes', STAFF_CODE_CREATED: 'Created a staff code', EXAM_CREATED: 'Created an exam', EXAM_CANCELLED: 'Cancelled an exam',
  CLASS_ACTION: 'Did something for a whole class',
};
const LABELS: Record<string, string> = {
  deviceId: 'Tablet', studentId: 'Student', policyId: 'Policy', userId: 'User', batchId: 'Class', type: 'Command', action: 'Action', purpose: 'For', reason: 'Reason', name: 'Name', title: 'Title',
  full_name: 'Name', email: 'Email', role: 'Role', isActive: 'Active', tabAccessEnabled: 'Access', appName: 'App', packageName: 'App', batches: 'Classes', maxUses: 'Tablets', hours: 'Hours',
  allTablets: 'All tablets', clearOnUpdate: 'Clean after update', examApp: 'Exam app', filename: 'File',
};
const LIMIT = 50;

/** What staff did in the dashboard. It can be read here, but not changed. */
@Component({ selector: 'app-staff-log', standalone: true, imports: [DatePipe, FormsModule], templateUrl: './staff-log.component.html' })
export class StaffLogComponent implements OnInit {
  private log = inject(StaffLogService);
  private userSvc = inject(UserService);

  readonly actions = Object.entries(ACTIONS).sort((a, b) => a[1].localeCompare(b[1]));
  users = signal<MdmUser[]>([]);
  entries = signal<StaffLogEntry[]>([]);
  names = signal<Record<string, string>>({});
  total = signal(0);
  page = signal(1);
  pages = computed(() => Math.max(1, Math.ceil(this.total() / LIMIT)));
  loading = signal(true);
  error = signal('');
  userId = '';
  action = '';
  result = '';
  from = '';
  to = '';

  ngOnInit(): void {
    this.userSvc.listUsers().subscribe({ next: (r) => this.users.set(r.data?.users ?? []) });
    this.load();
  }

  load(page = 1): void {
    this.loading.set(true);
    this.error.set('');
    // Whole days in the reader's own time zone
    const day = (text: string, end: boolean) => new Date(`${text}T${end ? '23:59:59.999' : '00:00:00'}`).toISOString();
    this.log.list({
      page, limit: LIMIT, ...(this.userId && { userId: this.userId }), ...(this.action && { action: this.action }), ...(this.result && { result: this.result }),
      ...(this.from && { from: day(this.from, false) }), ...(this.to && { to: day(this.to, true) }),
    }).subscribe({
      next: (r) => {
        this.entries.set(r.data?.entries ?? []);
        this.names.set(r.data?.names ?? {});
        this.total.set(r.data?.total ?? 0);
        this.page.set(page);
        this.loading.set(false);
      },
      error: (e) => { this.error.set(e.error?.message || 'The staff log could not be loaded'); this.loading.set(false); },
    });
  }

  title(action: string): string { return ACTIONS[action] ?? action; }

  details(e: StaffLogEntry): string {
    const value = (v: string | number | boolean) => (typeof v === 'boolean' ? (v ? 'yes' : 'no') : this.names()[v] ?? v);
    return Object.entries(e.details ?? {}).filter(([k]) => LABELS[k]).map(([k, v]) => `${LABELS[k]}: ${value(v)}`).join(' · ');
  }
}
