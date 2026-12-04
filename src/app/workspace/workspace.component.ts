
import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  ViewEncapsulation,
  computed,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { finalize, switchMap, takeWhile, timer } from 'rxjs';

import { SeoService } from '../seo.service';
import {
  DatasetType,
  Opportunity
} from '../models';
import {
  ApiService,
  AppSettings,
  BacklinkSummary,
  CompetitorPageObservation,
  KeywordResearchCluster,
  GoogleStatus,
  SearchPerformance,
  SeoOpportunity,
  CrawlResponse,
  CrawlRun,
  DeepCrawlRequest,
  GoogleProperty,
  GoogleAutomationStatus,
  GoogleSyncHistoryEntry,
  SeoAnalysis,
  ConsolidationBlueprint,
  PageHeading,
  IndexCoverageResponse,
  IndexCoverageRoute,
  OptimizationAction,
  OptimizationExport,
  OutreachProspect,
  OutreachProspectRequest,
  OutreachStatus,
  PageContentResponse,
  BillingCheckout,
  BillingSubscription,
  BillingStatus,
  SearchMeasurementSnapshot,
  SearchMeasurementComparison
} from '../api.service';
import { PageReview, reviewPage } from '../page-review';
import { AuthSessionService } from '../auth-session.service';
import { BillingStatusCacheService } from '../billing-status-cache.service';
import { WorkspaceAccountSettingsComponent } from './features/account-settings/workspace-account-settings.component';
import { WorkspaceBillingComponent } from './features/billing/workspace-billing.component';
import { WorkspaceDashboardComponent } from './features/dashboard/workspace-dashboard.component';
import { WorkspaceSetupComponent } from './features/setup/workspace-setup.component';
import { WorkspaceSearchMeasurementsComponent } from './features/search-measurements/workspace-search-measurements.component';
import { WorkspaceOpportunitiesComponent } from './features/opportunities/workspace-opportunities.component';
import { WorkspaceTechnicalAuditComponent } from './features/technical-audit/workspace-technical-audit.component';
import { WorkspaceCannibalizationComponent } from './features/cannibalization/workspace-cannibalization.component';
import { WorkspaceKeywordResearchComponent } from './features/keyword-research/workspace-keyword-research.component';
import { WorkspaceBacklinksComponent } from './features/backlinks/workspace-backlinks.component';
import { WorkspaceGeoStudioComponent } from './features/geo-studio/workspace-geo-studio.component';
import { WorkspaceOptimizationQueueComponent } from './features/optimization-queue/workspace-optimization-queue.component';
import { WorkspaceOutreachComponent } from './features/outreach/workspace-outreach.component';
import { WorkspaceAiVisibilityComponent } from './features/ai-visibility/workspace-ai-visibility.component';

interface RazorpayCheckoutResponse {
  razorpay_subscription_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutError {
  description?: string;
}

interface RazorpayCheckoutInstance {
  open(): void;
  on(event: 'payment.failed', handler: (response: { error?: RazorpayCheckoutError }) => void): void;
}

interface RazorpayCheckoutOptions {
  key: string;
  subscription_id: string;
  name: string;
  description: string;
  currency: 'INR' | 'USD';
  handler(response: RazorpayCheckoutResponse): void;
  modal: { ondismiss(): void };
  theme: { color: string };
}

interface RazorpayCheckoutConstructor {
  new (options: RazorpayCheckoutOptions): RazorpayCheckoutInstance;
}

declare global {
  interface Window {
    Razorpay?: RazorpayCheckoutConstructor;
  }
}

function isOpportunity(value: unknown): value is Opportunity {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Partial<Opportunity>;
  return typeof candidate.query === 'string' &&
    typeof candidate.clicks === 'number' &&
    typeof candidate.impressions === 'number' &&
    typeof candidate.ctr === 'number' &&
    typeof candidate.position === 'number' &&
    typeof candidate.score === 'number' &&
    typeof candidate.action === 'string' &&
    typeof candidate.confidence === 'string' &&
    typeof candidate.source === 'string';
}

function keywordTopicTokens(value: string): Set<string> {
  return new Set(
    value.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []
  );
}

@Component({
  selector: 'app-workspace',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    RouterLinkActive,
    LucideAngularModule,
    WorkspaceAccountSettingsComponent,
    WorkspaceBillingComponent,
    WorkspaceDashboardComponent,
    WorkspaceSetupComponent,
    WorkspaceSearchMeasurementsComponent,
    WorkspaceOpportunitiesComponent,
    WorkspaceTechnicalAuditComponent,
    WorkspaceCannibalizationComponent,
    WorkspaceKeywordResearchComponent,
    WorkspaceBacklinksComponent,
    WorkspaceGeoStudioComponent,
    WorkspaceOptimizationQueueComponent,
    WorkspaceOutreachComponent,
    WorkspaceAiVisibilityComponent
  ],
  templateUrl: './workspace.component.html',
  encapsulation: ViewEncapsulation.None,
  styleUrls: [
    './styles/workspace.component.css',
    './styles/workspace.automation.css',
    './styles/workspace.dashboard.css',
    './styles/workspace.keyword-research.css',
    './styles/workspace.search-intelligence-v2.css',
    './styles/workspace.billing.css',
    './styles/workspace.typography.css',
    './styles/workspace.navigation.css'
  ]
})
export class WorkspaceComponent {
  readonly seo = inject(SeoService);

  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authSession = inject(AuthSessionService);
  private readonly billingStatusCache = inject(BillingStatusCacheService);
  private readonly billingOwnerUserId = this.authSession.userProfile?.userId ?? null;
  readonly accountProfile = this.authSession.userProfile;

  // =====================================================
  // APPLICATION STATE
  // =====================================================

  readonly view = signal('dashboard');
  readonly dark = signal(false);

  signOut(): void {
    this.authSession.logout();
  }

  readonly selectedFile = signal('');
  readonly uploadError = signal('');
  readonly uploadSuccess = signal('');
  measurementCsvSiteUrl = '';
  measurementCsvStartDate = '';
  measurementCsvEndDate = '';

  readonly saving = signal(false);
  readonly saveMessage = signal('');
  readonly websiteFaviconError = signal(false);

  readonly google = signal<GoogleStatus>({
    configured: false,
    message: 'Checking local configuration…'
  });
  readonly googleProperties = signal<GoogleProperty[]>([]);
  readonly selectedGoogleProperty = signal('');
  readonly googleAutomation = signal<GoogleAutomationStatus | null>(null);
  readonly googleAutomationEnabled = signal(false);
  readonly savingGoogleAutomation = signal(false);
  readonly googleAutomationMessage = signal('');
  readonly googleSyncHistory = signal<GoogleSyncHistoryEntry[]>([]);
  readonly syncingGoogle = signal(false);
  readonly googleSyncMessage = signal('');
  googleStartDate = this.dateDaysAgo(32);
  googleEndDate = this.dateDaysAgo(3);

  readonly draft = signal('');
  readonly studioOpportunity = signal<Opportunity | null>(null);
  readonly studioFetchedPage = signal<PageContentResponse | null>(null);
  readonly studioPageReview = signal<PageReview | null>(null);
  readonly studioProposedTitle = signal('');
  readonly studioProposedMetaDescription = signal('');
  readonly fetchingStudioPage = signal(false);
  readonly studioPageFetchMessage = signal('');
  readonly studioPageFetchError = signal('');
  readonly studioCopyMessage = signal('');
  studioTargetUrl = '';
  studioTargetQuery = '';
  studioSourceText = '';

  readonly crawling = signal(false);
  readonly deepCrawling = signal(false);
  readonly deepCrawlLimit = signal<250 | 500>(250);
  readonly crawlMessage = signal('');
  readonly crawlError = signal('');
  readonly crawlSnapshot = signal<CrawlResponse | null>(null);
  readonly crawlHistory = signal<CrawlRun[]>([]);
  private readonly destroyRef = inject(DestroyRef);
  readonly openAuditFindingCount = computed(() =>
    (this.crawlSnapshot()?.findings ?? [])
      .filter(finding => finding.status !== 'Resolved')
      .length
  );
  readonly auditFindingSeverity = signal<'All' | 'Critical' | 'High' | 'Medium' | 'Low'>('All');
  readonly auditFindingStatus = signal<'Open' | 'Resolved' | 'All'>('Open');
  readonly visibleAuditFindings = computed(() => {
    const findings = this.crawlSnapshot()?.findings ?? [];
    const severity = this.auditFindingSeverity();
    const status = this.auditFindingStatus();
    return findings.filter(finding =>
      (severity === 'All' || finding.severity === severity) &&
      (status === 'All' ||
        (status === 'Resolved'
          ? finding.status === 'Resolved'
          : finding.status !== 'Resolved'))
    );
  });
  readonly auditFindingSeverityCounts = computed(() => {
    const openFindings = (this.crawlSnapshot()?.findings ?? [])
      .filter(finding => finding.status !== 'Resolved');
    return {
      Critical: openFindings.filter(finding => finding.severity === 'Critical').length,
      High: openFindings.filter(finding => finding.severity === 'High').length,
      Medium: openFindings.filter(finding => finding.severity === 'Medium').length,
      Low: openFindings.filter(finding => finding.severity === 'Low').length
    };
  });
  auditFindingSeverityBarWidth(severity: 'Critical' | 'High' | 'Medium' | 'Low'): number {
    const counts = this.auditFindingSeverityCounts();
    const maximum = Math.max(counts.Critical, counts.High, counts.Medium, counts.Low);
    return maximum > 0 ? counts[severity] / maximum * 100 : 0;
  }
  readonly checkedCrawlRoutes = computed(() =>
    (this.crawlSnapshot()?.routes ?? []).filter(route => route.checkState !== 'NotChecked')
  );
  readonly indexCoverage = signal<IndexCoverageResponse | null>(null);
  readonly checkingGoogleIndex = signal(false);
  readonly indexCoverageMessage = signal('');
  readonly indexCoverageError = signal('');
  readonly indexCoverageSearch = signal('');
  readonly indexCoverageFilter = signal('all');
  readonly indexCoveragePage = signal(0);
  readonly indexCoveragePageSize = 10;
  readonly filteredIndexCoverageRoutes = computed(() => {
    const coverage = this.indexCoverage();
    const search = this.indexCoverageSearch().trim().toLowerCase();
    const filter = this.indexCoverageFilter();
    return (coverage?.routes ?? []).filter(route => {
      const inspection = route.googleInspection;
      const matchesSearch = !search ||
        route.url.toLowerCase().includes(search) ||
        route.discoverySource.toLowerCase().includes(search) ||
        (inspection?.coverageState ?? '').toLowerCase().includes(search) ||
        (inspection?.indexingState ?? '').toLowerCase().includes(search);
      const matchesFilter =
        filter === 'all' ||
        (filter === 'not-checked' && inspection === null) ||
        (filter === 'indexed' && inspection?.verdict === 'PASS') ||
        (filter === 'excluded' && inspection?.verdict === 'FAIL') ||
        (filter === 'needs-review' && route.recommendation !== null) ||
        (filter === 'check-error' && Boolean(inspection?.error));
      return matchesSearch && matchesFilter;
    });
  });
  readonly visibleIndexCoverageRoutes = computed(() => {
    const start = this.activeIndexCoveragePage() * this.indexCoveragePageSize;
    return this.filteredIndexCoverageRoutes().slice(start, start + this.indexCoveragePageSize);
  });
  readonly indexCoveragePageCount = computed(() =>
    Math.max(1, Math.ceil(this.filteredIndexCoverageRoutes().length / this.indexCoveragePageSize))
  );
  readonly activeIndexCoveragePage = computed(() =>
    Math.min(this.indexCoveragePage(), this.indexCoveragePageCount() - 1)
  );
  readonly indexCoverageRangeStart = computed(() =>
    this.filteredIndexCoverageRoutes().length
      ? this.activeIndexCoveragePage() * this.indexCoveragePageSize + 1
      : 0
  );
  readonly indexCoverageRangeEnd = computed(() =>
    Math.min(
      (this.activeIndexCoveragePage() + 1) * this.indexCoveragePageSize,
      this.filteredIndexCoverageRoutes().length
    )
  );
  readonly googleInspectionCount = computed(() =>
    (this.indexCoverage()?.routes ?? []).filter(route =>
      route.googleInspection !== null && !route.googleInspection.error).length
  );
  readonly googleIndexedCount = computed(() =>
    (this.indexCoverage()?.routes ?? []).filter(route =>
      route.googleInspection?.verdict === 'PASS').length
  );
  readonly googleExcludedCount = computed(() =>
    (this.indexCoverage()?.routes ?? []).filter(route =>
      route.googleInspection?.verdict === 'FAIL').length
  );
  readonly googleUnknownCount = computed(() =>
    (this.indexCoverage()?.routes ?? []).filter(route =>
      !route.googleInspection || Boolean(route.googleInspection.error)).length
  );

