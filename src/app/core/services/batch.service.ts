import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse, BatchListData, Batch } from '../models';

@Injectable({ providedIn: 'root' })
export class BatchService {
  private api = inject(ApiService);

  listBatches(isActive?: boolean): Observable<ApiResponse<BatchListData>> {
    return this.api.post('/api/web/batches/list', isActive !== undefined ? { isActive } : {});
  }

  viewBatch(batchId: string): Observable<ApiResponse<Batch>> {
    return this.api.post('/api/web/batches/view', { batchId });
  }
}
