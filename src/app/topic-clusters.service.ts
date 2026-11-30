import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

export interface TopicClusterQuery {
  query: string;
  clicks: number;
  impressions: number;
  position: number;
}

export interface TopicCluster {
  topic: string;
  isBrand: boolean;
  isOther: boolean;
  queryCount: number;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  estimatedClickUpside: number;
  topPage: string | null;
  pageCount: number;
  topQueries: TopicClusterQuery[];
}

export interface TopicClusters {
  source: string | null;
  importedAt: string | null;
  queriesAnalyzed: number;
  queriesClustered: number;
  clusters: TopicCluster[];
  note: string;
}

@Injectable({ providedIn: 'root' })
export class TopicClustersService {
  private readonly http = inject(HttpClient);

  topicClusters(): Observable<TopicClusters> {
    return this.http.get<TopicClusters>(
      `${environment.seoApiBaseUrl}/search-intelligence/topic-clusters`
    );
  }
}
