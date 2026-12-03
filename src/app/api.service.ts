import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

// =====================================================
// APPLICATION SETTINGS
// =====================================================

export interface AppSettings {
  brandName: string;
  websiteUrl: string;
  sitemapUrl: string;
  tone: string;
}

// =====================================================
// CSV IMPORT
// =====================================================

export interface ImportPreview {
  valid: boolean;
  error?: string;
  reportType?: string;
  headers?: string[];
  rowCount?: number;
  rejectedRows?: number;
  preview?: unknown[];
}

export interface ImportResult {
  reportType: string;
  fileName: string;
  insertedRows: number;
  rejectedRows: number;
  importedAt: string;
  measurementPeriodRecorded: boolean;
}

// =====================================================
// GOOGLE SEARCH CONSOLE
// =====================================================

export interface GoogleStatus {
  configured: boolean;
  connected?: boolean;
  message: string;
  redirectUri?: string;
}

export interface BacklinkSummary {
  configured: boolean;
  websiteConfigured: boolean;
  message: string | null;
  source?: string | null;
  domain?: string | null;
  dataScope?: string | null;
  found?: boolean | null;
  asOf?: string | null;
  fetchedAt?: string | null;
  openPageRank?: number | null;
  referringDomains?: number | null;
  referringHosts?: number | null;
  coverageNote?: string | null;
}

export type OutreachStatus =
  | 'Researching'
  | 'Qualified'
  | 'Draft ready'
  | 'Contacted'
  | 'Replied'
  | 'Won'
  | 'Closed';

export interface OutreachProspect {
  id: number;
  organizationName: string;
  websiteUrl: string;
  evidenceUrl: string;
  contactName: string | null;
  contactEmail: string | null;
  relevanceNote: string;
  outreachDraft: string | null;
  status: OutreachStatus;
  createdAt: string;
  updatedAt: string;
}

export interface OutreachProspectRequest {
  organizationName: string;
  websiteUrl: string;
  evidenceUrl: string;
  contactName: string | null;
  contactEmail: string | null;
  relevanceNote: string;
  outreachDraft: string | null;
  status: OutreachStatus;
}

export interface GoogleAuthorizationResponse {
  authorizationUrl?: string;
  error?: string;
}

export interface GoogleProperty {
  siteUrl: string;
  permissionLevel: string | null;
}

export interface GoogleSyncResult {
  success: boolean;
  siteUrl: string;
  startDate: string;
  endDate: string;
  queries: {
    insertedRows: number;
  };
  queryPages: {
    insertedRows: number;
  };
  dates: {
    insertedRows: number;
  };
  run: GoogleSyncHistoryEntry;
}

export interface GoogleSyncHistoryEntry {
  id: number;
  siteUrl: string;
  trigger: 'Manual' | 'Scheduled';
  status: 'Running' | 'Succeeded' | 'Failed';
  startDate: string;
  endDate: string;
  attempts: number;
  queryRows: number;
  queryPageRows: number;
  error: string | null;
  startedAt: string;
  completedAt: string | null;
}

export interface GoogleAutomationStatus {
  enabled: boolean;
  siteUrl: string | null;
  cadence: string;
  lookbackDays: number;
  nextRunAt: string | null;
  lastRunAt: string | null;
  latestDataAt: string | null;
  latestSuccessfulRunAt: string | null;
  freshness: 'disabled' | 'waiting' | 'stale' | 'fresh';
  alert: string | null;
  latestRun: GoogleSyncHistoryEntry | null;
}

// =====================================================
// SEARCH PERFORMANCE
// =====================================================

export interface SearchPerformance {
  hasData: boolean;
  source?: string;
  fileName?: string;
  importedAt?: string;
  clicks?: number;
  impressions?: number;
  ctr?: number;
  position?: number;
  reportStartDate?: string | null;
  reportEndDate?: string | null;
  measurementDays?: number | null;
  currentDailyImpressions?: number | null;
  measurementSiteUrl?: string | null;
  reportType?: string | null;
  rowCount?: number;
  dataScope?: string | null;
  dailyPerformance?: SearchPerformanceDay[];
}

export interface SearchPerformanceDay {
  date: string;
  clicks: number;
  impressions: number;
}

// =====================================================
// SEO OPPORTUNITIES
// =====================================================

export interface SeoOpportunity {
  query?: string;
  page?: string;
  clicks?: number;
  impressions?: number;
  ctr?: number;
  position?: number;
  score?: number;
  action?: string;
  source?: string;
  confidence?: string;
}

// =====================================================
// WEBSITE CRAWLING
// =====================================================

