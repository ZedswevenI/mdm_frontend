import { Injectable, signal } from '@angular/core';
import { Subject, Observable } from 'rxjs';

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  type?: 'primary' | 'danger' | 'warning' | 'success';
}

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private confirmSubject = new Subject<boolean>();
  activeDialog = signal<ConfirmOptions | null>(null);

  confirm(options: ConfirmOptions | string): Observable<boolean> {
    const opts: ConfirmOptions = typeof options === 'string' ? { message: options } : options;
    this.activeDialog.set(opts);
    
    // Create new subject to handle this specific confirm instance
    this.confirmSubject = new Subject<boolean>();
    return this.confirmSubject.asObservable();
  }

  resolve(value: boolean): void {
    this.activeDialog.set(null);
    this.confirmSubject.next(value);
    this.confirmSubject.complete();
  }
}
