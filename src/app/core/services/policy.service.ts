import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse, PolicyListData, PolicyViewData, PolicyApplyResult, PolicyCommand } from '../models';
import { Batch } from '../models';

@Injectable({ providedIn: 'root' })
export class PolicyService {
  private api = inject(ApiService);

  createPolicy(body: { name: string; description?: string; commands: PolicyCommand[]; batches?: string[] }): Observable<ApiResponse<unknown>> {
    return this.api.post('/api/web/policy/create', body);
  }

  listPolicies(isActive?: boolean): Observable<ApiResponse<PolicyListData>> {
    return this.api.post('/api/web/policy/list', isActive !== undefined ? { isActive } : {});
  }

  viewPolicy(policyId: string): Observable<ApiResponse<PolicyViewData>> {
    return this.api.post('/api/web/policy/view', { policyId });
  }

  updatePolicy(body: { policyId: string; name?: string; description?: string; commands?: PolicyCommand[]; isActive?: boolean; batches?: string[] }): Observable<ApiResponse<unknown>> {
    return this.api.post('/api/web/policy/update', body);
  }

  assignBatch(policyId: string, batches: string[]): Observable<ApiResponse<unknown>> {
    return this.api.post('/api/web/policy/assign-batch', { policyId, batches });
  }

  applyPolicy(policyId: string): Observable<ApiResponse<PolicyApplyResult>> {
    return this.api.post('/api/web/policy/apply', { policyId });
  }

  duplicatePolicy(policyId: string): Observable<ApiResponse<unknown>> {
    return this.api.post('/api/web/policy/duplicate', { policyId });
  }

  getUnmappedBatches(policyId?: string): Observable<ApiResponse<{ total: number; batches: Batch[] }>> {
    return this.api.post('/api/web/policy/unmapped-batches', policyId ? { policyId } : {});
  }
}