export interface CrawlRequest {
  websiteUrl: string;
  sitemapUrl?: string;
}

export interface DeepCrawlRequest extends CrawlRequest {
  maxCheckedRoutes: 250 | 500;
}

export interface CrawlResponse {
  run: CrawlRun;
  routes: CrawledRoute[];
  findings: AuditFinding[];
  warnings: string[];
  comparison: CrawlComparison | null;
}

export interface CrawlHttpStatusChange {
  url: string;
  previousStatus: number;
  currentStatus: number;
  changeType: 'Regression' | 'Recovered' | 'Changed';
}

export interface CrawlComparison {
  previousRunId: number;
  previousCompletedAt: string | null;
  newlyObservedRoutes: number;
  noLongerObservedRoutes: number;
  httpRegressions: number;
  httpRecoveries: number;
  httpChanges: CrawlHttpStatusChange[];
  coverageNote: string;
}

export interface PageContentResponse {
  finalUrl: string;
  statusCode: number;
  title: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  robotsDirectives: string | null;
  language: string | null;
  headings: string[];
  headingOutline: PageHeading[];
  hasStructuredData: boolean;
  aiCrawlerRobots?: AiCrawlerRobotsCheck[];
  text: string;
  extractedCharacters: number;
  fetchedAt: string;
}

export interface PageHeading {
  level: number;
  text: string;
}

export interface CompetitorPageObservation {
  finalUrl: string;
  statusCode: number;
  title: string | null;
  metaDescription: string | null;
  headingOutline: PageHeading[];
  fetchedAt: string;
}

export interface AiCrawlerRobotsCheck {
  name: string;
  userAgent: string;
  purpose: string;
  status: string;
  evidence: string;
}

export interface CrawlRun {
  id: number;
  websiteUrl: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
  routesDiscovered: number;
  routesChecked: number;
  findingsCount: number;
  maxCheckedRoutes: number;
  errorMessage: string | null;
}

export interface CrawledRoute {
  url: string;
  finalUrl: string;
  httpStatusCode: number | null;
  canonicalUrl: string | null;
  robotsDirectives: string | null;
  title: string | null;
  metaDescription: string | null;
  h1: string | null;
  language: string | null;
  internalLinks: number;
  sitemapIncluded: boolean;
  checkedAt: string | null;
  checkState: 'Checked' | 'NotChecked' | 'RobotsBlocked' | 'FetchFailed';
  structuredDataTypes?: string[] | null;
  visibleWordCount?: number;
}

export interface GoogleUrlInspection {
  siteUrl: string;
  verdict: string | null;
  coverageState: string | null;
  indexingState: string | null;
  robotsTxtState: string | null;
  pageFetchState: string | null;
  googleCanonical: string | null;
  userCanonical: string | null;
  lastCrawlTime: string | null;
  sitemaps: string[];
  referringUrls: string[];
  error: string | null;
  checkedAt: string;
}

export interface IndexCoverageRecommendation {
  code: string;
  title: string;
  priority: 'High' | 'Medium' | 'Low';
  confidence: 'High' | 'Medium' | 'Low';
  evidence: string;
  recommendedAction: string;
  source: string;
}

export interface IndexCoverageRoute {
  url: string;
  discoverySource: string;
  sitemapIncluded: boolean | null;
  crawlCheckState: string;
  httpStatusCode: number | null;
  canonicalUrl: string | null;
  robotsDirectives: string | null;
  internalLinks: number | null;
  searchPerformanceAvailable: boolean;
  searchClicks: number | null;
  searchImpressions: number | null;
  googleInspection: GoogleUrlInspection | null;
  recommendation: IndexCoverageRecommendation | null;
}

export interface IndexCoverageResponse {
  run: CrawlRun | null;
  inventoryCount: number;
  sitemapCount: number;
  searchConsolePageCount: number;
  searchSource: string | null;
  searchReportName: string | null;
  searchImportedAt: string | null;
  routes: IndexCoverageRoute[];
  message: string | null;
}

export interface IndexInspectionBatchResponse {
  coverage: IndexCoverageResponse;
  requested: number;
  inspected: number;
  remaining: number;
}

export interface AuditFinding {
  id: number;
  routeUrl: string;
  code: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  title: string;
  evidence: string;
  recommendedAction: string;
  status: 'Identified' | 'Recurring' | 'Resolved';
  occurrences: number;
  firstSeenAt: string;
  lastSeenAt: string;
  resolvedAt: string | null;
}

export interface SeoRouteQueryEvidence {
  query: string;
  clicks: number;
  impressions: number;
  position: number;
  matchType: string;
}

