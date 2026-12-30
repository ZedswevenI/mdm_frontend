import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../models';

export type TroubleKind = 'rule' | 'cable' | 'install' | 'offline' | 'battery' | 'nobody';
export interface ClassProgress { batchId: string; className: string; students: number; newApp: number; oldApp: number; none: number; problems: number; online: number; }
export interface AttentionEntry { deviceId: string; tablet: string; model: string; student: string | null; enrollmentNumber: string | null; className: string | null; online: boolean; problems: { kind: TroubleKind; text: string }[]; }
export interface Overview {
  totals: { tablets: number; newApp: number; oldApp: number; online: number; free: number; attention: number; studentsWithout: number };
  classes: ClassProgress[];
  attention: AttentionEntry[];
}
export type ExamState = 'writing' | 'left' | 'finished' | 'ready' | 'not started' | 'old app' | 'no tablet';
export interface ExamRow { studentId: string; name: string; enrollmentNumber: string; className: string; deviceId: string | null; online: boolean; battery: number | null; state: ExamState; title: string | null; startedAt: string | null; completedAt: string | null; endedBy: string | null; interruptions: number; missing: string | null; }
export interface ExamMonitor { at: string; counts: Partial<Record<ExamState, number>>; rows: ExamRow[]; }
export interface Violation { studentId: string; name: string; enrollmentNumber: string; className: string; type: string; app: string; count: number; last: string; }
export type ClassAction = 'LOCK' | 'UNLOCK' | 'MESSAGE' | 'LOCK_SCREEN';
export interface ClassResult { tablets: number; done: number; offline: number; oldApp: number; skipped: number; }

@Injectable({ providedIn: 'root' })
export class OverviewService {
  private api = inject(ApiService);
  overview(): Observable<ApiResponse<Overview>> { return this.api.post('/api/web/v2/overview'); }
  exams(batchId: string): Observable<ApiResponse<ExamMonitor>> { return this.api.post('/api/web/v2/exams/monitor', batchId ? { batchId } : {}); }
  violations(body: { batchId?: string; from?: string; to?: string }): Observable<ApiResponse<{ total: number; rows: Violation[] }>> { return this.api.post('/api/web/v2/violations', body); }
  classAction(batchId: string, action: ClassAction, message?: string): Observable<ApiResponse<ClassResult>> { return this.api.post('/api/web/v2/classes/action', { batchId, action, ...(message && { message }) }); }
}

/** In plain words, for the message after an action. */
export const describe = (r: ClassResult): string =>
  [`Done on ${r.done} ${r.done === 1 ? 'tablet' : 'tablets'}`, r.offline && `${r.offline} offline: they follow when they are online`, r.oldApp && `${r.oldApp} with the old app cannot do this`, r.skipped && `${r.skipped} left as they were`].filter(Boolean).join(' · ');
