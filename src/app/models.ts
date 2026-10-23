// =====================================================
// DATA SOURCE
// =====================================================

export type SourceKind = 'DEMO' | 'CSV' | 'LIVE';

// =====================================================
// SEARCH PERFORMANCE DATA
// =====================================================

export interface QueryRow {
  query: string;
  page?: string;
  clicks: number;
  impressions: number;
  position: number;
  ctr: number;
  source: SourceKind;
}

// =====================================================
// SEO OPPORTUNITIES
// =====================================================

export type OpportunityConfidence = 'High' | 'Medium' | 'Low';

export type OpportunityCategory =
  | 'Low CTR'
  | 'Striking Distance'
  | 'Content Improvement'
  | 'Keyword Cannibalization'
  | 'Technical SEO'
  | 'GEO Optimization';

export interface Opportunity extends QueryRow {
  score: number;
  category: OpportunityCategory | string;
  action: string;
  confidence: OpportunityConfidence;
}

// =====================================================
// OPTIMIZATION WORKFLOW
// =====================================================

export type QueueStatus =
  | 'Identified'
  | 'Ready for Review'
  | 'Approved'
  | 'In Progress'
  | 'Applied'
  | 'Verified'
  | 'Failed';

export type RiskLevel = 'Low' | 'Medium' | 'High';

export interface QueueItem {
  id?: string;
  title: string;
  url: string;
  status: QueueStatus | string;
  evidence: string;
  risk: RiskLevel;
  category?: OpportunityCategory | string;
  recommendedAction?: string;
  expectedImpact?: string;
  createdAt?: string;
}

// =====================================================
// IMPORTED SEARCH CONSOLE DATA
// =====================================================

export type DatasetType =
  | 'queries'
  | 'pages'
  | 'query-page'
  | 'countries'
  | 'devices'
  | 'dates';

export interface ImportedDataset {
  type: DatasetType;
  label: string;
  fileName: string;
  rowCount: number;
  importedAt: string;
  rows: QueryRow[];
  source: 'CSV' | 'LIVE';
}

// =====================================================
// IMPRESSION GROWTH TARGET
// =====================================================

export interface ImpressionGrowth {
  targetDailyImpressions: number;
  currentDailyImpressions: number;
  remainingImpressions: number;
  progressPercentage: number;
  source: 'CSV' | 'LIVE' | 'DEMO' | 'NONE';
  measuredAt?: string;
}

// =====================================================
// DEMO DATA
// =====================================================

/**
 * Illustrative examples for development only.
 *
 * These values are not verified Search Console results
 * and must never be included in real performance totals
 * or presented as evidence of actual SEO growth.
 */

export const seedQueries: QueryRow[] = [
  {
    query: 'css tutorial',
    clicks: 0,
    impressions: 1007,
    position: 3.66,
    ctr: 0,
    source: 'DEMO'
  },
  {
    query: 'seo tags in html',
    clicks: 0,
    impressions: 351,
    position: 27.19,
    ctr: 0,
    source: 'DEMO'
  },
  {
    query: 'html seo',
    clicks: 0,
    impressions: 290,
    position: 36.52,
    ctr: 0,
    source: 'DEMO'
  },
  {
    query: 'seo html tutorial',
    clicks: 0,
    impressions: 73,
    position: 11.47,
    ctr: 0,
    source: 'DEMO'
  },
  {
    query: 'how to become a qa engineer',
    clicks: 0,
    impressions: 160,
    position: 10.72,
    ctr: 0,
    source: 'DEMO'
  },
  {
    query: 'coding challenges',
    clicks: 0,
    impressions: 28,
    position: 4,
    ctr: 0,
    source: 'DEMO'
  },
  {
    query: 'responsive images',
    clicks: 0,
    impressions: 21,
    position: 7.24,
    ctr: 0,
    source: 'DEMO'
  }
];