export interface SeoRouteSummary {
  url: string;
  finalUrl: string;
  canonicalUrl: string | null;
  httpStatusCode: number | null;
  title: string | null;
  metaDescription?: string | null;
  h1: string | null;
  robotsDirectives: string | null;
  sitemapIncluded: boolean;
  internalLinks: number;
  checkedAt: string;
  checkState: string;
  queryCount: number;
  clicks: number;
  impressions: number;
  topQueries: SeoRouteQueryEvidence[];
}

export interface SeoRecommendation {
  id: number;
  routeUrl: string;
  code: string;
  title: string;
  priority: 'High' | 'Medium' | 'Low';
  priorityRationale: string;
  confidence: 'High' | 'Medium' | 'Low';
  evidence: string[];
  recommendedAction: string;
  source: string;
  createdAt: string;
}

export interface AiVisibilityReviewAction {
  id: string;
  sourceType: string;
  sourceKey: string;
  routeUrl: string;
  title: string;
  evidence: string;
  recommendedAction: string;
  confidence: string;
  status: string;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CannibalizationCandidate {
  id: number;
  query: string;
  title: string;
  leadPageUrl: string;
  priority: 'High' | 'Medium' | 'Low';
  priorityRationale: string;
  confidence: 'High' | 'Medium' | 'Low';
  pagesAndEvidence: string[];
  recommendedAction: string;
  source: string;
  createdAt: string;
}

export interface ConsolidationPage {
  url: string;
  role: string;
  clicks: number;
  impressions: number;
  averagePosition: number;
}

export interface ConsolidationBlueprint {
  query: string;
  pillarUrl: string;
  totalImpressions: number;
  totalClicks: number;
  searchDataSource: string;
  searchDataImportedAt: string;
  crawlRunId: number;
  pages: ConsolidationPage[];
  additionalPageCount: number;
  reviewNote: string;
}

export interface BillingPlan {
  planCode: string;
  planName: string;
  currency: 'INR';
  amountMinor: number;
  displayPrice: string;
  interval: string;
  taxesAdditional: boolean;
  entitlements: string[];
  checkoutConfigured: boolean;
}

export interface BillingSubscription {
  id: number;
  planCode: string;
  planName: string;
  providerSubscriptionId: string | null;
  providerCustomerId: string | null;
  entitlements: string[];
  currency: 'INR' | 'USD';
  amountMinor: number;
  status: string;
  checkoutVerified: boolean;
  checkoutSignatureVerifiedAt: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAtCycleEnd: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BillingStatus {
  razorpayCredentialsConfigured: boolean;
  hasActiveSubscription: boolean;
  currentPlanCode: string | null;
  currentPlanName: string | null;
  currentEntitlements: string[];
  plans: BillingPlan[];
  subscriptionHistory: BillingSubscription[];
}

export interface BillingCheckout {
  keyId: string;
  subscriptionId: string;
  currency: 'INR';
  amountMinor: number;
  status: string;
}

export interface SeoAnalysis {
  crawlRunId: number;
  crawlStatus: string;
  crawlCompletedAt: string | null;
  routesChecked: number;
  hasSearchData: boolean;
  searchSource: string | null;
  searchImportedAt: string | null;
  searchReportName: string | null;
  searchRows: number;
  distinctQueries: number;
  distinctPages: number;
  reportStartDate: string | null;
  reportEndDate: string | null;
  multiPageQueriesObserved: number;
  multiPageQueriesWithTwentyImpressionsPerPage: number;
  matchedRows: number;
  unmatchedPageCount: number;
  keywordClustersAvailable: number;
  routes: SeoRouteSummary[];
  recommendations: SeoRecommendation[];
  cannibalization: CannibalizationCandidate[];
  keywordClusters: KeywordResearchCluster[];
}

export interface KeywordResearchCluster {
  label: string;
  queryCount: number;
  clicks: number;
  impressions: number;
  position: number;
  mappingStatus: string;
  topicTerms: string[];
  topQueries: KeywordQuerySummary[];
  pages: KeywordPageMapping[];
}

export interface KeywordQuerySummary {
  query: string;
  clicks: number;
  impressions: number;
  position: number;
}

export interface KeywordPageMapping {
  url: string;
  clicks: number;
  impressions: number;
  position: number;
  crawled: boolean;
  checkState: string | null;
  title: string | null;
  h1: string | null;
}

export interface SearchMeasurementSnapshot {
  id: number;
  siteUrl: string;
  startDate: string;
  endDate: string;
  source: string;
  importedAt: string;
  rows: number;
}

export interface SearchMeasurementPeriodSummary {
  clicks: number;
  impressions: number;
  ctr: number;
  averagePosition: number;
  clicksPerDay: number;
  impressionsPerDay: number;
  queryCount: number;
  pageCount: number;
}

export interface SearchMeasurementPageSummary extends SearchMeasurementPeriodSummary {
  url: string;
}

export interface SearchMeasurementPageChange {
  url: string;
  before: SearchMeasurementPageSummary;
  after: SearchMeasurementPageSummary;
  impressionsPerDayChange: number;
  clicksPerDayChange: number;
  impressionsChangePercent: number | null;
  clicksChangePercent: number | null;
}

export interface SearchMeasurementComparison {
  before: SearchMeasurementSnapshot;
  after: SearchMeasurementSnapshot;
  beforeSummary: SearchMeasurementPeriodSummary;
  afterSummary: SearchMeasurementPeriodSummary;
  impressionsPerDayChange: number;
  clicksPerDayChange: number;
  impressionsChangePercent: number | null;
  clicksChangePercent: number | null;
  ctrChangePercentagePoints: number;
  averagePositionChange: number;
  pages: SearchMeasurementPageChange[];
  limitation: string;
}

export interface OptimizationActionEvent {
  id: number;
  eventType: string;
  fromStatus: string | null;
  toStatus: string;
  note: string | null;
  occurredAt: string;
}

export interface OptimizationAction {
  id: number;
  recommendationId: number | null;
  crawlRunId: number | null;
  searchImportBatchId: number | null;
  aiVisibilityReviewActionId: string | null;
  routeUrl: string;
  code: string;
  title: string;
  priority: 'High' | 'Medium' | 'Low';
  confidence: 'High' | 'Medium' | 'Low';
  evidence: string[];
  recommendedAction: string;
  source: string;
  status: 'Draft' | 'PendingReview' | 'Approved' | 'Rejected' | 'Exported';
  draftText: string | null;
  requiresExplicitConfirmation: boolean;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
  reviewedAt: string | null;
  exportedAt: string | null;
  events: OptimizationActionEvent[];
  confirmHighRisk?: boolean;
}

export interface OptimizationExport {
  exportType: string;
  limitation: string;
  action: OptimizationAction;
}

export interface WebsiteSourcePatch {
  fileName: string;
  patchContent: string;
  limitation: string;
}

// =====================================================
// AUTOMATED OPTIMIZATION
// =====================================================

export type OptimizationStatus =
  | 'Suggested'
  | 'PendingApproval'
  | 'Approved'
  | 'Applied'
  | 'Failed'
  | 'Verified';

export interface OptimizationTask {
  id?: string;
  title: string;
  description: string;
  pageUrl: string;
  issueType: string;
  recommendedAction: string;
  reason: string;
  status: OptimizationStatus;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
}

// =====================================================
// SEO + GEO CONTENT GENERATION
// =====================================================

export interface ContentGenerationRequest {
  pageUrl: string;
  topic?: string;
  targetQuery?: string;
  contentType:
    | 'title'
    | 'meta-description'
    | 'headings'
    | 'content'
    | 'structured-data'
    | 'geo-answer'
    | 'internal-links';
}

export interface ContentGenerationResponse {
  success: boolean;
  content?: string;
  explanation?: string;
  error?: string;
}

// =====================================================
// IMPRESSION GROWTH TARGET
// =====================================================

export interface ImpressionGoal {
  targetDailyImpressions: number;
  currentDailyImpressions: number;
  progressPercentage: number;
  remainingImpressions: number;
  measuredAt?: string;
}

export type AiPromptIntent =
  | 'best'
  | 'near_me'
  | 'cheap'
  | 'open_now'
  | 'vs_competitor'
  | 'use_case'
  | 'custom';

export interface AiBusinessProfile {
  id?: string;
  publicId?: string;
  businessName: string;
  aliases: string[];
  websiteUrl: string | null;
  industryCategory: string | null;
  city: string | null;
  neighborhood: string | null;
  competitors: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface AiVisibilityPrompt {
  id: string;
  text: string;
  intent: AiPromptIntent;
  isGenerated: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface AiVisibilityRunRequest {
  promptIds: string[];
  providers: string[];
  repeatCount: number;
}

export interface AiVisibilityPromptRun {
  id: string;
  promptId: string;
  provider: string;
  status: string;
  errorCode: string | null;
  errorMessage: string | null;
  scheduleWindowStart: string;
  createdAt: string;
}

export interface AiVisibilityRunDetail {
  id: string;
  promptId: string;
  prompt: string;
  provider: string;
  status: string;
  errorCode: string | null;
  errorMessage: string | null;
  answer: string | null;
  citations: {
    url: string;
    title: string | null;
    snippet: string | null;
  }[];
  createdAt: string;
}

export interface AiVisibilityRunResult {
  status: string;
  requestedRepeatCount: number;
  runs: AiVisibilityPromptRun[];
  note: string;
}

export interface AiVisibilityDashboard {
  observedVisibility: number | null;
  averageRank: number | null;
  shareOfVoice: number | null;
  sentiment: number | null;
  citations: number;
  citationGaps: {
    domain: string;
    category: string;
    targetCitations: number;
    competitorCitations: number;
  }[];
  runCount: number;
  completedRuns: number;
  failedRuns: number;
  lastRunAt: string | null;
  dailyRunsUsed: number;
  dailyRunsRemaining: number;
  dailyRunLimit: number;
  dailyResetAtUtc: string;
  referralTrend: {
    date: string;
    referrerHost: string;
    count: number;
  }[];
  sourceNotes: string[];
}

export interface AiVisibilityProvider {
  provider: string;
  name: string;
  status: string;
  available: boolean;
  credentialsConfigured: boolean;
  configurationKey: string;
  message: string;
}

export interface AiVisibilityPromptGeneration {
  intent?: AiPromptIntent;
  count?: number;
}

export interface PublicAiVisibilityCheckRequest {
  businessName: string;
  websiteUrl: string;
  industryCategory: string;
  city: string;
  neighborhood: string;
}

export interface PublicAiVisibilityCheckObservation {
  provider: string;
  prompt: string;
  mentionedTarget: boolean | null;
  citations: string[];
  answer: string;
  answerTruncated: boolean;
}

export interface PublicAiVisibilityCheckResponse {
  status: 'completed' | 'partial' | 'unavailable';
  message: string;
  observations: PublicAiVisibilityCheckObservation[];
}

export interface SearchOpportunityDigestItem {
  recommendationId: number | null;
  pageUrl: string | null;
  title: string;
  priority: string;
  confidence: string;
  source: string;
  rationale: string;
  evidence: string[];
  recommendedAction: string;
  observedAt: string | null;
}

export interface SearchOpportunityDigest {
  items: SearchOpportunityDigestItem[];
  hasSearchData: boolean;
  hasCrawlData: boolean;
  evidenceNote: string;
}

export interface BrandedQueryBucket {
  category: 'Branded' | 'Non-branded';
  queryCount: number;
  clicks: number;
  impressions: number;
  topQueries: string[];
}

export interface BrandedQueryClassification {
  brandName: string;
  source: string | null;
  importedAt: string | null;
  buckets: BrandedQueryBucket[];
  note: string;
}

export interface ContentDeclineWatchlist {
  before: SearchMeasurementSnapshot | null;
  after: SearchMeasurementSnapshot | null;
  decliningPages: SearchMeasurementPageChange[];
  note: string;
}

// =====================================================
// API SERVICE
// =====================================================

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private readonly baseUrl = environment.seoApiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  // ---------------------------------------------------
  // SETTINGS
  // ---------------------------------------------------

  getSettings(): Observable<AppSettings> {
    return this.http.get<AppSettings>(
      `${this.baseUrl}/settings`
    );
  }

  saveSettings(settings: AppSettings): Observable<AppSettings> {
    return this.http.put<AppSettings>(
      `${this.baseUrl}/settings`,
      settings
    );
  }

  backlinkSummary(): Observable<BacklinkSummary> {
    return this.http.get<BacklinkSummary>(
      `${this.baseUrl}/backlinks/summary`
    );
  }

  outreachProspects(): Observable<OutreachProspect[]> {
    return this.http.get<OutreachProspect[]>(
      `${this.baseUrl}/outreach/prospects`
    );
  }

  createOutreachProspect(request: OutreachProspectRequest): Observable<OutreachProspect> {
    return this.http.post<OutreachProspect>(
      `${this.baseUrl}/outreach/prospects`,
      request
    );
  }

  updateOutreachProspect(id: number, request: OutreachProspectRequest): Observable<OutreachProspect> {
    return this.http.put<OutreachProspect>(
      `${this.baseUrl}/outreach/prospects/${id}`,
      request
    );
  }

  deleteOutreachProspect(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/outreach/prospects/${id}`
    );
  }

  // ---------------------------------------------------
  // CSV IMPORT
  // ---------------------------------------------------

  previewCsv(file: File): Observable<ImportPreview> {
    const formData = new FormData();
    formData.append('file', file, file.name);

    return this.http.post<ImportPreview>(
      `${this.baseUrl}/imports/preview`,
      formData
    );
  }

  importCsv(
    file: File,
    reportType: string,
    measurement?: {
      siteUrl: string;
      startDate: string;
      endDate: string;
    }
  ): Observable<ImportResult> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    formData.append('reportType', reportType);
    if (measurement) {
      formData.append('measurementSiteUrl', measurement.siteUrl);
      formData.append('measurementStartDate', measurement.startDate);
      formData.append('measurementEndDate', measurement.endDate);
    }

    return this.http.post<ImportResult>(
      `${this.baseUrl}/imports`,
      formData
    );
  }

  // ---------------------------------------------------
  // GOOGLE SEARCH CONSOLE
  // ---------------------------------------------------

  googleStatus(): Observable<GoogleStatus> {
    return this.http.get<GoogleStatus>(
      `${this.baseUrl}/integrations/google/status`
    );
  }

  googleAuthorize(): Observable<GoogleAuthorizationResponse> {
    return this.http.get<GoogleAuthorizationResponse>(
      `${this.baseUrl}/integrations/google/authorize`
    );
  }

  googleProperties(): Observable<GoogleProperty[]> {
    return this.http.get<GoogleProperty[]>(
      `${this.baseUrl}/integrations/google/properties`
    );
  }

  syncGoogleSearchConsole(request: {
    siteUrl: string;
    startDate: string;
    endDate: string;
  }): Observable<GoogleSyncResult> {
    return this.http.post<GoogleSyncResult>(
      `${this.baseUrl}/integrations/google/sync`,
      request
    );
  }

  googleAutomationStatus(): Observable<GoogleAutomationStatus> {
    return this.http.get<GoogleAutomationStatus>(
      `${this.baseUrl}/integrations/google/automation`
    );
  }

  saveGoogleAutomation(request: {
    enabled: boolean;
    siteUrl: string;
  }): Observable<GoogleAutomationStatus> {
    return this.http.put<GoogleAutomationStatus>(
      `${this.baseUrl}/integrations/google/automation`,
      request
    );
  }

  googleSyncHistory(): Observable<GoogleSyncHistoryEntry[]> {
    return this.http.get<GoogleSyncHistoryEntry[]>(
      `${this.baseUrl}/integrations/google/sync-history`
    );
  }

  disconnectGoogle(): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/integrations/google/connection`
    );
  }

