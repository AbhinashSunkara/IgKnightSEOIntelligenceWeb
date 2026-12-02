import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

export interface OpportunityTrend {
  previousPosition: number;
  previousImpressions: number;
  impressionsChangePercent: number | null;
  positionChange: number;
}

export interface OpportunityPlanItem {
  query: string;
  pageUrl: string | null;
  pageCount: number;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  type: string;
  quadrant: 'Quick win' | 'Big bet' | 'Fill-in' | 'Later';
  effort: 'Low' | 'Medium' | 'High';
  effortReason: string;
  clickUpside: number;
  score: number;
  confidence: 'High' | 'Medium' | 'Low';
  hasOverlap: boolean;
  trend: OpportunityTrend | null;
  actions: string[];
}

export interface OpportunityTypeCount {
  type: string;
  count: number;
  clickUpside: number;
}

export interface OpportunityPlanSummary {
  opportunities: number;
  clickUpside: number;
  quickWins: number;
  bigBets: number;
  recoveries: number;
  rising: number;
  withOverlap: number;
}

export interface OpportunityPlan {
  hasData: boolean;
  source: string | null;
  importedAt: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  hasComparison: boolean;
  summary: OpportunityPlanSummary | null;
  types: OpportunityTypeCount[];
  items: OpportunityPlanItem[];
  note: string;
}

@Injectable({ providedIn: 'root' })
export class OpportunityPlanService {
  private readonly http = inject(HttpClient);

  plan(): Observable<OpportunityPlan> {
    return this.http.get<OpportunityPlan>(
      `${environment.seoApiBaseUrl}/search-intelligence/opportunity-plan`
    );
  }
}
