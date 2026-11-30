import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiService, SearchPerformance, SeoOpportunity } from '../../../api.service';
import { KeywordMovers, KeywordMoversService } from '../../../keyword-movers.service';
import { SiteHealth, SiteHealthHistory, SiteHealthService } from '../../../site-health.service';
import { TopicClusters, TopicClustersService } from '../../../topic-clusters.service';
import { buildSeoReportHtml } from './seo-report.builder';

/** Turns a Search Console property or site URL into a short label for the report. */
function siteLabel(value: string | null | undefined): { name: string; host: string | null } {
  const raw = (value ?? '').trim().replace(/^sc-domain:/i, '');
  if (!raw) {
    return { name: 'Your website', host: null };
  }

  try {
    const url = new URL(raw.includes('://') ? raw : `https://${raw}`);
    const host = url.hostname.replace(/^www\./i, '');
    return { name: host, host };
  } catch {
    return { name: raw, host: null };
  }
}

@Component({
  selector: 'app-report-export',
  standalone: true,
  template: `
    <section class="page rx">
      <div class="rx-strip">
        <span class="rx-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"></path>
            <path d="M14 3v5h5"></path>
            <path d="M9 13h6M9 17h4"></path>
          </svg>
        </span>
        <div class="rx-copy">
          <strong>Share your progress</strong>
          <span>Create a clean report with performance, site health, keyword movement and topics. Save it as a PDF for your team or clients.</span>
        </div>
        <button type="button" class="button primary" (click)="create()" [disabled]="busy()">
          {{ busy() ? 'Preparing…' : 'Create report' }}
        </button>
      </div>
      @if (error()) {
        <p class="rx-alert" role="alert">{{ error() }}</p>
      }
    </section>
  `,
  styles: [`
    :host { display: block; }
    .rx-strip { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; padding: 16px 20px; border-radius: 16px; border: 1px solid #e6e9f0; background: linear-gradient(100deg, #fff7ef 0%, #fff 55%, #f3f5ff 100%); box-shadow: 0 1px 2px rgba(23, 32, 51, 0.04), 0 10px 26px rgba(23, 32, 51, 0.05); }
    .rx-icon { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 12px; background: #fff; color: #e9671d; box-shadow: 0 2px 8px rgba(23, 32, 51, 0.1); flex: none; }
    .rx-copy { flex: 1 1 260px; display: grid; gap: 2px; }
    .rx-copy strong { font-size: 14px; letter-spacing: -0.2px; color: #172033; }
    .rx-copy span { font-size: 12px; color: #748095; line-height: 1.5; }
    .rx-alert { margin: 10px 4px 0; font-size: 12px; color: #d64545; }
  `]
})
export class ReportExportComponent {
  private readonly api = inject(ApiService);
  private readonly health = inject(SiteHealthService);
  private readonly movers = inject(KeywordMoversService);
  private readonly topics = inject(TopicClustersService);
  private readonly destroyRef = inject(DestroyRef);

  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  create(): void {
    if (this.busy()) {
      return;
    }

    // Open the window straight from the click so the browser does not treat it as a pop-up.
    const reportWindow = window.open('', '_blank');
    if (!reportWindow) {
      this.error.set('Your browser blocked the report window. Allow pop-ups for this site and try again.');
      return;
    }

    reportWindow.document.write('<!doctype html><meta charset="utf-8"><title>Preparing report</title><p>Preparing your report…</p>');
    this.busy.set(true);
    this.error.set(null);

    let finished = false;
    this.destroyRef.onDestroy(() => {
      if (!finished) {
        reportWindow.close();
      }
    });

    forkJoin({
      performance: this.api.dashboard().pipe(catchError(() => of(null as SearchPerformance | null))),
      opportunities: this.api.opportunities().pipe(catchError(() => of([] as SeoOpportunity[]))),
      health: this.health.siteHealth().pipe(catchError(() => of(null as SiteHealth | null))),
      healthHistory: this.health.siteHealthHistory().pipe(catchError(() => of(null as SiteHealthHistory | null))),
      movers: this.movers.keywordMovers().pipe(catchError(() => of(null as KeywordMovers | null))),
      topics: this.topics.topicClusters().pipe(catchError(() => of(null as TopicClusters | null)))
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(data => {
        finished = true;
        this.busy.set(false);
        if (!data.performance && !data.health && !data.movers && !data.topics) {
          reportWindow.close();
          this.error.set('The report data could not be loaded. Check your connection and try again.');
          return;
        }

        const site = siteLabel(data.health?.websiteUrl ?? data.performance?.measurementSiteUrl);
        const html = buildSeoReportHtml({
          siteName: site.name,
          siteHost: site.host,
          generatedAt: new Date(),
          performance: data.performance,
          health: data.health,
          healthHistory: data.healthHistory,
          movers: data.movers,
          topics: data.topics,
          opportunities: data.opportunities
        });
        reportWindow.document.open();
        reportWindow.document.write(html);
        reportWindow.document.close();
        reportWindow.document.getElementById('print-report')
          ?.addEventListener('click', () => reportWindow.print());
        reportWindow.document.getElementById('close-report')
          ?.addEventListener('click', () => reportWindow.close());
      });
  }
}
