import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

export interface ConflictPage {
  url: string;
  title: string | null;
  pageType: string;
  clicks: number;
  impressions: number;
  position: number;
  ctr: number;
  impressionShare: number;
  clickShare: number;
  isLead: boolean;
  crawled: boolean;
}

export interface CannibalizationConflict {
  query: string;
  totalClicks: number;
  totalImpressions: number;
  bestPosition: number;
  ctr: number;
  severity: 'High' | 'Medium' | 'Low';
  severityScore: number;
  splitScore: number;
  verdict: string;
  verdictReason: string;
  clickHeadroom: number;
  titleSimilarity: number | null;
  leadChanged: boolean;
  previousLeadUrl: string | null;
  newConflict: boolean;
  factors: string[];
  pages: ConflictPage[];
}

export interface PagePairConflict {
  urlA: string;
  urlB: string;
  titleA: string | null;
  titleB: string | null;
  sharedQueries: number;
  combinedImpressions: number;
  combinedClicks: number;
  titleSimilarity: number | null;
  verdict: string;
  verdictReason: string;
  topQueries: string[];
}

export interface CannibalizationSummary {
  conflicts: number;
  impressionsAffected: number;
  clicksAffected: number;
  clickHeadroom: number;
  highSeverity: number;
  newConflicts: number;
  leadChanges: number;
}

export interface VerdictCount {
  verdict: string;
  count: number;
}

export interface CannibalizationInsights {
  hasData: boolean;
  source: string | null;
  importedAt: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  hasComparison: boolean;
  previousPeriodStart: string | null;
  previousPeriodEnd: string | null;
  hasCrawl: boolean;
  summary: CannibalizationSummary | null;
  verdicts: VerdictCount[];
  conflicts: CannibalizationConflict[];
  pagePairs: PagePairConflict[];
  note: string;
}

@Injectable({ providedIn: 'root' })
export class CannibalizationInsightsService {
  private readonly http = inject(HttpClient);

  insights(): Observable<CannibalizationInsights> {
    return this.http.get<CannibalizationInsights>(
      `${environment.seoApiBaseUrl}/search-intelligence/cannibalization`
    );
  }
}
