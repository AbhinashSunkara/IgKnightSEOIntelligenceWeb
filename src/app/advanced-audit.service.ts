import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

export interface AdvancedCheck {
  code: string;
  title: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  pagesAffected: number;
  exampleUrls: string[];
}

export interface AdvancedCategory {
  category: string;
  passed: number;
  failed: number;
  checks: AdvancedCheck[];
}

export interface AdvancedAudit {
  crawlRunId: number | null;
  lastCheckedAt: string | null;
  pagesAnalyzed: number;
  pagesSelected: number;
  totalIssues: number;
  newIssues: number;
  resolvedIssues: number;
  checksAvailable: number;
  categories: AdvancedCategory[];
  note: string;
}

@Injectable({ providedIn: 'root' })
export class AdvancedAuditService {
  private readonly http = inject(HttpClient);

  status(): Observable<AdvancedAudit> {
    return this.http.get<AdvancedAudit>(`${environment.seoApiBaseUrl}/crawls/advanced-audit`);
  }

  /** Re-reads a bounded set of crawled pages and evaluates every deep check. */
  run(): Observable<AdvancedAudit> {
    return this.http.post<AdvancedAudit>(`${environment.seoApiBaseUrl}/crawls/advanced-audit`, {});
  }
}
