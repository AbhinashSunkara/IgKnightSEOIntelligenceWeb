import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';
import type { SearchMeasurementSnapshot } from './api.service';

export interface KeywordMover {
  query: string;
  positionBefore: number | null;
  positionAfter: number | null;
  positionChange: number | null;
  clicksBefore: number;
  clicksAfter: number;
  impressionsBefore: number;
  impressionsAfter: number;
}

export interface KeywordBandCounts {
  top3: number;
  positions4To10: number;
  positions11To20: number;
  beyond20: number;
}

export interface KeywordMoversSummary {
  trackedKeywords: number;
  improved: number;
  declined: number;
  newKeywords: number;
  lostKeywords: number;
  enteredTop10: number;
  leftTop10: number;
}

export interface KeywordMovers {
  before: SearchMeasurementSnapshot | null;
  after: SearchMeasurementSnapshot | null;
  beforeBands: KeywordBandCounts | null;
  afterBands: KeywordBandCounts | null;
  summary: KeywordMoversSummary | null;
  winners: KeywordMover[];
  losers: KeywordMover[];
  newKeywords: KeywordMover[];
  lostKeywords: KeywordMover[];
  note: string;
}

@Injectable({ providedIn: 'root' })
export class KeywordMoversService {
  private readonly http = inject(HttpClient);

  keywordMovers(): Observable<KeywordMovers> {
    return this.http.get<KeywordMovers>(
      `${environment.seoApiBaseUrl}/search-intelligence/keyword-movers`
    );
  }
}
