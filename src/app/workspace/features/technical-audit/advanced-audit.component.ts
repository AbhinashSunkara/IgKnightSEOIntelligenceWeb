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
            <h2>Security, mobile, content and more</h2>
            <p class="da-sub">
              {{ audit()?.checksAvailable ?? 22 }} extra checks that go beyond the basic crawl. Issues found here count toward your site health score.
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
                <span class="da-muted">{{ matrixSummary() }}</span>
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
                  </svg>
                  <div>
                    <h3>{{ cat.category }}</h3>
                    <span class="da-muted">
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
    :host { display: block; }
    .da-card { position: relative; background: #fff; border: 1px solid #e6e9f0; border-radius: 16px; padding: 22px 24px 24px; overflow: hidden; color: #172033; box-shadow: 0 1px 2px rgba(23, 32, 51, 0.04), 0 14px 34px rgba(23, 32, 51, 0.06); }
    .da-card::before { content: ''; position: absolute; inset: 0 0 auto 0; height: 3px; background: linear-gradient(90deg, #ff9a4d, #ff7927 45%, #4f6bed); }
    .da-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
    .da-head-actions { display: flex; align-items: center; gap: 10px; }
    .da-head h2 { font-size: 20px; letter-spacing: -0.4px; }
    .da-sub { margin-top: 6px; font-size: 12px; color: #748095; max-width: 560px; line-height: 1.55; }
    .da-alert { color: #d64545; margin: 14px 0; font-size: 12px; }
    .da-muted { font-size: 11px; color: #8490a4; }
    .da-progress { margin-top: 16px; }
    .da-progress p { margin-top: 8px; font-size: 12px; color: #748095; }
    .da-progress-bar { height: 8px; border-radius: 999px; background: #eef0f6; overflow: hidden; }
    .da-progress-bar span { display: block; width: 40%; height: 100%; border-radius: 999px; background: linear-gradient(90deg, #ff9a4d, #ff7927, #4f6bed); animation: da-slide 1.3s ease-in-out infinite; }

    .da-tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-top: 18px; }
    .da-tile { position: relative; display: grid; gap: 2px; padding: 14px 16px; border-radius: 14px; border: 1px solid #e6e9f0; background: linear-gradient(180deg, #fff, #fafbfe); overflow: hidden; }
    .da-tile::after { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--tone, #97a3b7); }
    .da-tile.tone-good { --tone: #14a77d; }
    .da-tile.tone-bad { --tone: #e0483a; }
    .da-tile.tone-info { --tone: #4f6bed; }
    .da-tile.tone-gold { --tone: #f5a524; }
    .da-tile-label { font-family: 'DM Mono', monospace; font-size: 9.5px; letter-spacing: 1px; color: #788397; text-transform: uppercase; }
    .da-tile strong { font-size: 26px; letter-spacing: -1px; line-height: 1.15; }
    .da-tile strong.da-date { font-size: 20px; }
    .da-tile small { font-size: 10.5px; color: #8490a4; }
    .da-delta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 12px 0 0; }
    .da-chip { font-size: 11px; font-weight: 800; padding: 3px 9px; border-radius: 999px; }
    .da-chip.bad { color: #c23d2e; background: #fdecea; }
    .da-chip.good { color: #14946d; background: #e9f8f2; }

    .da-matrix-panel { margin-top: 16px; padding: 14px 16px; border: 1px solid #e6e9f0; border-radius: 14px; background: linear-gradient(180deg, #fff, #fafbfe); }
    .da-matrix-head { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
    .da-matrix-head>div:first-child { display: grid; gap: 3px; }
    .da-matrix-head strong { font-size: 12px; }
    .da-matrix-head .da-muted { font-size: 10.5px; }
    .da-matrix-legend { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    .da-matrix-legend>span { display: inline-flex; align-items: center; gap: 5px; color: #748095; font-size: 10px; }
    .da-legend-dot { width: 8px; height: 8px; border-radius: 50%; background: #c3cbd8; }
    .da-legend-dot.pass { background: #14a77d; }
    .da-legend-dot.fail { background: #e0483a; }
    .da-matrix { display: flex; flex-wrap: wrap; gap: 5px; margin: 12px 0 0; }
    .da-cell { width: 22px; height: 10px; border-radius: 999px; background: #dde1ec; animation: da-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
    .da-cell.pass { background: linear-gradient(90deg, #14a77d, #4fd1a8); }
    .da-cell.fail { background: linear-gradient(90deg, #e0483a, #ff8a7a); }

    .da-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-top: 18px; }
    .da-cat { position: relative; border: 1px solid #e6e9f0; border-radius: 14px; padding: 16px 16px 10px; background: linear-gradient(180deg, #fff, #fafbfe); overflow: hidden; }
    .da-cat::before { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: var(--cat, #c3cbd8); }
    .da-cat.good { --cat: #14a77d; }
    .da-cat.bad { --cat: #e0483a; }
    .da-cat-head { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
    .da-cat-head h3 { font-size: 14px; letter-spacing: -0.2px; }
    .da-cat-head>app-section-help { margin-left: auto; align-self: flex-start; }
    .da-ring { width: 44px; height: 44px; flex: none; }
    .da-ring circle { fill: none; stroke-width: 5; }
    .da-ring-track { stroke: #eef0f6; }
    .da-ring-value { stroke: var(--cat, #c3cbd8); stroke-linecap: round; transition: stroke-dasharray 0.8s cubic-bezier(0.22, 0.8, 0.2, 1); }
    .da-checks { list-style: none; padding: 0; margin: 0; }
    .da-checks li { border-top: 1px solid #f0f2f7; }
    .da-check { width: 100%; display: flex; align-items: center; gap: 10px; padding: 9px 2px; border: 0; background: transparent; text-align: left; font: inherit; color: inherit; cursor: pointer; }
    .da-check:disabled { cursor: default; }
    .da-check:focus-visible { outline: 2px solid #e9671d; outline-offset: -2px; border-radius: 6px; }
    .da-check:not(:disabled):hover .da-check-title { color: #e9671d; }
    .da-dot { width: 10px; height: 10px; border-radius: 50%; flex: none; background: #c3cbd8; }
    .da-dot.pass { background: #14a77d; box-shadow: 0 0 0 3px rgba(20, 167, 125, 0.16); }
    .da-dot.fail { background: #e0483a; box-shadow: 0 0 0 3px rgba(224, 72, 58, 0.16); }
    .da-check-title { flex: 1; font-size: 12px; line-height: 1.4; transition: color 0.15s ease; }
    .da-pass { font-size: 11px; font-weight: 700; color: #14946d; }
    .da-idle { font-size: 11px; color: #98a2b5; }
    .da-count { font-size: 10.5px; font-weight: 800; color: #fff; padding: 2px 8px; border-radius: 999px; background: #8a8f98; white-space: nowrap; }
    .da-count.sev-critical { background: #b3261e; }
    .da-count.sev-high { background: #d64545; }
    .da-count.sev-medium { background: #c98a00; }
    .da-count.sev-low { background: #5f7d95; }
    .da-detail { padding: 0 2px 12px 20px; }
    .da-urls { margin: 4px 0 0; padding-left: 16px; font-size: 11px; word-break: break-all; color: #5b6880; }
    .da-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 10px; }
    .da-queue { font-size: 11px; color: #5b6880; }
    .da-queue.err { color: #d64545; }
    .da-note { margin-top: 18px; font-size: 11.5px; color: #8490a4; line-height: 1.6; }
    .da-skeleton { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-top: 18px; }
    .da-skeleton span { height: 84px; border-radius: 14px; background: linear-gradient(100deg, #eef0f6 30%, #f8f9fc 50%, #eef0f6 70%); background-size: 200% 100%; animation: da-shimmer 1.4s linear infinite; }

    @keyframes da-slide { 0% { transform: translateX(-100%); } 100% { transform: translateX(250%); } }
    @keyframes da-pop { from { transform: scale(0); opacity: 0; } to { transform: scale(1); } }
    @keyframes da-shimmer { to { background-position: -200% 0; } }

    :host-context(.dark-surface) .da-card, :host-context(.dark-surface) .da-tile, :host-context(.dark-surface) .da-cat, :host-context(.dark-surface) .da-matrix-panel { background: #172033; border-color: #273248; color: #edf2fb; }
    :host-context(.dark-surface) .da-checks li { border-color: #273248; }
    :host-context(.dark-surface) .da-matrix-head .da-muted, :host-context(.dark-surface) .da-matrix-legend>span { color: #aab8ca; }

    @media (max-width: 1000px) {
      .da-tiles, .da-skeleton { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 800px) {
      .da-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 600px) {
      .da-card { padding: 18px 14px 20px; }
    }
    @media (prefers-reduced-motion: reduce) {
      .da-progress-bar span, .da-cell, .da-skeleton span { animation: none; }
      .da-ring-value { transition: none; }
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