  readonly loadingOpportunities = signal(false);
  readonly opportunityMessage = signal('');

  readonly apiAvailable = signal(false);
  readonly billingStatus = signal<BillingStatus | null>(
    this.billingStatusCache.get(this.billingOwnerUserId)
  );
  readonly billingAccess = signal<boolean | null>(
    this.billingStatus()?.hasActiveSubscription ?? null
  );
  readonly billingLoading = signal(false);
  readonly billingBusy = signal(false);
  readonly billingCurrency = signal<'INR'>('INR');
  readonly billingError = signal('');
  readonly billingMessage = signal('');
  readonly billingEntitlementLabels: Record<string, string> = {
    'workspace.access': 'Full workspace access',
    'site.setup': 'Website setup and configuration',
    'search.performance': 'Search Console performance and imports',
    'keyword.research': 'Keyword research',
    'technical.audit': 'Technical audits and site crawls',
    'geo.studio': 'GEO Studio and page review',
    'competitor.analysis': 'Competitor page comparisons',
    'backlinks.analysis': 'Backlink analysis',
    'optimization.workflows': 'Optimization and review workflows',
    outreach: 'Outreach workflow',
    automation: 'Search Console automation'
  };
  private razorpayScriptPromise: Promise<void> | null = null;
  readonly backlinkSummary = signal<BacklinkSummary | null>(null);
  readonly loadingBacklinkSummary = signal(false);
  readonly backlinkError = signal('');
  readonly competitorPage = signal<CompetitorPageObservation | null>(null);
  readonly loadingCompetitorPage = signal(false);
  readonly competitorPageError = signal('');
  readonly competitorOwnPage = signal<PageContentResponse | null>(null);
  readonly loadingCompetitorOwnPage = signal(false);
  readonly competitorOwnPageError = signal('');
  competitorPageUrl = '';
  competitorOwnPageUrl = '';
  private competitorPageRequestId = 0;
  private competitorOwnPageRequestId = 0;
  readonly competitorCompareRoutes = computed(() =>
    (this.seoAnalysis()?.routes ?? []).filter(route =>
      route.checkState === 'Checked' &&
      route.httpStatusCode !== null &&
      route.httpStatusCode >= 200 &&
      route.httpStatusCode < 300
    )
  );
  readonly keywordClusterSearch = signal('');
  readonly visibleKeywordClusters = computed(() => {
    const clusters = this.seoAnalysis()?.keywordClusters ?? [];
    const term = this.keywordClusterSearch().trim().toLowerCase();
    if (!term) {
      return clusters;
    }

    return clusters.filter(cluster =>
      cluster.label.toLowerCase().includes(term) ||
      cluster.topicTerms.some(topicTerm => topicTerm.toLowerCase().includes(term)) ||
      cluster.topQueries.some(query => query.query.toLowerCase().includes(term)) ||
      cluster.pages.some(page =>
        page.url.toLowerCase().includes(term) ||
        (page.title ?? '').toLowerCase().includes(term) ||
        (page.h1 ?? '').toLowerCase().includes(term)
      )
    );
  });
  readonly competitorRelatedQueryGroups = computed(() => {
    const competitor = this.competitorPage();
    const analysis = this.seoAnalysis();
    if (!competitor || !analysis) {
      return [];
    }

    const competitorTerms = keywordTopicTokens(
      `${competitor.title ?? ''} ${competitor.metaDescription ?? ''} ${competitor.headingOutline.map(heading => heading.text).join(' ')}`
    );
    const selectedPage = this.competitorOwnPageUrl.trim();
    const normalizeUrl = (value: string) => {
      try {
        const url = new URL(value);
        url.hash = '';
        if (url.pathname.length > 1) {
          url.pathname = url.pathname.replace(/\/+$/, '');
        }
        return url.href.toLowerCase();
      } catch {
        return value.trim().replace(/\/+$/, '').toLowerCase();
      }
    };

    return (this.seoAnalysis()?.keywordClusters ?? [])
      .map(cluster => {
        const clusterTerms = new Set([
          ...cluster.topicTerms,
          ...cluster.topQueries.flatMap(query => [...keywordTopicTokens(query.query)])
        ]);
        const sharedTerms = [...clusterTerms].filter(term => competitorTerms.has(term));
        const matchedTerms = sharedTerms.length >= 2 ||
          sharedTerms.some(term => term.length >= 7)
          ? sharedTerms
          : [];
        if (!matchedTerms.length) {
          return null;
        }

        const matchingPage = selectedPage
          ? cluster.pages.find(page => normalizeUrl(page.url) === normalizeUrl(selectedPage))
          : undefined;
        return {
          cluster,
          sharedTerms: matchedTerms,
          pageMapping: matchingPage ?? null
        };
      })
      .filter((candidate): candidate is {
        cluster: KeywordResearchCluster;
        sharedTerms: string[];
        pageMapping: KeywordResearchCluster['pages'][number] | null;
      } => candidate !== null)
      .sort((first, second) =>
        (second.pageMapping?.impressions ?? second.cluster.impressions) -
        (first.pageMapping?.impressions ?? first.cluster.impressions)
      );
  });
  // =====================================================
  // BACKEND SEARCH CONSOLE DATA
  // =====================================================

  readonly backendDashboard = signal<SearchPerformance | null>(null);

  readonly backendOpportunities = signal<Opportunity[] | null>(null);
  readonly seoAnalysis = signal<SeoAnalysis | null>(null);
  readonly loadingSeoAnalysis = signal(false);
  readonly seoAnalysisMessage = signal('');
  readonly consolidationBlueprint = signal<ConsolidationBlueprint | null>(null);
  readonly consolidationBlueprintLoading = signal(false);
  readonly consolidationBlueprintError = signal('');
  readonly consolidationBlueprintExportMessage = signal('');
  readonly consolidationPageOutlines = signal<Record<string, {
    loading: boolean;
    headings: PageHeading[];
    error: string;
  }>>({});
  private consolidationBlueprintRequestId = 0;

  // =====================================================
  // WEBSITE CONFIGURATION
  // =====================================================

  settings: AppSettings = {
    brandName: '',
    websiteUrl: '',
    sitemapUrl: '',
    tone: 'Technical Authoritative'
  };

  get websiteFaviconUrl(): string | null {
    return this.googleFaviconUrl(this.settings.websiteUrl);
  }