  // ---------------------------------------------------
  // SEARCH PERFORMANCE
  // ---------------------------------------------------

  dashboard(): Observable<SearchPerformance> {
    return this.http.get<SearchPerformance>(
      `${this.baseUrl}/dashboard`
    );
  }

  opportunities(): Observable<SeoOpportunity[]> {
    return this.http.get<SeoOpportunity[]>(
      `${this.baseUrl}/opportunities`
    );
  }

  searchOpportunityDigest(): Observable<SearchOpportunityDigest> {
    return this.http.get<SearchOpportunityDigest>(
      `${this.baseUrl}/search-intelligence/opportunity-digest`
    );
  }

  brandedQueryClassification(): Observable<BrandedQueryClassification> {
    return this.http.get<BrandedQueryClassification>(
      `${this.baseUrl}/search-intelligence/branded-queries`
    );
  }

  contentDeclineWatchlist(): Observable<ContentDeclineWatchlist> {
    return this.http.get<ContentDeclineWatchlist>(
      `${this.baseUrl}/search-intelligence/content-declines`
    );
  }

  seoAnalysis(): Observable<SeoAnalysis> {
    return this.http.get<SeoAnalysis>(
      `${this.baseUrl}/analysis`
    );
  }

  consolidationBlueprint(query: string): Observable<ConsolidationBlueprint> {
    return this.http.get<ConsolidationBlueprint>(
      `${this.baseUrl}/analysis/consolidation`,
      { params: { query } }
    );
  }

