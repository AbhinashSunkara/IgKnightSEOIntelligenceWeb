import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  SiteHealth,
  SiteHealthActionResult,
  SiteHealthHistory,
  SiteHealthIssueGroup,
  SiteHealthService,
  SiteHealthTrendPoint
} from '../../../site-health.service';

interface IssueSection {
  category: SiteHealthIssueGroup['category'];
  label: string;
  total: number;
  hidden: number;
  isExpanded: boolean;
  visible: SiteHealthIssueGroup[];
}

interface StatusSegment {
  label: string;
  tone: string;
  count: number;
  percent: number;
}

interface QueueResult {
  ok: boolean;
  message: string;
}

interface TrendCoordinate {
  x: number;
  y: number;
  point: SiteHealthTrendPoint;
}

interface TrendChart {
  width: number;
  height: number;
  line: string;
  coordinates: TrendCoordinate[];
  change: number | null;
  summary: string;
}

const COLLAPSED_ISSUE_LIMIT = 5;
const SCORE_RING_RADIUS = 52;
const MAX_QUEUED_PAGES = 50;
const TREND_WIDTH = 300;
const TREND_HEIGHT = 90;
const TREND_PADDING = 12;

@Component({
  selector: 'app-site-health',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink],
  template: `
    <section class="page site-health">
      <article class="panel">
        <header class="sh-head">
          <div>
            <p class="eyebrow">SITE HEALTH</p>
            <h2>Site health report</h2>
          </div>
          <button type="button" class="button ghost" (click)="load()" [disabled]="loading()">
            {{ loading() ? 'Loading…' : 'Refresh' }}
          </button>
        </header>

        @if (loading() && !report()) {
          <p class="sh-muted" aria-live="polite">Loading the latest crawl results…</p>
        }

        @if (error()) {
          <p class="sh-alert" role="alert">{{ error() }}</p>
        }

        @if (report(); as r) {
          @if (!r.hasData) {
            <p class="sh-muted">{{ r.note }}</p>
          } @else {
            <div class="sh-summary">
              @if (r.healthScore !== null) {
                <div class="sh-score">
                  <svg viewBox="0 0 120 120" role="img"
                    [attr.aria-label]="'Site health score ' + r.healthScore + ' out of 100, ' + r.grade">
                    <circle class="sh-track" cx="60" cy="60" r="52"></circle>
                    <circle class="sh-arc" cx="60" cy="60" r="52" transform="rotate(-90 60 60)"
                      [attr.stroke]="scoreColor()" [attr.stroke-dasharray]="scoreDash()"></circle>
                  </svg>
                  <div class="sh-score-text">
                    <strong>{{ r.healthScore }}</strong>
                    <span>{{ r.grade }}</span>
                  </div>
                </div>
              }

              <div class="sh-facts">
                @if (r.issueCounts; as counts) {
                  <ul class="sh-counts" aria-label="Open issues by type">
                    <li><span class="sh-dot tone-error"></span><strong>{{ counts.errors | number }}</strong> Errors</li>
                    <li><span class="sh-dot tone-warning"></span><strong>{{ counts.warnings | number }}</strong> Warnings</li>
                    <li><span class="sh-dot tone-notice"></span><strong>{{ counts.notices | number }}</strong> Notices</li>
                  </ul>
                }
                <p class="sh-muted">
                  Checked {{ r.pagesChecked | number }} of {{ r.pagesDiscovered | number }} discovered pages
                  @if (r.crawledAt) { · crawled {{ r.crawledAt | date: 'medium' }} }
                </p>
                @if (r.changes; as c) {
                  <p class="sh-changes">
                    <span class="sh-chip tone-error">{{ c.newIssues | number }} new</span>
                    <span class="sh-chip tone-ok">{{ c.fixedIssues | number }} fixed</span>
                    <span class="sh-muted">since the previous crawl</span>
                  </p>
                }
              </div>
            </div>

            @if (trend(); as t) {
              <div class="sh-trend">
                <h3>
                  Health trend <span class="sh-muted">(last {{ t.coordinates.length }} crawls)</span>
                  @if (t.change !== null) {
                    <span class="sh-chip" [class]="t.change >= 0 ? 'tone-ok' : 'tone-error'">
                      {{ t.change > 0 ? '+' : '' }}{{ t.change }} since the previous crawl
                    </span>
                  }
                </h3>
                <svg class="sh-trend-chart" [attr.viewBox]="'0 0 ' + t.width + ' ' + t.height"
                  role="img" [attr.aria-label]="t.summary">
                  <line class="sh-trend-grid" x1="12" [attr.x2]="t.width - 12" y1="12" y2="12"></line>
                  <line class="sh-trend-grid" x1="12" [attr.x2]="t.width - 12" [attr.y1]="t.height - 12" [attr.y2]="t.height - 12"></line>
                  <polyline class="sh-trend-line" fill="none" [attr.points]="t.line"></polyline>
                  @for (c of t.coordinates; track c.point.crawlRunId) {
                    <circle class="sh-trend-dot" [attr.cx]="c.x" [attr.cy]="c.y" r="3.5">
                      <title>{{ c.point.crawledAt | date: 'mediumDate' }}: score {{ c.point.healthScore }}</title>
                    </circle>
                  }
                </svg>
                <p class="sh-muted sh-trend-note">{{ history()?.note }}</p>
              </div>
            }

            @if (statusSegments().length) {
              <div class="sh-status">
                <h3>Crawled page status</h3>
                <div class="sh-bar" role="img" [attr.aria-label]="statusSummary()">
                  @for (segment of statusSegments(); track segment.label) {
                    <span class="sh-seg" [class]="'tone-' + segment.tone" [style.width.%]="segment.percent"></span>
                  }
                </div>
                <ul class="sh-legend">
                  @for (segment of statusSegments(); track segment.label) {
                    <li><span class="sh-dot" [class]="'tone-' + segment.tone"></span>{{ segment.label }}: <strong>{{ segment.count | number }}</strong></li>
                  }
                </ul>
              </div>
            }

            @for (section of sections(); track section.category) {
              <div class="sh-section">
                <h3>{{ section.label }} <span class="sh-muted">({{ section.total | number }} issue types)</span></h3>
                @for (issue of section.visible; track issue.code) {
                  <details class="sh-issue">
                    <summary>
                      <span class="sh-issue-title">{{ issue.title }}</span>
                      <span class="sh-badges">
                        @if (issue.isNew) { <span class="sh-chip tone-error">New</span> }
                        <span class="sh-chip" [class]="'sev-' + issue.severity.toLowerCase()">{{ issue.severity }}</span>
                        <span class="sh-pages">{{ issue.pagesAffected | number }} {{ issue.pagesAffected === 1 ? 'page' : 'pages' }}</span>
                      </span>
                    </summary>
                    <div class="sh-issue-body">
                      <p>{{ issue.recommendedAction }}</p>
                      @if (issue.exampleUrls.length) {
                        <p class="sh-muted">Examples</p>
                        <ul class="sh-urls">
                          @for (url of issue.exampleUrls; track url) {
                            <li>{{ url }}</li>
                          }
                        </ul>
                      }
                      <div class="sh-actions">
                        <button type="button" class="button primary" (click)="queueIssue(issue)"
                          [disabled]="queueingCode() !== null">
                          {{ queueingCode() === issue.code ? 'Adding…' : 'Add to Optimization Queue' }}
                        </button>
                        @if (queueResults()[issue.code]; as result) {
                          <span class="sh-queue-result" [class.sh-queue-error]="!result.ok" role="status">{{ result.message }}</span>
                          @if (result.ok) {
                            <a routerLink="/optimization-queue">Open queue</a>
                          }
                        }
                      </div>
                    </div>
                  </details>
                }
                @if (section.hidden > 0) {
                  <button type="button" class="button ghost sh-more" (click)="toggleSection(section.category)">
                    {{ section.isExpanded ? 'Show fewer' : 'Show ' + section.hidden + ' more' }}
                  </button>
                }
              </div>
            }

            @if (!sections().length) {
              <p class="sh-muted">No open issues were found in the latest crawl.</p>
            }

            <p class="sh-note">{{ r.note }}</p>
          }
        }
      </article>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .sh-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
    .sh-head h2 { margin: 0; }
    .sh-muted { opacity: 0.72; margin: 4px 0; }
    .sh-alert { color: #d64545; margin: 12px 0; }
    .sh-summary { display: grid; grid-template-columns: 160px 1fr; gap: 24px; align-items: center; margin: 16px 0 8px; }
    .sh-score { position: relative; width: 140px; height: 140px; }
    .sh-score svg { width: 100%; height: 100%; }
    .sh-track { fill: none; stroke: rgba(128, 128, 128, 0.22); stroke-width: 10; }
    .sh-arc { fill: none; stroke-width: 10; stroke-linecap: round; }
    .sh-score-text { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
    .sh-score-text strong { font-size: 2.1rem; line-height: 1; }
    .sh-score-text span { font-size: 0.8rem; opacity: 0.75; margin-top: 4px; }
    .sh-counts { display: flex; gap: 20px; flex-wrap: wrap; list-style: none; padding: 0; margin: 0 0 8px; }
    .sh-counts li { display: flex; align-items: center; gap: 6px; }
    .sh-counts strong { font-size: 1.25rem; }
    .sh-dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: #8a8f98; }
    .tone-error, .tone-broken, .tone-server { background: #d64545; }
    .tone-warning, .tone-redirect { background: #e0a100; }
    .tone-notice, .tone-unreachable { background: #8a8f98; }
    .tone-ok { background: #1a9f6b; }
    .sh-changes { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin: 6px 0 0; }
    .sh-chip { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 0.75rem; font-weight: 600; color: #fff; background: #8a8f98; }
    .sh-chip.sev-critical { background: #b3261e; }
    .sh-chip.sev-high { background: #d64545; }
    .sh-chip.sev-medium { background: #c98a00; }
    .sh-chip.sev-low { background: #5f7d95; }
    .sh-trend { margin-top: 20px; }
    .sh-trend h3 { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 0 0 8px; font-size: 1rem; }
    .sh-trend-chart { width: 100%; max-width: 520px; height: auto; display: block; }
    .sh-trend-grid { stroke: rgba(128, 128, 128, 0.25); stroke-width: 1; stroke-dasharray: 3 3; }
    .sh-trend-line { stroke: #4f7cff; stroke-width: 2.5; stroke-linejoin: round; stroke-linecap: round; }
    .sh-trend-dot { fill: #4f7cff; }
    .sh-trend-note { font-size: 0.8rem; }
    .sh-status { margin-top: 20px; }
    .sh-status h3, .sh-section h3 { margin: 0 0 8px; font-size: 1rem; }
    .sh-bar { display: flex; height: 12px; border-radius: 999px; overflow: hidden; background: rgba(128, 128, 128, 0.2); }
    .sh-seg { display: block; height: 100%; }
    .sh-legend { display: flex; gap: 16px; flex-wrap: wrap; list-style: none; padding: 0; margin: 8px 0 0; font-size: 0.9rem; }
    .sh-legend li { display: flex; align-items: center; gap: 6px; }
    .sh-section { margin-top: 24px; }
    .sh-issue { border: 1px solid rgba(128, 128, 128, 0.28); border-radius: 10px; margin-bottom: 8px; }
    .sh-issue summary { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 14px; cursor: pointer; flex-wrap: wrap; }
    .sh-issue-title { font-weight: 600; }
    .sh-badges { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .sh-pages { font-size: 0.85rem; opacity: 0.75; }
    .sh-issue-body { padding: 0 14px 12px; }
    .sh-urls { margin: 4px 0 0; padding-left: 18px; font-size: 0.85rem; word-break: break-all; }
    .sh-actions { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 12px; }
    .sh-queue-result { font-size: 0.85rem; }
    .sh-queue-error { color: #d64545; }
    .sh-more { margin-top: 4px; }
    .sh-note { margin-top: 24px; font-size: 0.82rem; opacity: 0.7; }
    @media (max-width: 640px) {
      .sh-summary { grid-template-columns: 1fr; justify-items: center; text-align: center; }
      .sh-counts { justify-content: center; }
    }
  `]
})
export class SiteHealthComponent implements OnInit {
  private readonly service = inject(SiteHealthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly expanded = signal<ReadonlySet<string>>(new Set<string>());

  readonly report = signal<SiteHealth | null>(null);
  readonly history = signal<SiteHealthHistory | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly queueingCode = signal<string | null>(null);
  readonly queueResults = signal<Readonly<Record<string, QueueResult>>>({});

  readonly scoreColor = computed(() => {
    const score = this.report()?.healthScore ?? 0;
    return score >= 90 ? '#1a9f6b' : score >= 75 ? '#6aa84f' : score >= 50 ? '#e0a100' : '#d64545';
  });

  readonly scoreDash = computed(() => {
    const circumference = 2 * Math.PI * SCORE_RING_RADIUS;
    const score = Math.min(100, Math.max(0, this.report()?.healthScore ?? 0));
    return `${(score / 100) * circumference} ${circumference}`;
  });

  readonly trend = computed<TrendChart | null>(() => {
    const history = this.history();
    const scored = (history?.points ?? []).filter(point => point.healthScore !== null);
    if (scored.length < 2) {
      return null;
    }

    const step = (TREND_WIDTH - TREND_PADDING * 2) / (scored.length - 1);
    const coordinates = scored.map((point, index) => ({
      x: TREND_PADDING + index * step,
      y: TREND_PADDING + (1 - (point.healthScore ?? 0) / 100) * (TREND_HEIGHT - TREND_PADDING * 2),
      point
    }));
    const first = scored[0].healthScore ?? 0;
    const last = scored[scored.length - 1].healthScore ?? 0;

    return {
      width: TREND_WIDTH,
      height: TREND_HEIGHT,
      line: coordinates.map(item => `${item.x.toFixed(1)},${item.y.toFixed(1)}`).join(' '),
      coordinates,
      change: history?.scoreChange ?? null,
      summary: `Site health score across the last ${scored.length} crawls, from ${first} to ${last} out of 100.`
    };
  });

  readonly statusSegments = computed<StatusSegment[]>(() => {
    const status = this.report()?.pageStatus;
    if (!status) {
      return [];
    }

    const total = status.healthy + status.redirected + status.clientErrors +
      status.serverErrors + status.unreachable;
    if (total === 0) {
      return [];
    }

    return [
      { label: 'Healthy', tone: 'ok', count: status.healthy },
      { label: 'Redirected', tone: 'redirect', count: status.redirected },
      { label: 'Broken (4xx)', tone: 'broken', count: status.clientErrors },
      { label: 'Server errors (5xx)', tone: 'server', count: status.serverErrors },
      { label: 'Unreachable', tone: 'unreachable', count: status.unreachable }
    ]
      .filter(segment => segment.count > 0)
      .map(segment => ({ ...segment, percent: (segment.count / total) * 100 }));
  });

  readonly statusSummary = computed(() =>
    'Crawled page status: ' +
    this.statusSegments().map(segment => `${segment.count} ${segment.label.toLowerCase()}`).join(', ')
  );

  readonly sections = computed<IssueSection[]>(() => {
    const issues = this.report()?.issues ?? [];
    const expanded = this.expanded();
    const definitions: { category: SiteHealthIssueGroup['category']; label: string }[] = [
      { category: 'Error', label: 'Errors' },
      { category: 'Warning', label: 'Warnings' },
      { category: 'Notice', label: 'Notices' }
    ];

    return definitions
      .map(definition => {
        const items = issues.filter(issue => issue.category === definition.category);
        const isExpanded = expanded.has(definition.category);
        return {
          category: definition.category,
          label: definition.label,
          total: items.length,
          hidden: Math.max(0, items.length - COLLAPSED_ISSUE_LIMIT),
          isExpanded,
          visible: isExpanded ? items : items.slice(0, COLLAPSED_ISSUE_LIMIT)
        };
      })
      .filter(section => section.total > 0);
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.siteHealth()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: report => {
          this.report.set(report);
          this.queueResults.set({});
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.error.set(this.describeError(error));
          this.loading.set(false);
        }
      });

    // The trend is a bonus: if it fails the rest of the report still works.
    this.service.siteHealthHistory()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: history => this.history.set(history),
        error: () => this.history.set(null)
      });
  }

  toggleSection(category: string): void {
    this.expanded.update(current => {
      const next = new Set(current);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }

      return next;
    });
  }

  queueIssue(issue: SiteHealthIssueGroup): void {
    if (this.queueingCode() !== null) {
      return;
    }

    this.queueingCode.set(issue.code);
    this.service.queueIssue(issue.code)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: result => {
          this.setQueueResult(issue.code, { ok: true, message: this.describeQueueResult(result) });
          this.queueingCode.set(null);
        },
        error: (error: unknown) => {
          this.setQueueResult(issue.code, { ok: false, message: this.describeQueueError(error) });
          this.queueingCode.set(null);
        }
      });
  }

  private setQueueResult(code: string, result: QueueResult): void {
    this.queueResults.update(current => ({ ...current, [code]: result }));
  }

  private describeQueueResult(result: SiteHealthActionResult): string {
    if (result.created === 0) {
      return result.alreadyQueued === 1
        ? 'This page is already in the Optimization Queue.'
        : `All ${result.alreadyQueued} affected pages are already in the Optimization Queue.`;
    }

    const added = `Added ${result.created} ${result.created === 1 ? 'page' : 'pages'} as drafts for review`;
    const skipped = result.alreadyQueued > 0 ? `; ${result.alreadyQueued} already queued` : '';
    const more = result.moreAvailable
      ? `. Only the first ${MAX_QUEUED_PAGES} pages were added, so queue this issue again for the rest.`
      : '.';
    return added + skipped + more;
  }

  private describeQueueError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) {
        return 'The Optimization Queue is not included in your current plan.';
      }

      if (error.status === 404) {
        return 'No open findings match this issue any more. Refresh the report.';
      }
    }

    return 'This issue could not be added to the queue. Try again in a moment.';
  }

  private describeError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) {
        return 'Site health is not included in your current plan.';
      }

      if (error.status === 0) {
        return 'The site health service could not be reached. Check your connection and try again.';
      }
    }

    return 'Site health could not be loaded. Try again in a moment.';
  }
}