  googleFaviconUrl(siteUrl: string | null | undefined): string | null {
    const value = siteUrl?.trim().replace(/^sc-domain:/i, '');
    if (!value) {
      return null;
    }

    try {
      const url = new URL(
        /^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `https://${value}`
      );
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        return null;
      }

      return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(url.hostname)}&sz=64`;
    } catch {
      return null;
    }
  }

  updateWebsiteUrl(value: string): void {
    this.settings.websiteUrl = value;
    this.websiteFaviconError.set(false);
  }

  crawlUrl = '';

  // =====================================================
  // WORKSPACE NAVIGATION
  // =====================================================

  readonly importSlots: {
    type: DatasetType;
    label: string;
    description: string;
    required: string;
  }[] = [
    {
      type: 'queries',
      label: 'Queries',
      description: 'Discover search demand and query-level opportunities.',
      required: 'Top queries, Clicks, Impressions, CTR, Position'
    },
    {
      type: 'pages',
      label: 'Pages',
      description: 'Identify pages that need better search visibility.',
      required: 'Top pages, Clicks, Impressions, CTR, Position'
    },
    {
      type: 'query-page',
      label: 'Query + Page',
      description: 'Connect queries to their ranking URLs.',
      required: 'Query, Page, Clicks, Impressions, CTR, Position'
    },
    {
      type: 'countries',
      label: 'Countries',
      description: 'Understand search visibility by country.',
      required: 'Country, Clicks, Impressions, CTR, Position'
    },
    {
      type: 'devices',
      label: 'Devices',
      description: 'Compare mobile, desktop, and tablet performance.',
      required: 'Device, Clicks, Impressions, CTR, Position'
    },
    {
      type: 'dates',
      label: 'Dates',
      description: 'Measure daily search visibility over time.',
      required: 'Date, Clicks, Impressions, CTR, Position'
    }
  ];

  readonly nav = [
    ['dashboard', 'layout-dashboard', 'Overview', 'search.performance'],
    ['setup', 'settings', 'Setup & data', 'site.setup'],
    ['technical-audit', 'shield-check', 'Technical audit', 'technical.audit'],
    ['cannibalization', 'git-branch', 'Cannibalization', 'search.performance'],
    ['opportunities', 'target', 'Opportunities', 'search.performance'],
    ['keyword-research', 'search', 'Keyword research', 'keyword.research'],
    ['search-measurements', 'chart-no-axes-combined', 'Search measurement', 'search.performance'],
    ['backlinks', 'link-2', 'Backlinks', 'backlinks.analysis'],
    ['geo-studio', 'sparkles', 'GEO studio', 'geo.studio'],
    ['optimization-queue', 'list-checks', 'Optimization queue', 'optimization.workflows'],
    ['outreach', 'send', 'Outreach', 'outreach'],
    ['ai-visibility', 'scan-search', 'AI Search Visibility', 'geo.studio']
  ] as const;

  isAiVisibilityMode(): boolean {
    return this.view() === 'ai-visibility';
  }

  // =====================================================
  // SEARCH DATA
  // =====================================================

  /**
   * Prefer opportunities returned by the backend.
   * Fall back to the existing browser-side analysis if
   * the backend has not returned usable data.
   */
  readonly opportunities = computed(() =>
    this.backendOpportunities() ?? this.seo.opportunities()
  );

  /**
   * Prefer the backend dashboard when it contains actual
   * Search Console measurements. Otherwise, preserve the
   * existing browser-side calculation.
   *
   * CTR is represented as a percentage, not a fraction.
   * For example, 14 clicks / 10,191 impressions = 0.137%.
   */
  readonly dashboardSummary = computed(() => {
    const backend = this.backendDashboard();

    if (backend?.hasData) {
      return {
        clicks: backend.clicks ?? 0,
        impressions: backend.impressions ?? 0,
        ctr: backend.ctr ?? 0,
        position: backend.position ?? 0
      };
    }
    return {
      clicks: 0,
      impressions: 0,
      ctr: 0,
      position: 0
    };
  });

  readonly dashboardTrend = computed(() => {
    const days = (this.backendDashboard()?.dailyPerformance ?? []).slice(-14);
    const maxImpressions = Math.max(...days.map(day => day.impressions), 0);
    return days.map(day => ({
      ...day,
      height: maxImpressions > 0
        ? Math.max(day.impressions / maxImpressions * 100, 3)
        : 3
    }));
  });

  readonly impressionGrowth = computed(() => {
    const target = this.seo.targetDailyImpressions();
    const dailyImpressions = this.backendDashboard()?.currentDailyImpressions ?? null;
    return {
      target,
      currentDailyImpressions: dailyImpressions,
      remaining: dailyImpressions === null
        ? null
        : Math.max(target - dailyImpressions, 0),
      progressPercentage: dailyImpressions === null || target <= 0
        ? null
        : Math.min(dailyImpressions / target * 100, 100)
    };
  });

  readonly hasRealData = computed(() =>
    this.backendDashboard()?.hasData === true
  );

  readonly searchDataSource = computed(() => {
    const dashboard = this.backendDashboard();
    if (dashboard?.hasData) {
      return dashboard.source === 'LIVE'
        ? 'Live Google Search Console'
        : 'Imported Search Console CSV';
    }

    return this.seo.dataOrigin();
  });

  // =====================================================
  // WORKFLOW STATE
  // =====================================================

  readonly queue = signal<OptimizationAction[]>([]);
  readonly queueMessage = signal('');
  readonly queueError = signal('');
  readonly queueBusy = signal(false);
  readonly measurementSnapshots = signal<SearchMeasurementSnapshot[]>([]);
  readonly measurementLoading = signal(false);
  readonly measurementBeforeId = signal('');
  readonly measurementAfterId = signal('');
  readonly measurementComparison = signal<SearchMeasurementComparison | null>(null);
  readonly measurementBusy = signal(false);
  readonly measurementError = signal('');
  private readonly routeRecommendationDrafts = new Map<
    number,
    {
      title: string;
      metaDescription: string;
      observedQuery: string;
      hasObservedMetaDescription: boolean;
    }
  >();
  private workspaceDataInitialized = false;
  readonly outreachProspects = signal<OutreachProspect[]>([]);
  readonly outreachLoading = signal(false);
  readonly outreachSaving = signal(false);
  readonly outreachError = signal('');
  readonly outreachMessage = signal('');
  readonly outreachEditingId = signal<number | null>(null);
  readonly outreachStatuses: OutreachStatus[] = [
    'Researching',
    'Qualified',
    'Draft ready',
    'Contacted',
    'Replied',
    'Won',
    'Closed'
  ];
  outreachForm: OutreachProspectRequest = this.emptyOutreachForm();
  readonly outreachPipelineSummary = computed(() => {
    const prospects = this.outreachProspects();
    return {
      total: prospects.length,
      qualified: prospects.filter(item => item.status === 'Qualified' || item.status === 'Draft ready').length,
      active: prospects.filter(item => item.status === 'Contacted' || item.status === 'Replied').length,
      won: prospects.filter(item => item.status === 'Won').length
    };
  });

  // =====================================================
  // INITIALIZATION
  // =====================================================

  constructor() {
    this.route.data.subscribe(data => {
      const currentView = data['view'] || 'dashboard';
      this.view.set(currentView);
      if (this.billingAccess() === true) {
        this.initializeWorkspaceData();
        this.loadCurrentViewData(currentView);
      }
      if (!this.billingStatus() ||
          currentView === 'billing' ||
          currentView === 'account-settings') {
        this.loadBillingStatus();
      }
    });

    this.route.queryParamMap.subscribe(params => {
      const result = params.get('google');
      if (result) {
        const messages: Record<string, string> = {
          connected: 'Google connected. Choose a Search Console property to load live data.',
          denied: 'Google authorization was cancelled.',
          'invalid-state': 'Google authorization could not be verified. Please try again.',
          'missing-code': 'Google did not return an authorization code.',
          'exchange-failed': 'Google authorization succeeded, but token exchange failed. Check backend logs and OAuth redirect settings.'
        };
        this.googleSyncMessage.set(messages[result] ?? 'Google connection returned an unknown status.');
      }
    });

  }

  loadBillingStatus(): void {
    this.billingLoading.set(true);
    this.billingError.set('');
    this.api.billingStatus()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.billingLoading.set(false))
      )
      .subscribe({
        next: status => {
          this.billingStatus.set(status);
          this.billingAccess.set(status.hasActiveSubscription);
          this.billingStatusCache.set(this.billingOwnerUserId, status);
          if (status.hasActiveSubscription) {
            this.initializeWorkspaceData();
            this.loadCurrentViewData(this.view());
          }
        },
        error: error => {
          this.billingAccess.set(false);
          this.billingStatusCache.clear(this.billingOwnerUserId);
          this.billingError.set(
            this.billingErrorMessage(error, 'Unable to load billing information.')
          );
        }
      });
  }

  private initializeWorkspaceData(): void {
    if (this.workspaceDataInitialized) {
      return;
    }
    this.workspaceDataInitialized = true;

    this.api.getSettings().subscribe({
      next: settings => {
        this.settings = settings;
        this.crawlUrl = settings.websiteUrl;
        this.apiAvailable.set(true);
      },
      error: () => {
        this.apiAvailable.set(false);
        this.saveMessage.set(
          'The workspace API is unavailable. Refresh the page or try again later.'
        );
      }
    });

    this.refreshGoogleStatus();
    this.refreshSearchData();
    this.refreshLatestCrawl();
    this.refreshIndexCoverage();
    this.refreshOptimizationQueue();
    this.refreshMeasurementSnapshots();
  }

  private loadCurrentViewData(currentView: string): void {
    if (currentView === 'backlinks') {
      this.loadBacklinkSummary();
    }

    if (currentView === 'outreach') {
      this.loadOutreachProspects();
    }

    if (currentView !== 'geo-studio') {
      return;
    }

    const selectedOpportunity =
      this.router.getCurrentNavigation()?.extras.state?.['selectedOpportunity'];
    if (isOpportunity(selectedOpportunity)) {
      this.studioOpportunity.set(selectedOpportunity);
      this.studioTargetUrl = selectedOpportunity.page ?? '';
      this.studioTargetQuery = selectedOpportunity.query;
      this.studioSourceText = '';
      this.studioFetchedPage.set(null);
      this.studioPageReview.set(null);
      this.studioProposedTitle.set('');
      this.studioProposedMetaDescription.set('');
      if (this.studioTargetUrl) {
        this.fetchStudioPageAndBuildBrief();
      } else {
        this.studioPageFetchError.set(
          'No ranking page was attached to this opportunity. Enter a URL from your configured website and fetch it to continue.'
        );
        this.updateOpportunityBrief();
      }
      return;
    }

    this.studioOpportunity.set(null);
    this.studioFetchedPage.set(null);
    this.studioPageReview.set(null);
    this.studioProposedTitle.set('');
    this.studioProposedMetaDescription.set('');
    this.studioTargetUrl = '';
    this.studioTargetQuery = '';
    this.studioSourceText = '';
    this.studioPageFetchError.set('');
    this.studioPageFetchMessage.set('');
    this.draft.set('');
  }

  startBillingCheckout(): void {
    if (this.billingBusy()) {
      return;
    }

    this.billingBusy.set(true);
    this.billingError.set('');
    this.billingMessage.set('');
    this.api.startBillingSubscription(this.billingCurrency())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.billingBusy.set(false))
      )
      .subscribe({
        next: checkout => void this.openRazorpayCheckout(checkout),
        error: error => {
          this.billingError.set(
            this.billingErrorMessage(error, 'Unable to start the subscription checkout.')
          );
        }
      });
  }

  cancelBillingAtPeriodEnd(): void {
    if (this.billingBusy() || !window.confirm(
      'Schedule this subscription to cancel at the end of the current billing period?'
    )) {
      return;
    }

    this.billingBusy.set(true);
    this.billingError.set('');
    this.billingMessage.set('');
    this.api.cancelBillingAtPeriodEnd()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.billingBusy.set(false))
      )
      .subscribe({
        next: () => {
          this.billingMessage.set(
            'Cancellation is scheduled for the end of the current billing period.'
          );
          this.loadBillingStatus();
        },
        error: error => {
          this.billingError.set(
            this.billingErrorMessage(error, 'Unable to schedule cancellation.')
          );
        }
      });
  }

  selectedBillingPlanConfigured(): boolean {
    return this.billingStatus()?.plans.find(
      plan => plan.currency === this.billingCurrency()
    )?.checkoutConfigured ?? false;
  }

  hasBillingEntitlement(entitlement: string): boolean {
    return entitlement === 'billing' ||
      (this.billingStatus()?.currentEntitlements.includes(entitlement) ?? false);
  }

  accountSubscription(): BillingSubscription | null {
    const history = this.billingStatus()?.subscriptionHistory ?? [];
    return history.find(item =>
      item.status === 'Active' || item.status === 'CancelScheduled'
    ) ?? history[0] ?? null;
  }

  billingSubscriptionPrice(subscription: BillingSubscription | null): string {
    if (!subscription) {
      return '₹2,000 INR';
    }

    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: subscription.currency,
      maximumFractionDigits: 2
    }).format(subscription.amountMinor / 100);
  }

  currentViewEntitlementAvailable(): boolean {
    const navItem = this.nav.find(item => item[0] === this.view());
    return !navItem || this.hasBillingEntitlement(navItem[3]);
  }

  billingPlanFeatures(): string[] {
    return (this.billingStatus()?.plans[0]?.entitlements ?? [])
      .filter(entitlement => entitlement !== 'workspace.access');
  }

  currentBillingFeatures(): string[] {
    return (this.billingStatus()?.currentEntitlements ?? [])
      .filter(entitlement => entitlement !== 'workspace.access');
  }

  billingEntitlementLabel(entitlement: string): string {
    return this.billingEntitlementLabels[entitlement] ?? entitlement;
  }

  private async openRazorpayCheckout(checkout: BillingCheckout): Promise<void> {
    try {
      await this.ensureRazorpayCheckout();
      const Razorpay = window.Razorpay;
      if (!Razorpay) {
        throw new Error('Razorpay Checkout did not finish loading. Please try again.');
      }

      const instance = new Razorpay({
        key: checkout.keyId,
        subscription_id: checkout.subscriptionId,
        name: 'IgKnight Search Intelligence',
        description: `Monthly subscription (${checkout.currency})`,
        currency: checkout.currency,
        theme: { color: '#ff7927' },
        modal: {
          ondismiss: () => {
            this.billingMessage.set(
              'Checkout was closed. If you authorized the subscription, refresh status while Razorpay confirms it.'
            );
            this.loadBillingStatus();
          }
        },
        handler: response => {
          this.billingBusy.set(true);
          this.billingError.set('');
          this.billingMessage.set('');
          this.api.verifyBillingCheckout({
            subscriptionId: response.razorpay_subscription_id,
            paymentId: response.razorpay_payment_id,
            signature: response.razorpay_signature
          })
            .pipe(
              takeUntilDestroyed(this.destroyRef),
              finalize(() => this.billingBusy.set(false))
            )
            .subscribe({
              next: () => {
                this.billingMessage.set(
                  'Checkout signature verified. Subscription activation is confirmed separately by Razorpay webhook.'
                );
                this.loadBillingStatus();
              },
              error: error => {
                this.billingError.set(
                  this.billingErrorMessage(error, 'Checkout could not be verified.')
                );
                this.loadBillingStatus();
              }
            });
        }
      });
      instance.on('payment.failed', response => {
        this.billingError.set(
          response.error?.description ?? 'Razorpay could not complete this payment. Check the subscription status before retrying.'
        );
        this.loadBillingStatus();
      });
      this.billingBusy.set(false);
      instance.open();
    } catch (error) {
      this.billingBusy.set(false);
      this.billingError.set(
        error instanceof Error ? error.message : 'Unable to open Razorpay Checkout.'
      );
    }
  }

  private ensureRazorpayCheckout(): Promise<void> {
    if (window.Razorpay) {
      return Promise.resolve();
    }
    if (this.razorpayScriptPromise) {
      return this.razorpayScriptPromise;
    }

    this.razorpayScriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => window.Razorpay
        ? resolve()
        : reject(new Error('Razorpay Checkout loaded without its payment interface.'));
      script.onerror = () => reject(
        new Error('Razorpay Checkout could not be loaded. Check your connection and try again.')
      );
      document.head.appendChild(script);
    }).catch(error => {
      this.razorpayScriptPromise = null;
      throw error;
    });
    return this.razorpayScriptPromise;
  }

  private billingErrorMessage(error: unknown, fallback: string): string {
    if (typeof error === 'object' && error !== null && 'error' in error) {
      const response = (error as { error?: { error?: string; detail?: string; message?: string } }).error;
      if (typeof response?.error === 'string') {
        return response.error;
      }
      if (typeof response?.detail === 'string') {
        return response.detail;
      }
      if (typeof response?.message === 'string') {
        return response.message;
      }
    }
    return fallback;
  }

  // =====================================================
  // BACKEND DASHBOARD AND OPPORTUNITIES
  // =====================================================

  /**
   * Loads current search performance and opportunities
   * from the local ASP.NET Core backend.
   *
   * If either request fails, its corresponding backend
   * state is cleared so the existing local fallback can
   * be used instead.
   */
  refreshSearchData(): void {
    this.api.dashboard().subscribe({
      next: dashboard => {
        this.backendDashboard.set(dashboard);
      },
      error: () => {
        this.backendDashboard.set(null);
      }
    });

    this.loadingOpportunities.set(true);
    this.opportunityMessage.set('');
    this.api.opportunities().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loadingOpportunities.set(false))
    ).subscribe({
      next: rows => {
        this.backendOpportunities.set(
          rows.map(row => this.mapOpportunity(row))
        );
        this.opportunityMessage.set('');
      },
      error: (error: unknown) => {
        this.backendOpportunities.set(null);
        this.opportunityMessage.set(
          this.billingErrorMessage(error, 'Could not load Search Console opportunities. Locally available results may be incomplete.')
        );
      }
    });
    this.refreshSeoAnalysis();
  }

  loadBacklinkSummary(): void {
    this.loadingBacklinkSummary.set(true);
    this.backlinkError.set('');
    this.api.backlinkSummary().pipe(
      finalize(() => this.loadingBacklinkSummary.set(false))
    ).subscribe({
      next: summary => {
        this.backlinkSummary.set(summary);
        this.backlinkError.set('');
      },
      error: error => {
        this.backlinkSummary.set(null);
        this.backlinkError.set(
          error?.error?.detail ??
          error?.error?.error ??
          'Could not load Open Page Rank data. Check the backend connection and provider configuration.'
        );
      }
    });
  }

  fetchCompetitorPage(): void {
    const requestId = ++this.competitorPageRequestId;
    ++this.competitorOwnPageRequestId;
    this.loadingCompetitorOwnPage.set(false);
    const url = this.competitorPageUrl.trim();
    this.competitorPage.set(null);
    this.competitorPageError.set('');
    this.competitorOwnPage.set(null);
    this.competitorOwnPageError.set('');
    if (!url) {
      this.competitorPageError.set('Enter a public competitor page URL to compare observed topics.');
      return;
    }

    this.loadingCompetitorPage.set(true);
    this.api.fetchCompetitorPage(url).pipe(
      finalize(() => {
        if (requestId === this.competitorPageRequestId) {
          this.loadingCompetitorPage.set(false);
        }
      })
    ).subscribe({
      next: page => {
        if (requestId !== this.competitorPageRequestId) {
          return;
        }

        this.competitorPage.set(page);
        this.competitorPageUrl = page.finalUrl;
        if (!this.competitorOwnPageUrl) {
          const topPage = [...this.competitorCompareRoutes()]
            .sort((first, second) => second.impressions - first.impressions)[0];
          this.competitorOwnPageUrl = topPage?.url ?? '';
        }
        this.fetchSelectedCompetitorOwnPage();
      },
      error: error => {
        if (requestId !== this.competitorPageRequestId) {
          return;
        }

        this.competitorPageError.set(
          error?.error?.detail ??
          error?.error?.error ??
          'Could not inspect this public competitor page.'
        );
      }
    });
  }

  fetchSelectedCompetitorOwnPage(): void {
    const requestId = ++this.competitorOwnPageRequestId;
    this.loadingCompetitorOwnPage.set(false);
    const url = this.competitorOwnPageUrl.trim();
    this.competitorOwnPage.set(null);
    this.competitorOwnPageError.set('');
    if (!this.competitorPage()) {
      return;
    }
    if (!url) {
      this.competitorOwnPageError.set(
        'Run a crawl and select one of your checked pages to compare page structure.'
      );
      return;
    }

    this.loadingCompetitorOwnPage.set(true);
    this.api.fetchPageContent(url).pipe(
      finalize(() => {
        if (requestId === this.competitorOwnPageRequestId) {
          this.loadingCompetitorOwnPage.set(false);
        }
      })
    ).subscribe({
      next: page => {
        if (requestId !== this.competitorOwnPageRequestId) {
          return;
        }
        this.competitorOwnPage.set(page);
      },
      error: error => {
        if (requestId !== this.competitorOwnPageRequestId) {
          return;
        }
        this.competitorOwnPageError.set(
          error?.error?.error ??
          error?.error?.detail ??
          'Your selected page outline could not be fetched.'
        );
      }
    });
  }

  refreshSeoAnalysis(): void {
    this.loadingSeoAnalysis.set(true);
    this.api.seoAnalysis().subscribe({
      next: analysis => {
        this.seoAnalysis.set(analysis);
        this.loadingSeoAnalysis.set(false);
        this.seoAnalysisMessage.set('');
      },
      error: error => {
        this.seoAnalysis.set(null);
        this.loadingSeoAnalysis.set(false);
        this.seoAnalysisMessage.set(
          error?.error?.error || 'Route analysis could not be loaded.'
        );
      }
    });
  }

  loadConsolidationBlueprint(query: string): void {
    const requestId = ++this.consolidationBlueprintRequestId;
    const selectedQuery = query.trim();
    this.consolidationBlueprint.set(null);
    this.consolidationBlueprintError.set('');
    this.consolidationBlueprintExportMessage.set('');
    this.consolidationPageOutlines.set({});
    if (!selectedQuery) {
      this.consolidationBlueprintLoading.set(false);
      this.consolidationBlueprintError.set('A search query is required to build a consolidation blueprint.');
      return;
    }

    this.consolidationBlueprintLoading.set(true);
    this.api.consolidationBlueprint(selectedQuery).pipe(
      finalize(() => {
        if (requestId === this.consolidationBlueprintRequestId) {
          this.consolidationBlueprintLoading.set(false);
        }
      })
    ).subscribe({
      next: blueprint => {
        if (requestId !== this.consolidationBlueprintRequestId) {
          return;
        }

        this.consolidationBlueprint.set(blueprint);
        for (const page of blueprint.pages) {
          this.consolidationPageOutlines.update(outlines => ({
            ...outlines,
            [page.url]: { loading: true, headings: [], error: '' }
          }));
          this.api.fetchPageContent(page.url).subscribe({
            next: content => {
              if (requestId !== this.consolidationBlueprintRequestId) {
                return;
              }

              this.consolidationPageOutlines.update(outlines => ({
                ...outlines,
                [page.url]: {
                  loading: false,
                  headings: content.headingOutline,
                  error: ''
                }
              }));
            },
            error: error => {
              if (requestId !== this.consolidationBlueprintRequestId) {
                return;
              }

              this.consolidationPageOutlines.update(outlines => ({
                ...outlines,
                [page.url]: {
                  loading: false,
                  headings: [],
                  error: error?.error?.error ??
                    error?.error?.detail ??
                    'The page outline could not be fetched.'
                }
              }));
            }
          });
        }
      },
      error: error => {
        if (requestId !== this.consolidationBlueprintRequestId) {
          return;
        }

        this.consolidationBlueprintError.set(
          error?.error?.error ??
          error?.error?.detail ??
          'The consolidation blueprint could not be loaded.'
        );
      }
    });
  }

  uniqueConsolidationHeadings(pageUrl: string): PageHeading[] {
    const outlines = this.consolidationPageOutlines();
    const ownHeadings = outlines[pageUrl]?.headings ?? [];
    const otherHeadingTexts = new Set(
      Object.entries(outlines)
        .filter(([url]) => url !== pageUrl)
        .flatMap(([, state]) => state.headings.map(heading => heading.text.trim().toLocaleLowerCase()))
    );
    return ownHeadings.filter(heading =>
      !otherHeadingTexts.has(heading.text.trim().toLocaleLowerCase())
    );
  }

  downloadConsolidationRedirects(
    format: 'nginx' | 'apache' | 'nextjs' | 'wordpress'
  ): void {
    const blueprint = this.consolidationBlueprint();
    if (!blueprint) {
      return;
    }

    const redirects = blueprint.pages
      .filter(page => page.url !== blueprint.pillarUrl)
      .map(page => ({
        source: new URL(page.url).pathname,
        destination: new URL(blueprint.pillarUrl).pathname
      }))
      .filter(redirect => redirect.source !== redirect.destination);
    if (!redirects.length) {
      this.consolidationBlueprintExportMessage.set(
        'No distinct URL paths are available to export as redirects.'
      );
      return;
    }

    let content: string;
    let extension: string;
    let mimeType: string;
    switch (format) {
      case 'nginx':
        content = redirects.map(({ source, destination }) =>
          `rewrite ^${this.escapeRedirectRegex(source)}$ ${destination} permanent;`
        ).join('\n');
        extension = 'conf';
        mimeType = 'text/plain';
        break;
      case 'apache':
        content = [
          'RewriteEngine On',
          ...redirects.map(({ source, destination }) =>
            `RewriteRule ^${this.escapeRedirectRegex(source.replace(/^\//, ''))}$ ${destination} [R=301,L]`
          )
        ].join('\n');
        extension = 'htaccess';
        mimeType = 'text/plain';
        break;
      case 'nextjs':
        content = [
          'module.exports = {',
          '  async redirects() {',
          '    return [',
          ...redirects.map(({ source, destination }) =>
            `      { source: ${JSON.stringify(source)}, destination: ${JSON.stringify(destination)}, permanent: true },`
          ),
          '    ];',
          '  }',
          '};'
        ].join('\n');
        extension = 'js';
        mimeType = 'text/javascript';
        break;
      case 'wordpress':
        content = redirects.map(({ source, destination }) =>
          [source, destination, '0', '301', 'url']
            .map(value => `"${value.replace(/"/g, '""')}"`)
            .join(',')
        ).join('\n');
        extension = 'csv';
        mimeType = 'text/csv';
        break;
    }