  billingStatus(): Observable<BillingStatus> {
    return this.http.get<BillingStatus>(`${this.baseUrl}/billing`);
  }

  startBillingSubscription(currency: 'INR'): Observable<BillingCheckout> {
    return this.http.post<BillingCheckout>(
      `${this.baseUrl}/billing/subscriptions`,
      { currency }
    );
  }

  verifyBillingCheckout(request: {
    subscriptionId: string;
    paymentId: string;
    signature: string;
  }): Observable<BillingSubscription> {
    return this.http.post<BillingSubscription>(
      `${this.baseUrl}/billing/verify`,
      request
    );
  }

  cancelBillingAtPeriodEnd(): Observable<BillingSubscription> {
    return this.http.post<BillingSubscription>(
      `${this.baseUrl}/billing/cancel-at-period-end`,
      {}
    );
  }

  aiVisibilityBusiness(): Observable<AiBusinessProfile | null> {
    return this.http.get<AiBusinessProfile | null>(
      `${this.baseUrl}/ai-visibility/business`
    );
  }

  saveAiVisibilityBusiness(
    business: AiBusinessProfile
  ): Observable<AiBusinessProfile> {
    return this.http.put<AiBusinessProfile>(
      `${this.baseUrl}/ai-visibility/business`,
      business
    );
  }

