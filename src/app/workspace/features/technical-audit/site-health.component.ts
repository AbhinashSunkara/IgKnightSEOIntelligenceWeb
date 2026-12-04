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
import { SectionHelpComponent } from '../dashboard/section-help.component';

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
  imports: [DatePipe, DecimalPipe, RouterLink, SectionHelpComponent],
  template: `
    <section class="page site-health">
      <article class="panel">
        <header class="sh-head">
          <div>
            <p class="eyebrow">SITE HEALTH</p>
            <h2>Site health report</h2>
            <p class="sh-muted">Latest crawl health, priority issues, and recent changes.</p>
          </div>
          <div class="sh-head-actions">
            <app-section-help
              label="Site health report"
              description="Summarizes findings and crawl coverage from the latest report. The internal score is not a Google, Lighthouse or ranking score.">
            </app-section-help>
            <button type="button" class="button ghost" (click)="load()" [disabled]="loading()">
              {{ loading() ? 'Loading…' : 'Refresh' }}
            </button>
          </div>
        </header>

        @if (loading() && !report()) {
          <p class="sh-muted sh-loading" aria-live="polite">Loading the latest crawl results…</p>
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
                <div class="sh-score-wrap">
                  <span class="sh-score-label">OVERALL SITE HEALTH</span>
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
                      <small>out of 100</small>
                    </div>
                  </div>
                  <app-section-help
                    label="Site health score"
                    description="An internal score based on open finding severity across checked pages, normalized to 0–100. It is not a Google or Lighthouse score and is not a direct ranking signal.">
                  </app-section-help>
                </div>
              }

              <div class="sh-facts">
                @if (r.issueCounts; as counts) {
                  <ul class="sh-counts" aria-label="Open issues by type">
                    <li>
                      <span class="sh-count-label"><span class="sh-dot tone-error"></span>Errors</span>
                      <strong>{{ counts.errors | number }}</strong>
                    </li>
                    <li>
                      <span class="sh-count-label"><span class="sh-dot tone-warning"></span>Warnings</span>
                      <strong>{{ counts.warnings | number }}</strong>
                    </li>
                    <li>
                      <span class="sh-count-label"><span class="sh-dot tone-notice"></span>Notices</span>
                      <strong>{{ counts.notices | number }}</strong>
                    </li>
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
                <div class="sh-subhead">
                  <h3>
                    Health trend <span class="sh-muted">(last {{ t.coordinates.length }} crawls)</span>
                    @if (t.change !== null) {
                      <span class="sh-chip" [class]="t.change >= 0 ? 'tone-ok' : 'tone-error'">
                        {{ t.change > 0 ? '+' : '' }}{{ t.change }} since the previous crawl
                      </span>
                    }
                  </h3>
                  <app-section-help
                    label="Health trend"
                    description="Shows this internal site health score across retained crawl reports. Changes compare consecutive reports and may reflect different page coverage as well as findings.">
                  </app-section-help>
                </div>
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
                <div class="sh-subhead">
                  <h3>Crawled page status</h3>
                  <app-section-help
                    label="Crawled page status"
                    description="Distribution of discovered routes by their crawl status in the latest report. It describes the crawl results, not Google indexing.">
                  </app-section-help>
                </div>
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
                <div class="sh-subhead">
                  <h3>{{ section.label }} <span class="sh-muted">({{ section.total | number }} issue types)</span></h3>
                  <app-section-help
                    label="Findings by severity"
                    description="Groups open findings by severity: Critical and High as errors, Medium as warnings, and Low as notices. Expand a finding to see affected-page examples and recommended actions.">
                  </app-section-help>
                </div>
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
    :host { display: block; min-width: 0; }
    .site-health { box-sizing: border-box; width: 100%; min-width: 0; }
    .site-health > .panel { position: relative; box-sizing: border-box; width: 100%; min-width: 0; overflow: hidden; border: 1px solid #dfe6f2; border-radius: 20px; padding: 26px; background: radial-gradient(ellipse at 100% 0%, rgba(91, 105, 220, 0.07), transparent 38%), linear-gradient(155deg, #fff 0%, #fbfcff 72%, #f5f7fc 100%); box-shadow: 0 3px 8px rgba(27, 39, 61, 0.035), 0 20px 46px rgba(27, 39, 61, 0.065); color: #172033; }
    .site-health > .panel::before { content: ''; position: absolute; inset: 0 0 auto; height: 3px; background: linear-gradient(90deg, #5968dc, #6482ef 55%, #55b5c8); }
    .sh-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 18px; padding-bottom: 20px; border-bottom: 1px solid #e9edf4; }
    .site-health .sh-head { box-sizing: border-box; display: grid; width: 100%; height: auto; min-height: 0; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 18px; margin: 0; padding: 0 0 20px; border-bottom: 1px solid #e9edf4; background: transparent; }
    .sh-head>div:first-child { min-width: 0; }
    .sh-head h2 { margin: 0; color: #202c42; font-size: 24px; letter-spacing: -0.65px; }
    .sh-head .eyebrow { margin-bottom: 6px; color: #6674d7; }
    .sh-head .sh-muted { max-width: 680px; line-height: 1.55; overflow-wrap: anywhere; }
    .sh-head-actions { display: flex; align-items: center; gap: 10px; }
    .sh-head-actions .button.ghost { border-color: #dce3f0; border-radius: 9px; background: #fff; color: #52617a; }
    .sh-head-actions .button.ghost:hover { border-color: #aeb9ee; background: #f5f7ff; color: #4858c5; }
    .sh-muted { opacity: 0.72; margin: 4px 0; }
    .sh-alert { margin: 14px 0; padding: 11px 13px; border: 1px solid #f1d2d0; border-radius: 10px; background: #fff5f4; color: #b43e39; }
    .site-health .sh-loading { margin: 16px 0 4px; padding: 12px 14px; border: 1px solid #e1e8f2; border-radius: 11px; background: #f7f9fd; color: #687891; line-height: 1.5; }
    .sh-summary { display: grid; grid-template-columns: minmax(210px, 260px) minmax(0, 1fr); gap: 18px; align-items: stretch; margin: 22px 0 8px; }
    .sh-score-wrap { position: relative; box-sizing: border-box; display: grid; min-width: 0; min-height: 204px; grid-template-rows: auto 1fr; justify-items: center; align-items: center; padding: 16px; border: 1px solid #e2e8f2; border-radius: 16px; background: linear-gradient(150deg, #f8faff, #f0f4fb); }
    .sh-score-label { justify-self: start; color: #7685a0; font-family: 'DM Mono', monospace; font-size: 9px; font-weight: 700; letter-spacing: 1px; }
    .sh-score { position: relative; width: 132px; height: 132px; filter: drop-shadow(0 5px 12px rgba(44, 58, 94, 0.08)); }
    .sh-score svg { width: 100%; height: 100%; }
    .sh-track { fill: none; stroke: #e8edf5; stroke-width: 9; }
    .sh-arc { fill: none; stroke-width: 10; stroke-linecap: round; }
    .sh-score-text { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
    .sh-score-text strong { color: #202c42; font-size: 2.15rem; line-height: 1; letter-spacing: -1px; }
    .sh-score-text span { margin-top: 5px; color: #52617a; font-size: 0.8rem; font-weight: 700; }
    .sh-score-text small { margin-top: 2px; color: #8490a4; font-size: 0.65rem; }
    .sh-score-wrap > app-section-help { position: absolute; top: 1px; right: 1px; }
    .sh-facts { box-sizing: border-box; display: grid; min-width: 0; align-content: center; gap: 13px; padding: 17px; border: 1px solid #e2e8f2; border-radius: 16px; background: linear-gradient(145deg, #f8faff, #f4f7fc); }
    .sh-counts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; list-style: none; padding: 0; margin: 0; }
    .sh-counts li { box-sizing: border-box; display: grid; min-width: 0; min-height: 84px; align-content: space-between; gap: 10px; padding: 12px; border: 1px solid #e3e9f2; border-radius: 12px; background: #fff; color: #59677e; font-size: 0.78rem; box-shadow: 0 3px 9px rgba(34, 49, 85, 0.025); }
    .sh-count-label { display: inline-flex; align-items: center; gap: 8px; color: #718098; font-size: 0.74rem; font-weight: 650; }
    .sh-counts strong { color: #26354d; font-size: 1.65rem; line-height: 1; letter-spacing: -0.8px; }
    .sh-dot { display: inline-block; width: 8px; height: 8px; flex: none; border-radius: 50%; background: #8a8f98; box-shadow: 0 0 0 3px rgba(138, 143, 152, 0.12); }
    .tone-error, .tone-broken, .tone-server { background: #d64545; }
    .tone-warning, .tone-redirect { background: #c69239; }
    .tone-notice, .tone-unreachable { background: #8a8f98; }
    .tone-ok { background: #1a9f6b; }
    .sh-changes { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin: 0; padding-top: 12px; border-top: 1px solid #e5eaf2; }
    .sh-chip { display: inline-flex; align-items: center; padding: 4px 9px; border: 1px solid transparent; border-radius: 999px; font-size: 0.72rem; font-weight: 700; color: #56657e; background: #edf1f8; }
    .sh-chip.tone-error { color: #a83b37; background: #fff0ef; border-color: #f6d8d6; }
    .sh-chip.tone-ok { color: #177859; background: #eaf7f1; border-color: #d4eee2; }
    .sh-chip.sev-critical, .sh-chip.sev-high { color: #a83b37; background: #fff0ef; border-color: #f6d8d6; }
    .sh-chip.sev-medium { color: #8e6519; background: #fff7e7; border-color: #f2e4bf; }
    .sh-chip.sev-low { color: #466896; background: #eef4ff; border-color: #dce7fa; }
    .sh-trend, .sh-status, .sh-section { margin-top: 18px; padding: 17px; border: 1px solid #e3e9f2; border-radius: 16px; background: linear-gradient(145deg, #fff, #f8faff); }
    .sh-subhead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
    .sh-subhead h3 { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 0; color: #2b3a52; font-size: 0.92rem; letter-spacing: -0.2px; }
    .sh-trend-chart { width: 100%; max-width: 640px; height: auto; display: block; padding: 12px 14px; border: 1px solid #e3e9f3; border-radius: 14px; background: linear-gradient(145deg, #f8faff, #f3f6fc); }
    .sh-trend-grid { stroke: #dfe5ef; stroke-width: 1; stroke-dasharray: 3 4; }
    .sh-trend-line { stroke: #596fe2; stroke-width: 2.8; stroke-linejoin: round; stroke-linecap: round; }
    .sh-trend-dot { fill: #596fe2; stroke: #fff; stroke-width: 1.5; }
    .sh-trend-note { font-size: 0.8rem; }
    .sh-bar { display: flex; height: 13px; border-radius: 999px; overflow: hidden; background: #e8edf5; box-shadow: inset 0 1px 2px rgba(30, 43, 66, 0.08); }
    .sh-seg { display: block; height: 100%; }
    .sh-legend { display: flex; gap: 10px; flex-wrap: wrap; list-style: none; padding: 0; margin: 10px 0 0; font-size: 0.82rem; }
    .sh-legend li { display: inline-flex; align-items: center; gap: 7px; padding: 6px 9px; border: 1px solid #e8edf4; border-radius: 9px; background: #fbfcfe; color: #5d6b82; }
    .sh-issue { border: 1px solid #e5eaf2; border-radius: 12px; margin-bottom: 9px; background: rgba(255, 255, 255, 0.88); transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease; }
    .sh-issue[open] { border-color: #bcc7f1; box-shadow: 0 8px 20px rgba(34, 49, 85, 0.07); }
    .sh-issue summary { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 11px 13px; cursor: pointer; flex-wrap: wrap; font-size: 0.85rem; }
    .sh-issue summary:focus-visible { outline: 2px solid #6475de; outline-offset: 2px; border-radius: 10px; }
    .sh-issue-title { color: #33425a; font-size: 0.88rem; font-weight: 650; }
    .sh-badges { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .sh-pages { color: #718098; font-size: 0.73rem; }
    .sh-issue-body { padding: 2px 14px 14px; color: #56657b; font-size: 0.82rem; line-height: 1.55; }
    .sh-issue-body > p:first-child { margin-top: 0; }
    .sh-urls { margin: 4px 0 0; padding-left: 18px; color: #596981; font-size: 0.78rem; word-break: break-all; }
    .sh-actions { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 12px; }
    .sh-actions .button.primary { border-radius: 9px; background: linear-gradient(135deg, #5968d9, #4f73d2); color: #fff; box-shadow: 0 5px 12px rgba(79, 103, 207, 0.2); }
    .sh-actions .button.primary:hover { background: linear-gradient(135deg, #4d5dc9, #4165c4); }
    .sh-actions a { color: #5368c9; font-size: 0.82rem; font-weight: 650; text-decoration: none; }
    .sh-actions a:hover { text-decoration: underline; }
    .sh-queue-result { font-size: 0.85rem; }
    .sh-queue-error { color: #b43e39; }
    .sh-more { margin-top: 4px; }
    .sh-note { margin-top: 24px; color: #748198; font-size: 0.82rem; line-height: 1.65; }
    :host-context(.dark-surface) .site-health > .panel { border-color: #2b3a54; background: radial-gradient(ellipse at 100% 0%, rgba(91, 105, 220, 0.12), transparent 38%), linear-gradient(155deg, #182236 0%, #151f31 100%); color: #edf2fb; box-shadow: 0 18px 42px rgba(0, 0, 0, 0.18); }
    :host-context(.dark-surface) .sh-head { border-color: #2a374d; }
    :host-context(.dark-surface) .sh-head h2, :host-context(.dark-surface) .sh-score-text strong, :host-context(.dark-surface) .sh-counts strong, :host-context(.dark-surface) .sh-subhead h3, :host-context(.dark-surface) .sh-issue-title { color: #e7edf7; }
    :host-context(.dark-surface) .sh-head-actions .button.ghost, :host-context(.dark-surface) .sh-counts li, :host-context(.dark-surface) .sh-legend li { border-color: #34425a; background: #1b2940; color: #c5d0e0; }
    :host-context(.dark-surface) .sh-muted, :host-context(.dark-surface) .sh-pages, :host-context(.dark-surface) .sh-issue-body, :host-context(.dark-surface) .sh-urls { color: #b7c3d5; opacity: 1; }
    :host-context(.dark-surface) .sh-note { color: #aab8ca; }
    :host-context(.dark-surface) .site-health .sh-loading { border-color: #34425a; background: #1a2840; color: #b7c3d5; }
    :host-context(.dark-surface) .sh-facts, :host-context(.dark-surface) .sh-score-wrap, :host-context(.dark-surface) .sh-trend-chart { border-color: #2b3a54; background: linear-gradient(145deg, #1a2840, #172338); }
    :host-context(.dark-surface) .sh-counts li { border-color: #34425a; background: #1b2940; }
    :host-context(.dark-surface) .sh-count-label { color: #b7c3d5; }
    :host-context(.dark-surface) .sh-counts strong { color: #e7edf7; }
    :host-context(.dark-surface) .sh-score-label { color: #aab8ca; }
    :host-context(.dark-surface) .sh-changes { border-color: #2a374d; }
    :host-context(.dark-surface) .sh-track { stroke: #34425a; }
    :host-context(.dark-surface) .sh-bar { background-color: #28364d; }
    :host-context(.dark-surface) .sh-trend-grid { stroke: #34425a; }
    :host-context(.dark-surface) .sh-trend-dot { stroke: #172338; }
    :host-context(.dark-surface) .sh-trend, :host-context(.dark-surface) .sh-status, :host-context(.dark-surface) .sh-section { border-color: #2a374d; background: linear-gradient(145deg, #18263c, #151f31); }
    :host-context(.dark-surface) .sh-issue { border-color: #2b3a54; background: rgba(25, 37, 57, 0.72); }
    :host-context(.dark-surface) .sh-issue[open] { border-color: #5968a9; }
    @media (max-width: 900px) {
      .site-health .sh-head { grid-template-columns: minmax(0, 1fr); }
      .sh-head-actions { justify-content: flex-end; }
      .sh-summary { grid-template-columns: minmax(160px, 0.65fr) minmax(0, 1.6fr); gap: 12px; }
      .sh-counts { gap: 7px; }
      .sh-counts li { padding: 10px; }
    }
    @media (max-width: 700px) {
      .site-health > .panel { padding: 21px 17px; }
      .site-health .sh-head { grid-template-columns: minmax(0, 1fr); gap: 12px; }
      .sh-head-actions { width: 100%; justify-content: space-between; }
      .sh-summary { grid-template-columns: 1fr; }
      .sh-score-wrap { min-height: 190px; }
      .sh-facts { padding: 13px; }
    }
    @media (max-width: 520px) {
      .sh-head h2 { font-size: 21px; }
      .sh-counts { grid-template-columns: 1fr; }
      .sh-counts li { min-height: 68px; }
      .sh-summary { grid-template-columns: 1fr; justify-items: center; text-align: center; }
      .sh-counts { justify-content: center; }
      .sh-facts { width: 100%; box-sizing: border-box; }
      .sh-issue summary { align-items: flex-start; }
    }
    @media (prefers-reduced-motion: reduce) { .sh-issue { transition: none; } }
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
    return score >= 90 ? '#1a9f6b' : score >= 75 ? '#6aa84f' : score >= 50 ? '#c69239' : '#d64545';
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