    const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `igknight-redirect-draft-${format}.${extension}`;
    link.click();
    URL.revokeObjectURL(downloadUrl);
    this.consolidationBlueprintExportMessage.set(
      `Downloaded ${redirects.length} draft redirect${redirects.length === 1 ? '' : 's'}. Review the paths and deployment-specific behavior before applying.`
    );
  }

  private escapeRedirectRegex(path: string): string {
    return path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  refreshMeasurementSnapshots(): void {
    this.measurementLoading.set(true);
    this.api.searchMeasurementSnapshots().subscribe({
      next: snapshots => {
        this.measurementSnapshots.set(snapshots);
        this.measurementLoading.set(false);
        this.measurementError.set('');
        const currentBefore = this.getMeasurementSnapshot(this.measurementBeforeId());
        const currentAfter = this.getMeasurementSnapshot(this.measurementAfterId());
        if (currentBefore && currentAfter &&
            this.measurementPeriodsAreCompatible(currentBefore, currentAfter)) {
          return;
        }

        this.measurementComparison.set(null);
        const orderedSnapshots = snapshots.filter(snapshot => snapshot.rows > 0).sort((left, right) =>
          right.endDate.localeCompare(left.endDate) || right.id - left.id
        );
        const compatiblePair = orderedSnapshots
          .map(after => ({
            after,
            before: orderedSnapshots
              .filter(candidate =>
                candidate.siteUrl.toLowerCase() === after.siteUrl.toLowerCase() &&
                candidate.endDate < after.startDate
              )
              .sort((left, right) =>
                right.endDate.localeCompare(left.endDate) || right.id - left.id
              )[0]
          }))
          .find(pair => pair.before);

        this.measurementBeforeId.set(
          compatiblePair?.before ? String(compatiblePair.before.id) : ''
        );
        this.measurementAfterId.set(
          compatiblePair?.after
            ? String(compatiblePair.after.id)
            : orderedSnapshots[0]
              ? String(orderedSnapshots[0].id)
              : ''
        );
      },
      error: error => {
        this.measurementSnapshots.set([]);
        this.measurementBeforeId.set('');
        this.measurementAfterId.set('');
        this.measurementLoading.set(false);
        this.measurementComparison.set(null);
        this.measurementError.set(
          error?.error?.error || 'Could not load Search Console reporting periods.'
        );
      }
    });
  }

  availableMeasurementBeforeSnapshots(): SearchMeasurementSnapshot[] {
    const after = this.getMeasurementSnapshot(this.measurementAfterId());
    if (!after) {
      return this.sortMeasurementSnapshots(
        this.measurementSnapshots().filter(snapshot => snapshot.rows > 0)
      );
    }

    return this.sortMeasurementSnapshots(this.measurementSnapshots().filter(snapshot =>
      snapshot.rows > 0 &&
      snapshot.siteUrl.toLowerCase() === after.siteUrl.toLowerCase() &&
      snapshot.endDate < after.startDate
    ));
  }

  availableMeasurementAfterSnapshots(): SearchMeasurementSnapshot[] {
    const before = this.getMeasurementSnapshot(this.measurementBeforeId());
    if (!before) {
      return this.sortMeasurementSnapshots(
        this.measurementSnapshots().filter(snapshot => snapshot.rows > 0)
      );
    }

    return this.sortMeasurementSnapshots(this.measurementSnapshots().filter(snapshot =>
      snapshot.rows > 0 &&
      snapshot.siteUrl.toLowerCase() === before.siteUrl.toLowerCase() &&
      snapshot.startDate > before.endDate
    ));
  }

  selectMeasurementBefore(value: string): void {
    this.measurementBeforeId.set(value);
    const before = this.getMeasurementSnapshot(value);
    const after = this.getMeasurementSnapshot(this.measurementAfterId());
    if (after && before && !this.measurementPeriodsAreCompatible(before, after)) {
      this.measurementAfterId.set('');
    }
    this.measurementComparison.set(null);
    this.measurementError.set('');
  }

  selectMeasurementAfter(value: string): void {
    this.measurementAfterId.set(value);
    const before = this.getMeasurementSnapshot(this.measurementBeforeId());
    const after = this.getMeasurementSnapshot(value);
    if (before && after && !this.measurementPeriodsAreCompatible(before, after)) {
      this.measurementBeforeId.set('');
    }
    this.measurementComparison.set(null);
    this.measurementError.set('');
  }

  measurementPairIsValid(): boolean {
    const before = this.getMeasurementSnapshot(this.measurementBeforeId());
    const after = this.getMeasurementSnapshot(this.measurementAfterId());
    return Boolean(before && after && this.measurementPeriodsAreCompatible(before, after));
  }

  hasUsableMeasurementSnapshot(): boolean {
    return this.measurementSnapshots().some(snapshot => snapshot.rows > 0);
  }

  hasCompatibleMeasurementPair(): boolean {
    const snapshots = this.measurementSnapshots().filter(snapshot => snapshot.rows > 0);
    const byProperty = new Map<string, SearchMeasurementSnapshot[]>();
    for (const snapshot of snapshots) {
      const property = snapshot.siteUrl.toLowerCase();
      const group = byProperty.get(property) ?? [];
      group.push(snapshot);
      byProperty.set(property, group);
    }

    for (const group of byProperty.values()) {
      group.sort((left, right) => left.startDate.localeCompare(right.startDate));
      let earliestEnd: string | null = null;
      for (const snapshot of group) {
        if (earliestEnd && earliestEnd < snapshot.startDate) {
          return true;
        }
        if (!earliestEnd || snapshot.endDate < earliestEnd) {
          earliestEnd = snapshot.endDate;
        }
      }
    }

    return false;
  }

  measurementSyncReady(): boolean {
    return this.google().connected === true &&
      Boolean(this.selectedGoogleProperty()) &&
      Boolean(this.googleStartDate && this.googleEndDate) &&
      this.googleStartDate <= this.googleEndDate &&
      !this.syncingGoogle();
  }

  loadMeasurementComparison(): void {
    const before = this.getMeasurementSnapshot(this.measurementBeforeId());
    const after = this.getMeasurementSnapshot(this.measurementAfterId());
    if (!before || !after || !this.measurementPeriodsAreCompatible(before, after)) {
      this.measurementError.set(
        'Choose periods for the same Search Console property where the before period ends before the after period starts.'
      );
      return;
    }

    this.measurementBusy.set(true);
    this.measurementError.set('');
    this.api.compareSearchMeasurements(before.id, after.id).subscribe({
      next: comparison => {
        this.measurementComparison.set(comparison);
        this.measurementBusy.set(false);
      },
      error: error => {
        this.measurementComparison.set(null);
        this.measurementBusy.set(false);
        this.measurementError.set(
          error?.error?.error || 'Could not compare the selected Search Console periods.'
        );
      }
    });
  }

  private getMeasurementSnapshot(value: string): SearchMeasurementSnapshot | undefined {
    const id = Number(value);
    return id > 0
      ? this.measurementSnapshots().find(snapshot => snapshot.id === id)
      : undefined;
  }

  private sortMeasurementSnapshots(
    snapshots: SearchMeasurementSnapshot[]
  ): SearchMeasurementSnapshot[] {
    return [...snapshots].sort((left, right) =>
      right.startDate.localeCompare(left.startDate) || right.id - left.id
    );
  }

  private measurementPeriodsAreCompatible(
    before: SearchMeasurementSnapshot,
    after: SearchMeasurementSnapshot
  ): boolean {
    return before.id !== after.id &&
      before.rows > 0 &&
      after.rows > 0 &&
      before.siteUrl.toLowerCase() === after.siteUrl.toLowerCase() &&
      before.endDate < after.startDate;
  }

  refreshOptimizationQueue(): void {
    this.api.optimizationActions().subscribe({
      next: actions => this.queue.set(actions),
      error: error => {
        this.queueError.set(
          error?.error?.error || 'Could not load the persistent optimization queue.'
        );
      }
    });
  }

  isRecommendationQueued(recommendationId: number): boolean {
    return this.queue().some(action => action.recommendationId === recommendationId);
  }

  routeRecommendationDraft(recommendation: SeoAnalysis['recommendations'][number]): {
    title: string;
    metaDescription: string;
    observedQuery: string;
    hasObservedMetaDescription: boolean;
  } {
    const existing = this.routeRecommendationDrafts.get(recommendation.id);
    if (existing) {
      return existing;
    }

    const route = this.seoAnalysis()?.routes.find(item =>
      item.url.toLowerCase() === recommendation.routeUrl.toLowerCase()
    );
    const observedQuery = this.normalizeDraftText(route?.topQueries[0]?.query ?? '');
    const currentTitle = this.normalizeDraftText(route?.title || route?.h1 || '');
    const titleContainsQuery = observedQuery &&
      currentTitle.toLocaleLowerCase().includes(observedQuery.toLocaleLowerCase());
    const candidateTitle = !currentTitle
      ? observedQuery
      : !observedQuery || titleContainsQuery
        ? currentTitle
        : `${observedQuery} | ${currentTitle}`;
    const title = candidateTitle.length <= 200 ? candidateTitle : currentTitle;
    const observedMetaDescription = this.normalizeDraftText(route?.metaDescription ?? '');
    const metaDescription = this.prepareMetaDescription(observedMetaDescription);
    const draft = {
      title,
      metaDescription,
      observedQuery,
      hasObservedMetaDescription: !!observedMetaDescription
    };
    this.routeRecommendationDrafts.set(recommendation.id, draft);
    return draft;
  }

  routeRecommendationDraftText(
    recommendation: SeoAnalysis['recommendations'][number]
  ): string {
    const draft = this.routeRecommendationDraft(recommendation);
    return [
      'Proposed page title:',
      draft.title.trim(),
      '',
      'Proposed meta description:',
      draft.metaDescription.trim(),
      '',
      'Review note:',
      `Evidence basis: ${draft.observedQuery ? `observed query "${draft.observedQuery}", ` : ''}${draft.hasObservedMetaDescription ? 'current crawled meta description' : 'no crawled meta description was available'}, current page metadata, and configured brand name where available. Review the page content and search intent before applying.`
    ].join('\n');
  }

  private normalizeDraftText(value: string): string {
    return value.replace(/\s+/g, ' ').trim();
  }

  private prepareMetaDescription(description: string): string {
    if (description.length <= 160) {
      return description;
    }

    const truncated = description.slice(0, 160);
    const lastWordBoundary = truncated.lastIndexOf(' ');
    return truncated.slice(0, lastWordBoundary > 100 ? lastWordBoundary : 160).trimEnd();
  }

  addRecommendationToQueue(recommendationId: number, draftText?: string): void {
    this.queueBusy.set(true);
    this.queueError.set('');
    this.queueMessage.set('Saving recommendation and evidence to the action queue…');
    this.api.createOptimizationAction(recommendationId, draftText).subscribe({
      next: action => {
        this.queueBusy.set(false);
        this.queueMessage.set(
          draftText && (action.status === 'Draft' || action.status === 'Rejected')
            ? `Saved “${action.title}” with editable title and meta description drafts.`
            : action.status === 'Draft' || action.status === 'Rejected'
              ? `Saved “${action.title}” as a draft action.`
              : `“${action.title}” is already in the ${action.status} state; its draft was not replaced.`
        );
        this.refreshOptimizationQueue();
      },
      error: error => {
        this.queueBusy.set(false);
        this.queueError.set(
          error?.error?.error || 'Could not create the optimization action.'
        );
        this.queueMessage.set('');
      }
    });
  }

  addAiAuditFindingToQueue(findingId: number): void {
    if (this.queueBusy()) {
      return;
    }

    this.queueBusy.set(true);
    this.queueError.set('');
    this.queueMessage.set('Adding the AI-readiness finding to the Optimization Queue…');
    this.api.createAiVisibilityReviewActionFromFinding(findingId)
      .pipe(
        switchMap(reviewAction =>
          this.api.createOptimizationActionFromAiVisibilityReview(reviewAction.id)
        ),
        finalize(() => this.queueBusy.set(false))
      )
      .subscribe({
        next: action => {
          this.queueMessage.set(
            `Saved “${action.title}” as a draft in the Optimization Queue. Submit it there for human review.`
          );
          this.refreshOptimizationQueue();
        },
        error: error => {
          this.queueMessage.set('');
          this.queueError.set(
            error?.error?.detail ??
            error?.error?.error ??
            'Could not add the AI-readiness finding to the Optimization Queue.'
          );
        }
      });
  }

  addIndexCoverageRecommendation(route: IndexCoverageRoute): void {
    const recommendation = route.recommendation;
    if (!recommendation || this.queueBusy()) {
      return;
    }

    this.queueBusy.set(true);
    this.queueError.set('');
    this.queueMessage.set('Saving index coverage evidence to the optimization queue…');
    this.api.createIndexCoverageAction(route.url, recommendation.code).subscribe({
      next: action => {
        this.queueBusy.set(false);
        this.queueMessage.set(`Saved “${action.title}” as a draft action.`);
        this.refreshOptimizationQueue();
      },
      error: error => {
        this.queueBusy.set(false);
        this.queueMessage.set('');
        this.queueError.set(
          error?.error?.error || 'Could not add the index coverage recommendation to the queue.'
        );
      }
    });
  }

  saveOptimizationDraft(action: OptimizationAction): void {
    this.queueBusy.set(true);
    this.runQueueRequest(
      this.api.saveOptimizationDraft(action.id, action.draftText ?? ''),
      'Draft saved.',
      'Draft could not be saved.'
    );
  }

  submitOptimizationAction(action: OptimizationAction): void {
    this.queueBusy.set(true);
    this.runQueueRequest(
      this.api.submitOptimizationAction(action.id),
      'Action submitted for human review.',
      'Action could not be submitted for review.'
    );
  }

  isTopicTitlePatchEligible(action: OptimizationAction): boolean {
    if (action.code !== 'technical:long-title') {
      return false;
    }

    try {
      const route = new URL(action.routeUrl);
      return route.protocol === 'https:' &&
        route.hostname.toLowerCase() === 'theigknight.com' &&
        route.pathname.split('/').filter(Boolean).length === 3 &&
        route.pathname.toLowerCase().startsWith('/documentation/');
    } catch {
      return false;
    }
  }

  prepareWebsiteSourcePatch(action: OptimizationAction): void {
    if (
      !this.isTopicTitlePatchEligible(action) ||
      (action.status !== 'Approved' && action.status !== 'Exported') ||
      this.queueBusy()
    ) {
      return;
    }

    this.queueBusy.set(true);
    this.queueError.set('');
    this.queueMessage.set('Preparing a review-only patch from the configured website source…');
    this.api.prepareWebsiteSourcePatch(action.id).subscribe({
      next: result => {
        const blob = new Blob([result.patchContent], { type: 'text/x-diff;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = result.fileName;
        link.click();
        URL.revokeObjectURL(url);
        this.queueBusy.set(false);
        this.queueMessage.set(
          `${result.limitation} Downloaded ${result.fileName}.`
        );
        this.refreshOptimizationQueue();
      },
      error: error => {
        this.queueBusy.set(false);
        this.queueMessage.set('');
        this.queueError.set(
          error?.error?.error || 'Could not prepare the review-only website source patch.'
        );
      }
    });
  }

  reviewOptimizationAction(action: OptimizationAction, approve: boolean): void {
    this.queueBusy.set(true);
    this.runQueueRequest(
      this.api.reviewOptimizationAction(action.id, {
        approve,
        note: action.reviewNote,
        confirmHighRisk: action.confirmHighRisk === true
      }),
      approve ? 'Action approved. The live website has not been changed.' : 'Action rejected and returned to draft editing.',
      approve ? 'Action could not be approved.' : 'Action could not be rejected.'
    );
  }

  exportOptimizationAction(action: OptimizationAction): void {
    this.queueBusy.set(true);
    this.api.exportOptimizationAction(action.id).subscribe({
      next: result => {
        this.downloadOptimizationExport(result);
        this.queueBusy.set(false);
        this.queueMessage.set(
          'Approved proposal exported as JSON. No website changes were applied.'
        );
        this.refreshOptimizationQueue();
      },
      error: error => {
        this.queueBusy.set(false);
        this.queueError.set(
          error?.error?.error || 'Approved proposal export failed.'
        );
      }
    });
  }

  private runQueueRequest(
    request: import('rxjs').Observable<OptimizationAction>,
    successMessage: string,
    errorMessage: string
  ): void {
    this.queueError.set('');
    request.subscribe({
      next: () => {
        this.queueBusy.set(false);
        this.queueMessage.set(successMessage);
        this.refreshOptimizationQueue();
      },
      error: error => {
        this.queueBusy.set(false);
        this.queueMessage.set('');
        this.queueError.set(error?.error?.error || errorMessage);
      }
    });
  }

  private downloadOptimizationExport(result: OptimizationExport): void {
    const blob = new Blob(
      [JSON.stringify(result, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `igknight-seo-proposal-${result.action.id}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Adapts the backend response to the existing
   * Opportunity model used by the Angular templates.
   */
  private mapOpportunity(row: SeoOpportunity): Opportunity {
    const position = row.position ?? 0;
    const clicks = row.clicks ?? 0;
    const impressions = row.impressions ?? 0;

    // Calculate CTR from clicks and impressions to keep
    // the percentage convention consistent across sources.
    const ctr = impressions > 0
      ? (clicks / impressions) * 100
      : (row.ctr ?? 0);

    let category: string;

    if (position >= 8 && position <= 20) {
      category = 'Striking Distance';
    } else if (position < 10 && ctr < 2) {
      category = 'Potential CTR Improvement';
    } else if (position > 20) {
      category = 'Content Improvement';
    } else {
      category = 'SEO Performance Review';
    }

    const confidence: 'High' | 'Medium' | 'Low' =
      row.confidence === 'High' ||
      row.confidence === 'Medium'
        ? row.confidence
        : 'Low';

    return {
      query: row.query ?? '',
      ...(row.page ? { page: row.page } : {}),
      clicks,
      impressions,
      ctr,
      position,
      source: row.source === 'LIVE' ? 'LIVE' : 'CSV',
      score: row.score ?? 0,
      category,
      action: row.action ??
        'Review the search query and identify its ranking page.',
      confidence
    };
  }

  // =====================================================
  // IDENTITY
  // =====================================================

  activeWebsiteName(): string {
    const brandName = this.settings.brandName.trim();
    if (brandName) {
      return brandName;
    }

    return this.activeWebsiteHost() || 'Set up your website';
  }

  activeWebsiteHost(): string {
    const websiteUrl = this.settings.websiteUrl.trim();
    if (!websiteUrl) {
      return '';
    }

    try {
      return new URL(websiteUrl).host;
    } catch {
      return websiteUrl;
    }
  }

  // =====================================================
  // THEME
  // =====================================================

  switchTheme(): void {
    this.dark.update(value => !value);

    document.documentElement.classList.toggle(
      'dark',
      this.dark()
    );
  }

  // =====================================================
  // SETTINGS
  // =====================================================

  private emptyOutreachForm(): OutreachProspectRequest {
    return {
      organizationName: '',
      websiteUrl: '',
      evidenceUrl: '',
      contactName: null,
      contactEmail: null,
      relevanceNote: '',
      outreachDraft: null,
      status: 'Researching'
    };
  }

  loadOutreachProspects(): void {
    this.outreachLoading.set(true);
    this.outreachError.set('');
    this.api.outreachProspects().pipe(
      finalize(() => this.outreachLoading.set(false))
    ).subscribe({
      next: prospects => this.outreachProspects.set(prospects),
      error: error => this.outreachError.set(
        error?.error?.error ?? 'Outreach records could not be loaded. Check the API connection and try again.'
      )
    });
  }

  startOutreachProspect(): void {
    this.outreachEditingId.set(null);
    this.outreachForm = this.emptyOutreachForm();
    this.outreachError.set('');
    this.outreachMessage.set('');
  }

  editOutreachProspect(prospect: OutreachProspect): void {
    this.outreachEditingId.set(prospect.id);
    this.outreachForm = {
      organizationName: prospect.organizationName,
      websiteUrl: prospect.websiteUrl,
      evidenceUrl: prospect.evidenceUrl,
      contactName: prospect.contactName,
      contactEmail: prospect.contactEmail,
      relevanceNote: prospect.relevanceNote,
      outreachDraft: prospect.outreachDraft,
      status: prospect.status
    };
    this.outreachError.set('');
    this.outreachMessage.set('');
  }

  saveOutreachProspect(): void {
    if (this.outreachSaving()) {
      return;
    }

    this.outreachSaving.set(true);
    this.outreachError.set('');
    this.outreachMessage.set('');
    const editingId = this.outreachEditingId();
    const request: OutreachProspectRequest = {
      ...this.outreachForm,
      organizationName: this.outreachForm.organizationName.trim(),
      websiteUrl: this.outreachForm.websiteUrl.trim(),
      evidenceUrl: this.outreachForm.evidenceUrl.trim(),
      contactName: this.outreachForm.contactName?.trim() || null,
      contactEmail: this.outreachForm.contactEmail?.trim() || null,
      relevanceNote: this.outreachForm.relevanceNote.trim(),
      outreachDraft: this.outreachForm.outreachDraft?.trim() || null
    };
    const save = editingId === null
      ? this.api.createOutreachProspect(request)
      : this.api.updateOutreachProspect(editingId, request);

    save.pipe(finalize(() => this.outreachSaving.set(false))).subscribe({
      next: prospect => {
        this.outreachProspects.update(items => [
          prospect,
          ...items.filter(item => item.id !== prospect.id)
        ].sort((left, right) =>
          new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime()
        ));
        this.outreachEditingId.set(prospect.id);
        this.outreachForm = {
          organizationName: prospect.organizationName,
          websiteUrl: prospect.websiteUrl,
          evidenceUrl: prospect.evidenceUrl,
          contactName: prospect.contactName,
          contactEmail: prospect.contactEmail,
          relevanceNote: prospect.relevanceNote,
          outreachDraft: prospect.outreachDraft,
          status: prospect.status
        };
        this.outreachMessage.set('Research record saved. No message has been sent.');
      },
      error: error => this.outreachError.set(
        error?.error?.error ?? 'The prospect could not be saved. Review the fields and try again.'
      )
    });
  }

  generateOutreachDraft(): void {
    const organization = this.outreachForm.organizationName.trim() || '[publication name]';
    const evidence = this.outreachForm.evidenceUrl.trim() || '[relevant article or page]';
    const contact = this.outreachForm.contactName?.trim() || 'Editorial team';
    const brand = this.settings.brandName.trim() || '[your name or brand]';
    const website = this.settings.websiteUrl.trim();
    const rationale = this.outreachForm.relevanceNote.trim() || '[why this is relevant to their readers]';
    this.outreachForm = {
      ...this.outreachForm,
      outreachDraft:
        `Subject: A relevant resource for ${organization}\n\n` +
        `Hi ${contact},\n\n` +
        `I came across ${organization} while researching relevant publications. ` +
        `This page caught my attention: ${evidence}\n\n` +
        `I thought it may be relevant because ${rationale}. ` +
        `I work with ${brand}${website ? ` (${website})` : ''}. ` +
        `If useful, I would be glad to share a resource or idea tailored to your readers: [briefly describe it].\n\n` +
        `Would that be a fit for your editorial plans? No worries if not.\n\n` +
        `Best,\n${brand}`,
      status: 'Draft ready'
    };
    this.outreachMessage.set('Draft created from the details you entered. Review and personalize it before use.');
    this.outreachError.set('');
  }

  copyOutreachDraft(): void {
    const draft = this.outreachForm.outreachDraft?.trim();
    if (!draft) {
      this.outreachError.set('Create or enter a draft before copying it.');
      return;
    }

    navigator.clipboard.writeText(draft).then(
      () => this.outreachMessage.set('Draft copied. Review it before sending from your email client.'),
      () => this.outreachError.set('The draft could not be copied. Select the text and copy it manually.')
    );
  }

  deleteOutreachProspect(prospect: OutreachProspect): void {
    if (!globalThis.confirm(`Remove ${prospect.organizationName} from your outreach research?`)) {
      return;
    }

    this.outreachError.set('');
    this.outreachMessage.set('');
    this.api.deleteOutreachProspect(prospect.id).subscribe({
      next: () => {
        this.outreachProspects.update(items => items.filter(item => item.id !== prospect.id));
        if (this.outreachEditingId() === prospect.id) {
          this.startOutreachProspect();
        }
        this.outreachMessage.set('Prospect removed.');
      },
      error: error => this.outreachError.set(
        error?.error?.error ?? 'The prospect could not be removed. Try again.'
      )
    });
  }

  saveSettings(): void {
    this.saving.set(true);
    this.saveMessage.set('');

    this.api.saveSettings(this.settings).subscribe({
      next: settings => {
        this.settings = settings;
        this.crawlUrl = settings.websiteUrl;
        this.saving.set(false);
        this.saveMessage.set(
          'Website settings saved successfully.'
        );

      },
      error: error => {
        this.saving.set(false);

        this.saveMessage.set(
          error?.error?.errors?.websiteUrl?.[0] ||
          error?.error?.errors?.sitemapUrl?.[0] ||
          error?.error?.error ||
          'Settings could not be saved. Check the local API.'
        );
      }
    });
  }

  // =====================================================
  // SEARCH CONSOLE CSV IMPORT
  // =====================================================

  fileSelected(event: Event, type: DatasetType): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    this.selectedFile.set(file.name);
    this.uploadError.set('');
    this.uploadSuccess.set('Validating CSV…');

    this.api.previewCsv(file).subscribe({
      next: preview => {
        if (!preview.valid) {
          this.uploadSuccess.set('');
          this.uploadError.set(
            preview.error || 'This CSV is not compatible.'
          );
          input.value = '';
          return;
        }

        const hasMeasurementMetadata = type === 'query-page' &&
          Boolean(
            this.measurementCsvSiteUrl.trim() ||
            this.measurementCsvStartDate ||
            this.measurementCsvEndDate
          );
        const measurementMetadata = hasMeasurementMetadata
          ? {
              siteUrl: this.measurementCsvSiteUrl.trim(),
              startDate: this.measurementCsvStartDate,
              endDate: this.measurementCsvEndDate
            }
          : undefined;
        this.api.importCsv(file, type, measurementMetadata).subscribe({
          next: result => {
            if (type === 'query-page') {
              this.measurementBeforeId.set('');
              this.measurementAfterId.set('');
              this.measurementComparison.set(null);
              this.refreshMeasurementSnapshots();
            }

            const reader = new FileReader();

            reader.onload = () => {
              const parsed = this.seo.importCsv(
                String(reader.result ?? '')
              );

              if (!parsed.rows.length) {
                this.uploadSuccess.set('');
                this.uploadError.set(
                  'The backend imported the file, but the browser could not prepare a compatible preview. Reload or inspect the imported dataset before continuing.'
                );
                return;
              }

              this.seo.save(
                parsed.rows,
                type,
                result.fileName
              );

              const label = this.importSlots.find(
                slot => slot.type === type
              )?.label ?? type;

              this.uploadSuccess.set(
                `${label}: ${result.insertedRows} rows imported. ` +
                (result.measurementPeriodRecorded
                  ? 'Its property and reporting period were saved for comparison.'
                  : type === 'query-page'
                    ? 'Add the property and date range to make it available for measurement comparisons.'
                    : 'Other report types were preserved.')
              );

              if (parsed.errors.length) {
                this.uploadError.set(
                  `Some browser-preview rows were skipped: ${parsed.errors.slice(0, 3).join(' · ')}`
                );
              }

              // Refresh backend-backed cards after import.
              this.refreshSearchData();
            };

            reader.onerror = () => {
              this.uploadSuccess.set('');
              this.uploadError.set(
                'The backend import completed, but the browser could not read the file for its local preview. The two data stores may now differ.'
              );
            };

            reader.readAsText(file);
          },
          error: error => {
            this.uploadSuccess.set('');
            this.uploadError.set(
              error?.error?.error ||
              'CSV import failed. Existing data was not intentionally cleared.'
            );
          }
        });
      },
      error: error => {
        this.uploadSuccess.set('');
        this.uploadError.set(
          error?.error?.error ||
          'CSV validation failed. Ensure the local API is running.'
        );
      }
    });
  }

  // =====================================================
  // GOOGLE SEARCH CONSOLE
  // =====================================================

  refreshGoogleStatus(): void {
    this.api.googleStatus().subscribe({
      next: status => {
        this.google.set(status);
        this.refreshGoogleAutomation();
        this.refreshGoogleSyncHistory();
        if (status.configured && status.connected) {
          this.loadGoogleProperties();
        } else {
          this.googleProperties.set([]);
          this.selectedGoogleProperty.set('');
        }
      },
      error: () => {
        this.google.set({
          configured: false,
          message: 'Local API unavailable. Start the backend and retry.'
        });
      }
    });
  }

  refreshGoogleAutomation(): void {
    this.api.googleAutomationStatus().subscribe({
      next: status => {
        this.googleAutomation.set(status);
        this.googleAutomationEnabled.set(status.enabled);
        if (status.siteUrl &&
            this.googleProperties().some(property => property.siteUrl === status.siteUrl)) {
          this.selectedGoogleProperty.set(status.siteUrl);
        }
      },
      error: error => {
        this.googleAutomationMessage.set(
          error?.error?.error || 'Could not load automatic sync status.'
        );
      }
    });
  }

  refreshGoogleSyncHistory(): void {
    this.api.googleSyncHistory().subscribe({
      next: history => this.googleSyncHistory.set(history),
      error: () => this.googleAutomationMessage.set(
        'Could not load Search Console sync history.'
      )
    });
  }

  saveGoogleAutomation(): void {
    const enabled = this.googleAutomationEnabled();
    const siteUrl = this.selectedGoogleProperty();
    if (enabled && (!this.google().connected || !siteUrl)) {
      this.googleAutomationMessage.set(
        'Connect Google and select an authorized Search Console property before enabling automatic sync.'
      );
      return;
    }

    this.savingGoogleAutomation.set(true);
    this.googleAutomationMessage.set(
      enabled ? 'Saving daily automatic sync…' : 'Disabling automatic sync…'
    );
    this.api.saveGoogleAutomation({ enabled, siteUrl }).subscribe({
      next: status => {
        this.googleAutomation.set(status);
        this.googleAutomationEnabled.set(status.enabled);
        this.savingGoogleAutomation.set(false);
        this.googleAutomationMessage.set(
          status.enabled
            ? 'Daily sync enabled. The first run will start shortly.'
            : 'Automatic sync is disabled.'
        );
        this.refreshGoogleSyncHistory();
      },
      error: error => {
        this.savingGoogleAutomation.set(false);
        this.googleAutomationMessage.set(
          error?.error?.error || 'Could not save the automatic sync schedule.'
        );
        this.refreshGoogleAutomation();
      }
    });
  }

  loadGoogleProperties(): void {
    this.api.googleProperties().subscribe({
      next: properties => {
        this.googleProperties.set(properties);
        const scheduledProperty = this.googleAutomation()?.siteUrl;
        if (scheduledProperty && properties.some(property =>
          property.siteUrl === scheduledProperty)) {
          this.selectedGoogleProperty.set(scheduledProperty);
        } else if (!properties.some(property =>
          property.siteUrl === this.selectedGoogleProperty())) {
          this.selectedGoogleProperty.set(properties[0]?.siteUrl ?? '');
        }
        this.googleSyncMessage.set(
          properties.length
            ? `Loaded ${properties.length} Search Console properties from Google.`
            : 'Google is connected, but this account has no accessible Search Console properties.'
        );
      },
      error: error => {
        this.googleSyncMessage.set(
          error?.error?.error || 'Could not load Search Console properties from Google.'
        );
      }
    });
  }

  syncGoogleData(): void {
    const siteUrl = this.selectedGoogleProperty();
    if (!siteUrl) {
      this.googleSyncMessage.set('Select an authorized Search Console property first.');
      return;
    }

    if (!this.googleStartDate || !this.googleEndDate ||
        this.googleStartDate > this.googleEndDate) {
      this.googleSyncMessage.set('Choose a valid Search Console date range.');
      return;
    }

    this.syncingGoogle.set(true);
    this.googleSyncMessage.set('Fetching Search Console totals and query reports…');
    this.api.syncGoogleSearchConsole({
      siteUrl,
      startDate: this.googleStartDate,
      endDate: this.googleEndDate
    }).subscribe({
      next: result => {
        this.syncingGoogle.set(false);
        this.googleSyncMessage.set(
          `Live Google data synced for ${result.siteUrl}: ` +
          `${result.dates.insertedRows} daily total rows, ` +
          `${result.queries.insertedRows} query rows and ` +
          `${result.queryPages.insertedRows} query/page rows.`
        );
        this.refreshGoogleSyncHistory();
        this.refreshGoogleAutomation();
        this.refreshSearchData();
        this.measurementBeforeId.set('');
        this.measurementAfterId.set('');
        this.measurementComparison.set(null);
        this.refreshMeasurementSnapshots();
      },
      error: error => {
        this.syncingGoogle.set(false);
        this.googleSyncMessage.set(
          error?.error?.error || 'Search Console sync failed. Check Google property access and backend logs.'
        );
        this.refreshGoogleStatus();
      }
    });
  }

  disconnectGoogle(): void {
    this.api.disconnectGoogle().subscribe({
      next: () => {
        this.googleProperties.set([]);
        this.selectedGoogleProperty.set('');
        this.googleSyncMessage.set('Google connection removed from this local app.');
        this.refreshGoogleStatus();
      },
      error: error => {
        this.googleSyncMessage.set(
          error?.error?.error || 'Google connection could not be removed.'
        );
      }
    });
  }

  beginGoogleConnection(): void {
    this.api.googleAuthorize().subscribe({
      next: response => {
        if (response.authorizationUrl) {
          window.location.assign(response.authorizationUrl);
          return;
        }

        this.google.update(current => ({
          ...current,
          message: response.error ||
            'Google authorization could not be started.'
        }));
      },
      error: error => {
        this.google.update(current => ({
          ...current,
          message: error?.error?.error ||
            'Google authorization could not be started.'
        }));
      }
    });
  }

  private dateDaysAgo(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() - days);
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return localDate.toISOString().slice(0, 10);
  }

  // =====================================================
  // GEO CONTENT DRAFTING
  // =====================================================

  prepareOpportunityBrief(opportunity: Opportunity): void {
    this.router.navigateByUrl('/geo-studio', {
      state: { selectedOpportunity: opportunity }
    });
  }

  reviewFirstOpportunity(): void {
    const opportunity = this.opportunities()[0];
    if (opportunity) {
      this.prepareOpportunityBrief(opportunity);
    }
  }

  fetchStudioPageAndBuildBrief(): void {
    const pageUrl = this.studioTargetUrl.trim();
    if (!pageUrl) {
      this.studioPageFetchError.set('Enter a page URL from the configured website first.');
      this.studioPageFetchMessage.set('');
      return;
    }

    this.fetchingStudioPage.set(true);
    this.studioFetchedPage.set(null);
    this.studioPageReview.set(null);
    this.studioProposedTitle.set('');
    this.studioProposedMetaDescription.set('');
    this.studioSourceText = '';
    this.studioPageFetchError.set('');
    this.studioPageFetchMessage.set('Fetching the page from the configured website…');
    this.api.fetchPageContent(pageUrl).pipe(
      finalize(() => this.fetchingStudioPage.set(false))
    ).subscribe({
      next: page => {
        this.studioFetchedPage.set(page);
        this.studioTargetUrl = page.finalUrl;
        this.studioSourceText = page.text;
        const pageReview = reviewPage(
          page,
          this.studioOpportunity(),
          this.studioTargetQuery.trim()
        );
        this.studioPageReview.set(pageReview);
        this.studioProposedTitle.set(
          pageReview.findings.find(finding => finding.id === 'title-query-alignment')?.proposedValue ??
            pageReview.findings.find(finding => finding.id === 'missing-title')?.proposedValue ??
            ''
        );
        this.studioProposedMetaDescription.set(
          pageReview.findings.find(finding => finding.proposedValue && (
            finding.id === 'missing-meta-description' ||
            finding.id === 'long-meta-description' ||
            finding.id === 'incomplete-meta-description'))?.proposedValue ?? ''
        );
        this.studioPageFetchMessage.set(
          `Fetched ${page.extractedCharacters.toLocaleString()} characters from HTTP ${page.statusCode}.`
        );
        this.updateOpportunityBrief();
      },
      error: error => {
        this.studioPageFetchMessage.set('');
        this.studioPageFetchError.set(
          error?.error?.error ||
            error?.error?.detail ||
            'Could not fetch this page. Confirm it belongs to the configured website, is publicly reachable, and is allowed by robots.txt.'
        );
      }
    });
  }

  async copyStudioSuggestion(value: string, label: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      this.studioCopyMessage.set(`${label} copied. Review it for accuracy before using it.`);
    } catch (error) {
      console.error('Could not copy the page review suggestion.', error);
      this.studioCopyMessage.set(
        'Could not access the clipboard. Select and copy the proposed text manually.'
      );
    }
  }

  updateOpportunityBrief(): void {
    const opportunity = this.studioOpportunity();
    const query = this.studioTargetQuery.trim();
    const pageUrl = this.studioTargetUrl.trim();
    const sourceTextProvided = this.studioSourceText.trim().length > 0;

    if (!query && !pageUrl && !sourceTextProvided) {
      this.draft.set('');
      return;
    }

    const observedMetrics = opportunity
      ? [
          `Search Console evidence is for the selected query "${opportunity.query}" (${opportunity.source} source).`,
          `Observed ${opportunity.impressions.toLocaleString()} impressions, ${opportunity.clicks.toLocaleString()} clicks, ${opportunity.ctr.toFixed(2)}% CTR, and average position ${opportunity.position.toFixed(1)}.`,
          `Priority score shown in Opportunities: ${opportunity.score}.`
        ].join('\n')
      : 'No Search Console metrics are attached to this brief.';

    this.draft.set([
      'Opportunity review brief — not generated page copy',
      `Target query: ${query || 'Not provided'}`,
      `Target URL: ${pageUrl || 'Not matched to a page'}`,
      observedMetrics,
      this.studioFetchedPage()
        ? [
            `Fetched page title: ${this.studioFetchedPage()?.title || 'Not found'}`,
            `Fetched meta description: ${this.studioFetchedPage()?.metaDescription || 'Not found'}`,
            `Observed headings: ${this.studioFetchedPage()?.headings.join(' | ') || 'None found'}`,
            `Page fetched at: ${this.studioFetchedPage()?.fetchedAt}`
          ].join('\n')
        : 'Page metadata and content have not been fetched.',
      opportunity
        ? `Evidence-based suggested action: ${opportunity.action}`
        : 'No specific opportunity was selected. Return to Opportunities and use a row action to attach Search Console evidence.',
      sourceTextProvided
        ? `Observed page text for human review:\n${this.studioSourceText}`
        : 'Actual page content has not been provided or fetched. Paste the page text above before drafting a page-specific change.'
    ].join('\n\n'));
  }

  generate(): void {
    if (this.studioTargetUrl.trim()) {
      this.fetchStudioPageAndBuildBrief();
    } else {
      this.updateOpportunityBrief();
    }
  }

  // =====================================================
  // TECHNICAL CRAWL
  // =====================================================

  /** Starts the bounded website crawl and shows observed findings. */
  startCrawl(): void {
    const target = this.crawlUrl.trim();

    if (!target) {
      this.crawlError.set('Enter a website URL.');
      return;
    }

    let parsedUrl: URL;

    try {
      parsedUrl = new URL(target);
    } catch {
      this.crawlError.set('Enter a valid absolute URL.');
      return;
    }

    if (
      parsedUrl.protocol !== 'https:' &&
      parsedUrl.protocol !== 'http:'
    ) {
      this.crawlError.set(
        'Only HTTP and HTTPS URLs are supported.'
      );
      return;
    }

    this.crawling.set(true);
    this.crawlError.set('');
    this.crawlMessage.set('Discovering sitemap routes and checking page metadata…');

    this.api.crawlWebsite({
      websiteUrl: parsedUrl.toString(),
      sitemapUrl: this.settings.sitemapUrl
    }).subscribe({
      next: response => {
        this.crawling.set(false);
        this.crawlSnapshot.set(response);
        this.refreshIndexCoverage();
        this.refreshSeoAnalysis();
        this.refreshCrawlHistory();
        this.crawlMessage.set(
        `Crawl ${response.run.status.toLowerCase()}: checked ${response.run.routesChecked} of ${response.run.routesDiscovered} discovered routes and recorded ${response.run.findingsCount} active findings. Recommendations are review-only; no website changes were applied.`
        );
      },
      error: error => {
        this.crawling.set(false);
        this.crawlMessage.set('');
        this.crawlError.set(
          error?.error?.error ||
          error?.error?.message ||
          'Target validation failed. Check the backend endpoint and request contract.'
        );
      }
    });
  }

  queueDeepCrawl(): void {
    const target = this.crawlUrl.trim();
    let parsedUrl: URL;

    try {
      parsedUrl = new URL(target);
    } catch {
      this.crawlError.set('Enter a valid absolute website URL before queueing a deep crawl.');
      return;
    }

    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      this.crawlError.set('Only HTTP and HTTPS URLs are supported.');
      return;
    }

    this.deepCrawling.set(true);
    this.crawlError.set('');
    this.crawlMessage.set('Queueing a bounded deep crawl…');
    const request: DeepCrawlRequest = {
      websiteUrl: parsedUrl.toString(),
      sitemapUrl: this.settings.sitemapUrl,
      maxCheckedRoutes: this.deepCrawlLimit()
    };

    this.api.queueDeepCrawl(request).subscribe({
      next: run => {
        this.crawlSnapshot.set({
          run,
          routes: [],
          findings: [],
          warnings: [],
          comparison: null
        });
        this.refreshCrawlHistory();
        this.crawlMessage.set(
          `Deep crawl queued for up to ${run.maxCheckedRoutes} checked routes. The local API must remain running to process it; queued jobs resume when the API starts again.`
        );
        this.pollDeepCrawl(run.id);
      },
      error: error => {
        this.deepCrawling.set(false);
        this.crawlMessage.set('');
        this.crawlError.set(
          error?.error?.error ||
          error?.error?.message ||
          'The deep crawl could not be queued. Check the website URL and try again.'
        );
      }
    });
  }

  private pollDeepCrawl(runId: number): void {
    timer(0, 3000).pipe(
      switchMap(() => this.api.crawlRun(runId)),
      takeWhile(response =>
        response.run.status === 'Queued' || response.run.status === 'Running', true),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: response => {
        this.crawlSnapshot.set(response);
        const { run } = response;
        if (run.status === 'Queued' || run.status === 'Running') {
          this.crawlMessage.set(
            `Deep crawl ${run.status.toLowerCase()}: checking up to ${run.maxCheckedRoutes} routes. Results will appear when the run finishes.`
          );
          return;
        }

        this.deepCrawling.set(false);
        this.refreshCrawlHistory();
        if (run.status === 'Completed' || run.status === 'CompletedWithWarnings' || run.status === 'Partial') {
          this.refreshIndexCoverage();
          this.refreshSeoAnalysis();
        }
        this.crawlMessage.set(
          `Deep crawl ${run.status.toLowerCase()}: checked ${run.routesChecked} of ${run.routesDiscovered} discovered routes and observed ${run.findingsCount} issues.`
        );
        if (run.errorMessage) {
          this.crawlError.set(run.errorMessage);
        }
      },
      error: error => {
        this.deepCrawling.set(false);
        this.crawlError.set(
          error?.error?.error ||
          error?.error?.message ||
          'Could not retrieve the deep crawl status. Refresh the audit to check its latest state.'
        );
      }
    });
  }

  private refreshLatestCrawl(): void {
    this.api.latestCrawl().pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: snapshot => {
        this.crawlSnapshot.set(snapshot);
        if (snapshot && snapshot.run.maxCheckedRoutes > 50 &&
            (snapshot.run.status === 'Queued' || snapshot.run.status === 'Running')) {
          this.deepCrawling.set(true);
          this.pollDeepCrawl(snapshot.run.id);
        }
      },
      error: () => this.crawlSnapshot.set(null)
    });
    this.refreshCrawlHistory();
  }

  setIndexCoveragePage(page: number): void {
    this.indexCoveragePage.set(Math.max(0, Math.min(page, this.indexCoveragePageCount() - 1)));
  }

  refreshIndexCoverage(): void {
    this.api.indexCoverage().subscribe({
      next: coverage => {
        this.indexCoverage.set(coverage);
        this.indexCoveragePage.set(0);
      },
      error: () => {
        this.indexCoverage.set(null);
      }
    });
  }

  inspectNextIndexCoverageBatch(): void {
    const siteUrl = this.selectedGoogleProperty();
    if (!this.google().connected || !siteUrl) {
      this.indexCoverageError.set(
        'Connect Google and select an authorized Search Console property before checking indexing status.'
      );
      return;
    }

    this.checkingGoogleIndex.set(true);
    this.indexCoverageError.set('');
    this.indexCoverageMessage.set('Checking up to 25 URLs with Google Search Console…');
    this.api.inspectNextIndexCoverageBatch(siteUrl).subscribe({
      next: result => {
        this.checkingGoogleIndex.set(false);
        this.indexCoverage.set(result.coverage);
        this.indexCoveragePage.set(0);
        this.indexCoverageMessage.set(
          `${result.coverage.message ?? 'Google inspection batch completed.'} ${result.remaining} URL(s) remain without a result.`
        );
      },
      error: error => {
        this.checkingGoogleIndex.set(false);
        this.indexCoverageMessage.set('');
        this.indexCoverageError.set(
          error?.error?.error ||
          error?.error?.detail ||
          'Google URL Inspection could not be completed. Check the connection, property access, and API quota.'
        );
      }
    });
  }

  private refreshCrawlHistory(): void {
    this.api.crawlHistory().subscribe({
      next: history => this.crawlHistory.set(history),
      error: () => this.crawlHistory.set([])
    });
  }

  // =====================================================
  // NAVIGATION
  // =====================================================

  go(path: string): void {
    this.router.navigateByUrl('/' + path);
  }
}