  aiVisibilityDashboard(): Observable<AiVisibilityDashboard> {
    return this.http.get<AiVisibilityDashboard>(
      `${this.baseUrl}/ai-visibility/dashboard`
    );
  }

  aiVisibilityProviders(): Observable<AiVisibilityProvider[]> {
    return this.http.get<AiVisibilityProvider[]>(
      `${this.baseUrl}/ai-visibility/providers`
    );
  }

  aiReferralBeaconSnippet(publicBusinessId: string): string {
    const endpoint = `${this.baseUrl.replace(/\/+$/, '')}/public/ai-referral-ping`;
    const encodedEndpoint = JSON.stringify(endpoint);
    const encodedBusinessId = JSON.stringify(publicBusinessId);
    return `<script>(function(){var r=document.referrer;if(!r)return;var u;try{u=new URL(r)}catch(e){return}var h=u.hostname.toLowerCase();var a=['chatgpt.com','perplexity.ai','gemini.google.com','copilot.microsoft.com'];if(!a.some(function(d){return h===d||h.endsWith('.'+d)}))return;var b=JSON.stringify({publicBusinessId:${encodedBusinessId},referrerUrl:u.origin,landingPath:location.pathname});navigator.sendBeacon(${encodedEndpoint},new Blob([b],{type:'text/plain'}))})();</script>`;
  }

