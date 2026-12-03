import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

export interface SiteHealthCounts {
  errors: number;
  warnings: number;
  notices: number;
}

export interface SiteHealthPageStatus {
  healthy: number;
  redirected: number;
  clientErrors: number;
  serverErrors: number;
  unreachable: number;
}

export interface SiteHealthChanges {
  newIssues: number;
  fixedIssues: number;
}

export interface SiteHealthIssueGroup {
  code: string;
  title: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  category: 'Error' | 'Warning' | 'Notice';
  pagesAffected: number;
  isNew: boolean | null;
  recommendedAction: string;
  exampleUrls: string[];
}

export interface SiteHealth {
  hasData: boolean;
  crawlRunId: number | null;
  websiteUrl: string | null;
  crawledAt: string | null;
  pagesChecked: number;
  pagesDiscovered: number;
  healthScore: number | null;
  grade: string | null;
  issueCounts: SiteHealthCounts | null;
  pageStatus: SiteHealthPageStatus | null;
  changes: SiteHealthChanges | null;
  issues: SiteHealthIssueGroup[];
  note: string;
}

export interface SiteHealthActionResult {
  created: number;
  alreadyQueued: number;
  moreAvailable: boolean;
}

export interface SiteHealthTrendPoint {
  crawlRunId: number;
  crawledAt: string;
  pagesChecked: number;
  healthScore: number | null;
  errors: number;
  warnings: number;
  notices: number;
}

export interface SiteHealthHistory {
  points: SiteHealthTrendPoint[];
  scoreChange: number | null;
  note: string;
}

@Injectable({ providedIn: 'root' })
export class SiteHealthService {
  private readonly http = inject(HttpClient);

  siteHealth(): Observable<SiteHealth> {
    return this.http.get<SiteHealth>(`${environment.seoApiBaseUrl}/crawls/health`);
  }

  /** Health score and issue counts for the most recent crawls of the site. */
  siteHealthHistory(): Observable<SiteHealthHistory> {
    return this.http.get<SiteHealthHistory>(`${environment.seoApiBaseUrl}/crawls/health/history`);
  }

  /** Creates draft Optimization Queue actions for the open pages of one issue. */
  queueIssue(code: string): Observable<SiteHealthActionResult> {
    return this.http.post<SiteHealthActionResult>(
      `${environment.seoApiBaseUrl}/crawls/health/actions`,
      { code }
    );
  }
}
