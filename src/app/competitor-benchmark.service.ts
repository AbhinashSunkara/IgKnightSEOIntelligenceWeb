import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

export interface BenchmarkEntry {
  domain: string;
  isOwn: boolean;
  found: boolean;
  openPageRank: number | null;
  referringDomains: number | null;
  dataScope: string;
  authorityRank: number | null;
  referringDomainsRank: number | null;
  authorityGap: number | null;
  referringDomainsRatio: number | null;
}

export interface CompetitorBenchmark {
  configured: boolean;
  websiteConfigured: boolean;
  message: string | null;
  ownDomain: string | null;
  asOf: string | null;
  fetchedAt: string | null;
  entries: BenchmarkEntry[];
  insights: string[];
  note: string;
}

@Injectable({ providedIn: 'root' })
export class CompetitorBenchmarkService {
  private readonly http = inject(HttpClient);

  compare(competitors: string[]): Observable<CompetitorBenchmark> {
    return this.http.post<CompetitorBenchmark>(
      `${environment.seoApiBaseUrl}/backlinks/benchmark`,
      { competitors }
    );
  }
}
