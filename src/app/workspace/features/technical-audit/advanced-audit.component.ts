import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  AdvancedAudit,
  AdvancedAuditService,
  AdvancedCategory,
  AdvancedCheck
} from '../../../advanced-audit.service';
import { SiteHealthService } from '../../../site-health.service';
import { SectionHelpComponent } from '../dashboard/section-help.component';

interface QueueResult {
  ok: boolean;
  message: string;
}

interface MatrixCell {
  code: string;
  title: string;
  tone: 'idle' | 'pass' | 'fail';
}

const RING_RADIUS = 18;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

@Component({
  selector: 'app-advanced-audit',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink, SectionHelpComponent],
  template: `
    <section class="page da">
      <article class="da-card">
        <header class="da-head">
          <div>
            <p class="eyebrow">DEEP CHECKS</p>
            <h2>Technical SEO deep checks</h2>
            <p class="da-sub">
              Run {{ audit()?.checksAvailable ?? 22 }} targeted checks across security, mobile, indexability, content, and crawl setup. Findings also update your site health score.
            </p>
          </div>
          <div class="da-head-actions">
            <app-section-help
              label="Deep checks"
              description="Runs additional technical, security, mobile and content checks on selected high-link pages. Results include affected-page counts and examples; they may take up to 90 seconds and can contribute findings to the site health report.">
            </app-section-help>
            <button type="button" class="button primary" (click)="run()" [disabled]="running() || loading()">
              {{ running() ? 'Analyzing…' : evaluated() ? 'Re-run deep checks' : 'Run deep checks' }}
            </button>
          </div>
        </header>

        @if (running()) {
          <div class="da-progress" role="status" aria-live="polite">
            <div class="da-progress-bar"><span></span></div>
            <p>Reading your best-linked pages and evaluating every check. This can take up to a minute and a half.</p>
          </div>
        }

        @if (loading() && !audit()) {
          <div class="da-skeleton" aria-busy="true"><span></span><span></span><span></span><span></span></div>
        }

        @if (error()) {
          <p class="da-alert" role="alert">{{ error() }}</p>
        }

        @if (audit(); as a) {
          <div class="da-tiles">
            <div class="da-tile tone-good" title="Checks that currently have no affected pages in the latest deep-check run.">
              <span class="da-tile-label">Checks passing</span>
              <strong>{{ evaluated() ? (passedTotal() | number) : '—' }}</strong>
              <small>of {{ a.checksAvailable }} checks</small>
            </div>
            <div class="da-tile tone-bad" title="Checks with one or more affected pages in the latest deep-check run.">
              <span class="da-tile-label">Checks with issues</span>
              <strong>{{ evaluated() ? (failedTotal() | number) : '—' }}</strong>
              <small>{{ evaluated() ? ((a.totalIssues | number) + ' page-level issues') : 'Run to evaluate' }}</small>
            </div>
            <div class="da-tile tone-info" title="Number of pages included in the latest deep-check run.">
              <span class="da-tile-label">Pages analyzed</span>
              <strong>{{ a.pagesAnalyzed > 0 ? (a.pagesAnalyzed | number) : '—' }}</strong>
              <small>{{ a.pagesAnalyzed > 0 ? 'in the latest run' : 'No run in this session' }}</small>
            </div>
            <div class="da-tile tone-gold" title="Date and time of the most recent deep-check run.">
              <span class="da-tile-label">Last checked</span>
              <strong class="da-date">{{ a.lastCheckedAt ? (a.lastCheckedAt | date: 'MMM d') : 'Not yet' }}</strong>
              <small>{{ a.lastCheckedAt ? (a.lastCheckedAt | date: 'shortTime') : 'Deep checks have not run' }}</small>
            </div>
          </div>

          @if (ranNow() && (a.newIssues > 0 || a.resolvedIssues > 0)) {
            <p class="da-delta">
              <span class="da-chip bad">{{ a.newIssues | number }} new</span>
              <span class="da-chip good">{{ a.resolvedIssues | number }} resolved</span>
              <span class="da-muted">compared with the previous deep check</span>
            </p>
          }

          <div class="da-matrix-panel">
            <div class="da-matrix-head">
              <div>
                <strong>Check matrix</strong>
                <span class="da-muted da-matrix-summary">{{ matrixSummary() }}</span>
              </div>
              <div class="da-matrix-legend">
                <span><i class="da-legend-dot idle"></i>Not run</span>
                <span><i class="da-legend-dot pass"></i>Pass</span>
                <span><i class="da-legend-dot fail"></i>Issue</span>
                <app-section-help
                  label="Deep-check matrix"
                  description="Each mark represents one check. Grey means not run, green means no affected pages were reported, and red means at least one affected page. Hover a mark to see its check name.">
                </app-section-help>
              </div>
            </div>
            <div class="da-matrix" role="img" [attr.aria-label]="matrixSummary()">
              @for (cell of matrix(); track cell.code; let i = $index) {
                <span [class]="'da-cell ' + cell.tone" [attr.title]="cell.title" [style.animation-delay.ms]="i * 18"></span>
              }
            </div>
          </div>

          <div class="da-grid">
            @for (cat of a.categories; track cat.category) {
              <article [class]="'da-cat ' + categoryTone(cat)">
                <header class="da-cat-head">
                  <svg class="da-ring" viewBox="0 0 44 44" aria-hidden="true">
                    <circle class="da-ring-track" cx="22" cy="22" r="18"></circle>
                    <circle class="da-ring-value" cx="22" cy="22" r="18" transform="rotate(-90 22 22)"
                      [attr.stroke-dasharray]="ringDash(cat)"></circle>
                    <text class="da-ring-number" x="22" y="26" text-anchor="middle">
                      {{ evaluated() ? cat.passed : '—' }}
                    </text>
                  </svg>
                  <div>
                    <h3>{{ cat.category }}</h3>
                    <span class="da-muted da-category-progress">
                      {{ evaluated() ? (cat.passed + ' of ' + cat.checks.length + ' passing') : (cat.checks.length + ' checks') }}
                    </span>
                  </div>
                  <app-section-help
                    [label]="cat.category + ' checks'"
                    [description]="cat.checks.length + ' checks in this group. Expand a check with affected pages to review its example URLs and consider a review-only queue action.'">
                  </app-section-help>
                </header>
                <ul class="da-checks">
                  @for (check of cat.checks; track check.code) {
                    <li>
                      <button type="button" class="da-check" [disabled]="!evaluated() || check.pagesAffected === 0"
                        [attr.title]="!evaluated() ? 'Run deep checks to evaluate this item.' : check.pagesAffected > 0 ? 'Expand to review example affected URLs and a review-only queue action.' : 'No affected pages were reported for this check.'"
                        [attr.aria-expanded]="isOpen(check.code)" (click)="toggle(check.code)">
                        <span [class]="'da-dot ' + dotTone(check)"></span>
                        <span class="da-check-title">{{ check.title }}</span>
                        @if (!evaluated()) {
                          <span class="da-idle">Not run</span>
                        } @else if (check.pagesAffected > 0) {
                          <span [class]="'da-count sev-' + check.severity.toLowerCase()">
                            {{ check.pagesAffected | number }} {{ check.pagesAffected === 1 ? 'page' : 'pages' }}
                          </span>
                        } @else {
                          <span class="da-pass">Passed</span>
                        }
                      </button>
                      @if (isOpen(check.code)) {
                        <div class="da-detail">
                          <p class="da-muted">Examples</p>
                          <ul class="da-urls">
                            @for (url of check.exampleUrls; track url) {
                              <li>{{ url }}</li>
                            }
                          </ul>
                          <div class="da-actions">
                            <button type="button" class="button ghost" (click)="queue(check)" [disabled]="queueingCode() !== null">
                              {{ queueingCode() === check.code ? 'Adding…' : 'Add to Optimization Queue' }}
                            </button>
                            @if (queueResults()[check.code]; as result) {
                              <span class="da-queue" [class.err]="!result.ok" role="status">{{ result.message }}</span>
                              @if (result.ok) {
                                <a routerLink="/optimization-queue">Open queue</a>
                              }
                            }
                          </div>
                        </div>
                      }
                    </li>
                  }
                </ul>
              </article>
            }
          </div>

          <p class="da-note">{{ a.note }}</p>
        }
      </article>
    </section>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .da { box-sizing: border-box; width: 100%; min-width: 0; }
    .da-card { position: relative; box-sizing: border-box; width: 100%; min-width: 0; background: radial-gradient(ellipse at 100% 0%, rgba(91, 105, 220, 0.06), transparent 38%), linear-gradient(155deg, #fff 0%, #fbfcff 100%); border: 1px solid #dfe6f2; border-radius: 20px; padding: 26px; overflow: hidden; color: #172033; box-shadow: 0 3px 8px rgba(27, 39, 61, 0.035), 0 20px 46px rgba(27, 39, 61, 0.06); }
    .da-card::before { content: ''; position: absolute; inset: 0 0 auto 0; height: 3px; background: linear-gradient(90deg, #5968dc, #6482ef 55%, #55b5c8); }
    .da-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 20px; padding-bottom: 20px; border-bottom: 1px solid #e9edf4; }
    .da-card .da-head { box-sizing: border-box; display: grid; width: 100%; height: auto; min-height: 0; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 20px; margin: 0; padding: 0 0 20px; border-bottom: 1px solid #e9edf4; background: transparent; }
    .da-head>div:first-child { min-width: 0; }
    .da-head-actions { display: flex; align-items: center; justify-content: flex-end; gap: 10px; flex: 0 0 auto; }
    .da-head h2 { color: #202c42; font-size: 24px; letter-spacing: -0.65px; }
    .da-head .eyebrow { color: #6674d7; }
    .da-head-actions .button.primary { border-radius: 9px; background: linear-gradient(135deg, #5968d9, #4f73d2); color: #fff; box-shadow: 0 5px 12px rgba(79, 103, 207, 0.2); }
    .da-head-actions .button.primary:hover { background: linear-gradient(135deg, #4d5dc9, #4165c4); }
    .da-sub { max-width: 660px; margin-top: 7px; color: #748095; font-size: 12px; line-height: 1.65; overflow-wrap: anywhere; }
    .da-alert { margin: 14px 0; padding: 11px 13px; border: 1px solid #f1d2d0; border-radius: 10px; background: #fff5f4; color: #b43e39; font-size: 12px; }
    .da-muted { color: #8490a4; font-size: 11px; }
    .da-progress { margin-top: 16px; padding: 14px 16px; border: 1px solid #e3e9f3; border-radius: 13px; background: #f7f9fe; }
    .da-progress p { margin-top: 8px; color: #748095; font-size: 12px; }
    .da-progress-bar { height: 8px; border-radius: 999px; background: #e7ebf5; overflow: hidden; }
    .da-progress-bar span { display: block; width: 40%; height: 100%; border-radius: 999px; background: linear-gradient(90deg, #5968dc, #6284ed, #55b5c8); animation: da-slide 1.3s ease-in-out infinite; }

    .da-tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-top: 20px; }
    .da-tile { position: relative; display: grid; min-width: 0; min-height: 104px; align-content: space-between; gap: 8px; padding: 15px 16px 14px; border-radius: 15px; border: 1px solid #e1e7f1; background: linear-gradient(145deg, #fff, #f8faff); overflow: hidden; box-shadow: 0 4px 13px rgba(34, 49, 85, 0.035); }
    .da-tile::after { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--tone, #97a3b7); }
    .da-tile.tone-good { --tone: #14a77d; }
    .da-tile.tone-bad { --tone: #e0483a; }
    .da-tile.tone-info { --tone: #596fe2; }
    .da-tile.tone-gold { --tone: #8065cf; }
    .da-tile-label { display: flex; min-width: 0; align-items: center; gap: 7px; color: #788397; font-family: 'DM Mono', monospace; font-size: 9px; letter-spacing: 0.8px; line-height: 1.45; text-transform: uppercase; }
    .da-tile-label::before { width: 7px; height: 7px; flex: none; border-radius: 50%; background: var(--tone, #97a3b7); content: ''; }
    .da-tile strong { color: #26354d; font-size: 27px; letter-spacing: -1px; line-height: 1.15; }
    .da-tile strong.da-date { font-size: 20px; }
    .da-tile small { font-size: 10.5px; color: #8490a4; }
    .da-delta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 13px 0 0; }
    .da-chip { padding: 4px 9px; border: 1px solid transparent; border-radius: 999px; font-size: 11px; font-weight: 800; }
    .da-chip.bad { border-color: #f6d8d6; color: #a83b37; background: #fff0ef; }
    .da-chip.good { border-color: #d4eee2; color: #177859; background: #eaf7f1; }

    .da-matrix-panel { margin-top: 15px; padding: 17px 18px; border: 1px solid #e1e7f1; border-radius: 15px; background: linear-gradient(145deg, #f7f9fd, #f2f5fb); }
    .da-matrix-head { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
    .da-matrix-head>div:first-child { display: grid; justify-items: start; gap: 7px; }
    .da-matrix-head strong { color: #2b3a52; font-size: 13px; letter-spacing: -0.15px; }
    .da-matrix-head .da-muted { font-size: 10.5px; }
    .da-matrix-summary { padding: 5px 9px; border: 1px solid #dfe6f0; border-radius: 999px; background: #fff; color: #60708a; }
    .da-matrix-legend { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    .da-matrix-legend>span { display: inline-flex; align-items: center; gap: 5px; color: #748095; font-size: 10px; }
    .da-legend-dot { width: 8px; height: 8px; border-radius: 50%; background: #c3cbd8; }
    .da-legend-dot.pass { background: #14a77d; }
    .da-legend-dot.fail { background: #e0483a; }
    .da-matrix { display: flex; flex-wrap: wrap; gap: 7px; margin: 14px 0 0; }
    .da-cell { display: grid; width: 27px; height: 27px; place-items: center; border: 1px solid #dce3ed; border-radius: 8px; background: linear-gradient(145deg, #f1f3f7, #e8edf4); color: #7d899d; font-size: 12px; font-weight: 800; box-shadow: 0 2px 4px rgba(34, 49, 85, 0.05); animation: da-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
    .da-cell::after { content: '-'; }
    .da-cell.pass { border-color: #c9e8db; background: linear-gradient(145deg, #e7f7f0, #d8f1e7); color: #148360; }
    .da-cell.pass::after { content: '✓'; }
    .da-cell.fail { border-color: #f0cfcb; background: linear-gradient(145deg, #fff1ef, #ffe5e1); color: #bd4d46; }
    .da-cell.fail::after { content: '!'; }

    .da-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 16px; margin-top: 20px; }
    .da-cat { position: relative; min-width: 0; border: 1px solid #dfe6f0; border-radius: 17px; padding: 17px 17px 12px; background: linear-gradient(155deg, #fff, #f8faff); overflow: hidden; box-shadow: 0 7px 20px rgba(34, 49, 85, 0.055); }
    .da-cat::before { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: var(--cat, #c3cbd8); }
    .da-cat.good { --cat: #14a77d; }
    .da-cat.bad { --cat: #e0483a; }
    .da-cat-head { display: flex; align-items: center; gap: 12px; margin: 0 0 7px; padding-bottom: 13px; border-bottom: 1px solid #e9edf4; }
    .da-cat .da-cat-head { box-sizing: border-box; display: flex; width: 100%; height: auto; min-height: 0; align-items: center; gap: 12px; margin: 0 0 7px; padding: 0 0 13px; border-bottom: 1px solid #e9edf4; background: transparent; }
    .da-cat-head>div { display: grid; min-width: 0; gap: 6px; }
    .da-cat-head h3 { margin: 0; color: #2b3a52; font-size: 15px; letter-spacing: -0.25px; }
    .da-cat-head>app-section-help { margin-left: auto; align-self: flex-start; }
    .da-category-progress { display: inline-flex; width: fit-content; padding: 4px 8px; border: 1px solid #dcefe6; border-radius: 999px; background: #eff8f3; color: #28785f; font-size: 9px; font-weight: 700; }
    .da-cat.bad .da-category-progress { border-color: #f1d8d5; background: #fff3f1; color: #a74d46; }
    .da-cat.idle .da-category-progress { border-color: #e2e7ef; background: #f3f5f8; color: #738098; }
    .da-ring { width: 48px; height: 48px; flex: none; padding: 3px; border-radius: 50%; background: linear-gradient(145deg, #fff, #f0f3f9); filter: drop-shadow(0 2px 4px rgba(30, 43, 66, 0.08)); }
    .da-ring circle { fill: none; stroke-width: 4; }
    .da-ring-track { stroke: #e8edf5; }
    .da-ring-value { stroke: var(--cat, #c3cbd8); stroke-linecap: round; transition: stroke-dasharray 0.8s cubic-bezier(0.22, 0.8, 0.2, 1); }
    .da-ring-number { fill: var(--cat, #8b97aa); font-size: 11px; font-weight: 800; }
    .da-checks { list-style: none; padding: 0; margin: 0; }
    .da-checks li { border-top: 1px solid #edf0f5; }
    .da-checks li:first-child { border-top: 0; }
    .da-check { box-sizing: border-box; width: 100%; min-width: 0; display: flex; align-items: center; gap: 10px; padding: 10px 7px; border: 0; border-radius: 8px; background: transparent; text-align: left; font: inherit; color: inherit; cursor: pointer; transition: background-color 0.15s ease; }
    .da-check:not(:disabled):hover { background: #f4f6fc; }
    .da-check:has(.da-count) { background: linear-gradient(100deg, #fff7f6, #fff); }
    .da-check:not(:disabled):has(.da-count):hover { background: #fff0ee; }
    .da-check:not(:disabled):has(.da-count)::after { color: #a84c45; content: '›'; font-size: 20px; font-weight: 500; line-height: 1; }
    .da-check:disabled { cursor: default; }
    .da-check:focus-visible { outline: 2px solid #6475de; outline-offset: -2px; }
    .da-check:not(:disabled):hover .da-check-title { color: #4e60c5; }
    .da-dot { width: 10px; height: 10px; border-radius: 50%; flex: none; background: #c3cbd8; }
    .da-dot.pass { background: #14a77d; box-shadow: 0 0 0 3px rgba(20, 167, 125, 0.16); }
    .da-dot.fail { background: #e0483a; box-shadow: 0 0 0 3px rgba(224, 72, 58, 0.16); }
    .da-check-title { flex: 1; min-width: 0; font-size: 12px; line-height: 1.45; transition: color 0.15s ease; }
    .da-pass { display: inline-flex; flex: none; align-items: center; gap: 5px; padding: 4px 8px; border: 1px solid #d6ede2; border-radius: 999px; background: #eff8f3; color: #237b5e; font-size: 10px; font-weight: 750; }
    .da-pass::before { content: '✓'; font-size: 10px; }
    .da-idle { flex: none; padding: 4px 8px; border: 1px solid #e3e8f0; border-radius: 999px; background: #f4f6f9; color: #7e899b; font-size: 10px; }
    .da-count { flex: none; padding: 4px 8px; border: 1px solid #f0d7d4; border-radius: 999px; background: #fff1ef; color: #a8433d; font-size: 10px; font-weight: 750; white-space: nowrap; }
    .da-count.sev-critical, .da-count.sev-high { border-color: #f0d1ce; background: #fff0ee; color: #a83b37; }
    .da-count.sev-medium { border-color: #eddfc4; background: #fbf5e8; color: #88651f; }
    .da-count.sev-low { border-color: #dbe5f0; background: #f0f5fa; color: #55718e; }
    .da-detail { margin: 0 7px 10px; padding: 12px 13px; border: 1px solid #e7ebf3; border-radius: 11px; background: #f8faff; }
    .da-urls { margin: 4px 0 0; padding-left: 16px; font-size: 11px; word-break: break-all; color: #5b6880; }
    .da-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 10px; }
    .da-actions .button.ghost { border-radius: 8px; }
    .da-actions a { color: #5368c9; font-size: 11px; font-weight: 650; text-decoration: none; }
    .da-actions a:hover { text-decoration: underline; }
    .da-queue { font-size: 11px; color: #5b6880; }
    .da-queue.err { color: #b43e39; }
    .da-note { margin-top: 20px; padding-top: 15px; border-top: 1px solid #e9edf4; color: #8490a4; font-size: 11.5px; line-height: 1.65; }
    .da-skeleton { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-top: 18px; }
    .da-skeleton span { height: 88px; border: 1px solid #e5eaf2; border-radius: 15px; background: linear-gradient(100deg, #eef1f7 30%, #f8f9fc 50%, #eef1f7 70%); background-size: 200% 100%; animation: da-shimmer 1.4s linear infinite; }

    @keyframes da-slide { 0% { transform: translateX(-100%); } 100% { transform: translateX(250%); } }
    @keyframes da-pop { from { transform: scale(0); opacity: 0; } to { transform: scale(1); } }
    @keyframes da-shimmer { to { background-position: -200% 0; } }

    :host-context(.dark-surface) .da-card { background: radial-gradient(ellipse at 100% 0%, rgba(91, 105, 220, 0.12), transparent 38%), linear-gradient(155deg, #182236, #151f31); border-color: #2b3a54; color: #edf2fb; }
    :host-context(.dark-surface) .da-head { border-color: #2a374d; }
    :host-context(.dark-surface) .da-head h2, :host-context(.dark-surface) .da-matrix-head strong, :host-context(.dark-surface) .da-cat-head h3, :host-context(.dark-surface) .da-tile strong { color: #e7edf7; }
    :host-context(.dark-surface) .da-progress, :host-context(.dark-surface) .da-tile, :host-context(.dark-surface) .da-cat, :host-context(.dark-surface) .da-matrix-panel { background: linear-gradient(145deg, #1a2840, #172338); border-color: #2b3a54; color: #edf2fb; }
    :host-context(.dark-surface) .da-progress-bar { background: #2a3850; }
    :host-context(.dark-surface) .da-sub,
    :host-context(.dark-surface) .da-muted,
    :host-context(.dark-surface) .da-tile-label,
    :host-context(.dark-surface) .da-tile small,
    :host-context(.dark-surface) .da-check-title,
    :host-context(.dark-surface) .da-idle,
    :host-context(.dark-surface) .da-urls,
    :host-context(.dark-surface) .da-queue,
    :host-context(.dark-surface) .da-note,
    :host-context(.dark-surface) .da-progress p { color: #aebbd0; }
    :host-context(.dark-surface) .da-checks li,
    :host-context(.dark-surface) .da-cat-head,
    :host-context(.dark-surface) .da-note { border-color: #2a374d; }
    :host-context(.dark-surface) .da-check:not(:disabled):hover { background: #202e45; }
    :host-context(.dark-surface) .da-detail { border-color: #34425a; background: #18263c; }
    :host-context(.dark-surface) .da-ring-track { stroke: #34425a; }
    :host-context(.dark-surface) .da-ring-number { fill: #b7c3d5; }
    :host-context(.dark-surface) .da-matrix-head .da-muted, :host-context(.dark-surface) .da-matrix-legend>span { color: #aab8ca; }
    :host-context(.dark-surface) .da-matrix-summary { border-color: #34425a; background: #172338; color: #bfcbdd; }
    :host-context(.dark-surface) .da-cell { border-color: #39475e; background: linear-gradient(145deg, #26354d, #202e44); color: #aab8ca; }
    :host-context(.dark-surface) .da-cell.pass { border-color: #28644f; background: linear-gradient(145deg, #1b473b, #193c34); color: #7dd5b1; }
    :host-context(.dark-surface) .da-cell.fail { border-color: #74433f; background: linear-gradient(145deg, #4a2d32, #38262f); color: #f2a19a; }
    :host-context(.dark-surface) .da-category-progress { border-color: #28644f; background: #1b473b; color: #9de0c2; }
    :host-context(.dark-surface) .da-cat.bad .da-category-progress { border-color: #74433f; background: #4a2d32; color: #f2aaa3; }
    :host-context(.dark-surface) .da-cat.idle .da-category-progress { border-color: #39475e; background: #202e44; color: #aab8ca; }
    :host-context(.dark-surface) .da-pass { border-color: #28644f; background: #1b473b; color: #9de0c2; }
    :host-context(.dark-surface) .da-idle { border-color: #39475e; background: #202e44; color: #aab8ca; }
    :host-context(.dark-surface) .da-count,
    :host-context(.dark-surface) .da-count.sev-critical,
    :host-context(.dark-surface) .da-count.sev-high { border-color: #74433f; background: #4a2d32; color: #f2aaa3; }
    :host-context(.dark-surface) .da-count.sev-medium { border-color: #675632; background: #403822; color: #e6ca82; }
    :host-context(.dark-surface) .da-count.sev-low { border-color: #3a526a; background: #22354a; color: #b4cbe0; }
    :host-context(.dark-surface) .da-check:has(.da-count) { background: linear-gradient(100deg, rgba(102, 52, 53, .2), transparent); }
    :host-context(.dark-surface) .da-check:not(:disabled):has(.da-count)::after { color: #f0a19a; }
    :host-context(.dark-surface) .da-head-actions .button.primary { color: #fff; }
    :host-context(.dark-surface) .da-skeleton span { border-color: #2b3a54; background: linear-gradient(100deg, #202d43 30%, #29374e 50%, #202d43 70%); }

    @media (max-width: 1000px) {
      .da-card .da-head { grid-template-columns: minmax(0, 1fr); gap: 12px; }
      .da-head-actions { width: 100%; justify-content: space-between; }
      .da-tiles, .da-skeleton { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 800px) {
      .da-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 600px) {
      .da-card { padding: 20px 16px; }
      .da-card .da-head { grid-template-columns: minmax(0, 1fr); gap: 12px; }
      .da-head-actions { width: 100%; justify-content: space-between; }
      .da-head-actions .button.primary { flex: 1; }
    }
    @media (prefers-reduced-motion: reduce) {
      .da-progress-bar span, .da-cell, .da-skeleton span { animation: none; }
      .da-ring-value { transition: none; }
      .da-check { transition: none; }
    }
  `]
})
export class AdvancedAuditComponent implements OnInit {
  private readonly service = inject(AdvancedAuditService);
  private readonly health = inject(SiteHealthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly audit = signal<AdvancedAudit | null>(null);
  readonly loading = signal(false);
  readonly running = signal(false);
  readonly error = signal<string | null>(null);
  readonly ranNow = signal(false);
  readonly queueingCode = signal<string | null>(null);
  readonly queueResults = signal<Readonly<Record<string, QueueResult>>>({});
  private readonly open = signal<ReadonlySet<string>>(new Set<string>());

  /** True once the deep checks have been run for this site, now or earlier. */
  readonly evaluated = computed(() => this.ranNow() || !!this.audit()?.lastCheckedAt);

  readonly passedTotal = computed(() =>
    (this.audit()?.categories ?? []).reduce((sum, category) => sum + category.passed, 0)
  );

  readonly failedTotal = computed(() =>
    (this.audit()?.categories ?? []).reduce((sum, category) => sum + category.failed, 0)
  );

  readonly matrix = computed<MatrixCell[]>(() => {
    const evaluated = this.evaluated();
    return (this.audit()?.categories ?? []).flatMap(category =>
      category.checks.map(check => ({
        code: check.code,
        title: check.title,
        tone: !evaluated ? 'idle' as const : check.pagesAffected > 0 ? 'fail' as const : 'pass' as const
      }))
    );
  });

  readonly matrixSummary = computed(() =>
    this.evaluated()
      ? `${this.passedTotal()} of ${this.passedTotal() + this.failedTotal()} deep checks pass.`
      : 'Deep checks have not been run yet.'
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.status()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: audit => {
          this.audit.set(audit);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.error.set(this.describeError(error, 'Deep checks could not be loaded. Try again in a moment.'));
          this.loading.set(false);
        }
      });
  }

  run(): void {
    if (this.running()) {
      return;
    }

    this.running.set(true);
    this.error.set(null);
    this.service.run()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: audit => {
          this.audit.set(audit);
          this.ranNow.set(true);
          this.queueResults.set({});
          this.open.set(new Set<string>());
          this.running.set(false);
        },
        error: (error: unknown) => {
          this.error.set(this.describeError(error, 'The deep checks could not be completed. Try again in a moment.'));
          this.running.set(false);
        }
      });
  }

  categoryTone(category: AdvancedCategory): string {
    if (!this.evaluated()) {
      return 'idle';
    }

    return category.failed > 0 ? 'bad' : 'good';
  }

  dotTone(check: AdvancedCheck): string {
    if (!this.evaluated()) {
      return 'idle';
    }

    return check.pagesAffected > 0 ? 'fail' : 'pass';
  }

  ringDash(category: AdvancedCategory): string {
    const total = category.checks.length;
    const share = this.evaluated() && total > 0 ? category.passed / total : 0;
    return `${(share * RING_CIRCUMFERENCE).toFixed(1)} ${RING_CIRCUMFERENCE.toFixed(1)}`;
  }

  isOpen(code: string): boolean {
    return this.open().has(code);
  }

  toggle(code: string): void {
    this.open.update(current => {
      const next = new Set(current);
      if (next.has(code)) {
        next.delete(code);
      } else {
        next.add(code);
      }

      return next;
    });
  }

  queue(check: AdvancedCheck): void {
    if (this.queueingCode() !== null) {
      return;
    }

    this.queueingCode.set(check.code);
    this.health.queueIssue(check.code)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: result => {
          const message = result.created === 0
            ? 'Already in the Optimization Queue.'
            : `Added ${result.created} ${result.created === 1 ? 'page' : 'pages'} as drafts for review` +
              (result.alreadyQueued > 0 ? `; ${result.alreadyQueued} already queued.` : '.');
          this.setQueueResult(check.code, { ok: true, message });
          this.queueingCode.set(null);
        },
        error: (error: unknown) => {
          this.setQueueResult(check.code, {
            ok: false,
            message: this.describeError(error, 'Could not add this check to the queue. Try again.')
          });
          this.queueingCode.set(null);
        }
      });
  }

  private setQueueResult(code: string, result: QueueResult): void {
    this.queueResults.update(current => ({ ...current, [code]: result }));
  }

  private describeError(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) {
        return 'This feature is not included in your current plan.';
      }

      if (error.status === 409) {
        return 'A crawl is running. Run the deep checks after it finishes.';
      }
    }

    return fallback;
  }
}