  aiVisibilityPrompts(): Observable<AiVisibilityPrompt[]> {
    return this.http.get<AiVisibilityPrompt[]>(
      `${this.baseUrl}/ai-visibility/prompts`
    );
  }

  generateAiVisibilityPrompts(
    request: AiVisibilityPromptGeneration
  ): Observable<AiVisibilityPrompt[]> {
    return this.http.post<AiVisibilityPrompt[]>(
      `${this.baseUrl}/ai-visibility/prompts/generate`,
      request
    );
  }

  addAiVisibilityPrompt(request: {
    text: string;
    intent: AiPromptIntent;
  }): Observable<AiVisibilityPrompt> {
    return this.http.post<AiVisibilityPrompt>(
      `${this.baseUrl}/ai-visibility/prompts`,
      request
    );
  }

  archiveAiVisibilityPrompt(promptId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/ai-visibility/prompts/${encodeURIComponent(promptId)}`
    );
  }

  runAiVisibilityPrompts(
    request: AiVisibilityRunRequest
  ): Observable<AiVisibilityRunResult> {
    return this.http.post<AiVisibilityRunResult>(
      `${this.baseUrl}/ai-visibility/runs`,
      request
    );
  }

  aiVisibilityRunDetail(runId: string): Observable<AiVisibilityRunDetail> {
    return this.http.get<AiVisibilityRunDetail>(
      `${this.baseUrl}/ai-visibility/runs/${runId}`
    );
  }

  createAiVisibilityReviewActionFromRun(
    promptRunId: string,
    kind: 'visibility' | 'citation'
  ): Observable<AiVisibilityReviewAction> {
    return this.http.post<AiVisibilityReviewAction>(
      `${this.baseUrl}/ai-visibility/review-actions/from-run`,
      { promptRunId, kind }
    );
  }

  createAiVisibilityReviewActionFromFinding(
    findingId: number
  ): Observable<AiVisibilityReviewAction> {
    return this.http.post<AiVisibilityReviewAction>(
      `${this.baseUrl}/ai-visibility/review-actions/from-crawl-finding/${findingId}`,
      {}
    );
  }

  createOptimizationActionFromAiVisibilityReview(
    reviewActionId: string
  ): Observable<OptimizationAction> {
    return this.http.post<OptimizationAction>(
      `${this.baseUrl}/optimization-actions/from-ai-visibility-review/${reviewActionId}`,
      {}
    );
  }

  publicAiVisibilityCheck(
    request: PublicAiVisibilityCheckRequest
  ): Observable<PublicAiVisibilityCheckResponse> {
    return this.http.post<PublicAiVisibilityCheckResponse>(
      `${this.baseUrl}/public/ai-visibility-check`,
      request
    );
  }

  fetchCompetitorPage(url: string): Observable<CompetitorPageObservation> {
    return this.http.post<CompetitorPageObservation>(
      `${this.baseUrl}/keyword-research/competitor-page`,
      { url }
    );
  }

  searchMeasurementSnapshots(): Observable<SearchMeasurementSnapshot[]> {
    return this.http.get<SearchMeasurementSnapshot[]>(
      `${this.baseUrl}/search-measurements/snapshots`
    );
  }

  compareSearchMeasurements(
    beforeBatchId: number,
    afterBatchId: number
  ): Observable<SearchMeasurementComparison> {
    return this.http.get<SearchMeasurementComparison>(
      `${this.baseUrl}/search-measurements/compare`,
      { params: { beforeBatchId, afterBatchId } }
    );
  }

  optimizationActions(): Observable<OptimizationAction[]> {
    return this.http.get<OptimizationAction[]>(
      `${this.baseUrl}/optimization-actions`
    );
  }

  createOptimizationAction(
    recommendationId: number,
    draftText?: string
  ): Observable<OptimizationAction> {
    return this.http.post<OptimizationAction>(
      `${this.baseUrl}/optimization-actions/from-recommendation/${recommendationId}`,
      { draftText }
    );
  }

  saveOptimizationDraft(actionId: number, draftText: string): Observable<OptimizationAction> {
    return this.http.put<OptimizationAction>(
      `${this.baseUrl}/optimization-actions/${actionId}/draft`,
      { draftText }
    );
  }

  submitOptimizationAction(actionId: number): Observable<OptimizationAction> {
    return this.http.post<OptimizationAction>(
      `${this.baseUrl}/optimization-actions/${actionId}/submit`,
      {}
    );
  }

  reviewOptimizationAction(
    actionId: number,
    request: { approve: boolean; note: string | null; confirmHighRisk: boolean }
  ): Observable<OptimizationAction> {
    return this.http.post<OptimizationAction>(
      `${this.baseUrl}/optimization-actions/${actionId}/review`,
      request
    );
  }

  exportOptimizationAction(actionId: number): Observable<OptimizationExport> {
    return this.http.post<OptimizationExport>(
      `${this.baseUrl}/optimization-actions/${actionId}/export`,
      {}
    );
  }

  prepareWebsiteSourcePatch(actionId: number): Observable<WebsiteSourcePatch> {
    return this.http.post<WebsiteSourcePatch>(
      `${this.baseUrl}/optimization-actions/${actionId}/website-source-patch`,
      {}
    );
  }

  // ---------------------------------------------------
  // WEBSITE CRAWLING
  // ---------------------------------------------------

  /** Starts a bounded crawl and returns its persisted audit evidence. */
  crawlWebsite(
    request: CrawlRequest
  ): Observable<CrawlResponse> {
    return this.http.post<CrawlResponse>(
      `${this.baseUrl}/crawls`,
      request
    );
  }

  queueDeepCrawl(request: DeepCrawlRequest): Observable<CrawlRun> {
    return this.http.post<CrawlRun>(
      `${this.baseUrl}/crawls/deep`,
      request
    );
  }

  crawlRun(runId: number): Observable<CrawlResponse> {
    return this.http.get<CrawlResponse>(
      `${this.baseUrl}/crawls/${runId}`
    );
  }

  fetchPageContent(url: string): Observable<PageContentResponse> {
    return this.http.post<PageContentResponse>(
      `${this.baseUrl}/page-content`,
      { url }
    );
  }

  latestCrawl(): Observable<CrawlResponse | null> {
    return this.http.get<CrawlResponse | null>(
      `${this.baseUrl}/crawls/latest`
    );
  }

  crawlHistory(): Observable<CrawlRun[]> {
    return this.http.get<CrawlRun[]>(
      `${this.baseUrl}/crawls/history`
    );
  }

  indexCoverage(): Observable<IndexCoverageResponse> {
    return this.http.get<IndexCoverageResponse>(
      `${this.baseUrl}/index-coverage`
    );
  }

  inspectNextIndexCoverageBatch(siteUrl: string): Observable<IndexInspectionBatchResponse> {
    return this.http.post<IndexInspectionBatchResponse>(
      `${this.baseUrl}/index-coverage/inspect`,
      { siteUrl }
    );
  }

  createIndexCoverageAction(url: string, code: string): Observable<OptimizationAction> {
    return this.http.post<OptimizationAction>(
      `${this.baseUrl}/index-coverage/actions`,
      { url, code }
    );
  }

  // ---------------------------------------------------
  // FUTURE AUTOMATION INTEGRATION
  // ---------------------------------------------------

  /*
   * Applying optimization tasks and AI-generated content still
   * require an explicit supported integration and approval flow.
   */
}