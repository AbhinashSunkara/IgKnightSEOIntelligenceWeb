import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, Input, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  BenchmarkEntry,
  CompetitorBenchmark,
  CompetitorBenchmarkService
} from '../../../competitor-benchmark.service';

interface BarRow {
  domain: string;
  isOwn: boolean;
  value: number;
  width: number;
  label: string;
  chip: string | null;
  chipTone: 'up' | 'down' | 'flat' | null;
  rank: number | null;
}

interface MapPoint {
  domain: string;
  label: string;
  isOwn: boolean;
  x: number;
  y: number;
  r: number;
  title: string;
  anchor: 'start' | 'end';
}

interface BenchmarkMap {
  w: number;
  h: number;
  padL: number;
  padR: number;
  padT: number;
  padB: number;
  points: MapPoint[];
  xTicks: { x: number; label: string }[];
  yTicks: { y: number; label: string }[];
}

const MAX_COMPETITORS = 5;
const OPR_MAX = 10;
const HOST_PATTERN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}$/;
const compactFormatter = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

/** Reduces what a person typed (a URL, with a path, with www) to a bare domain, or null. */
function normalizeDomain(value: string): string | null {
  let text = value.trim().toLowerCase();
  if (!text) {
    return null;
  }

  text = text.replace(/^[a-z][a-z0-9+.-]*:\/\//, '');
  text = text.split(/[/?#]/)[0].replace(/^www\./, '').replace(/:\d+$/, '');
  return text.length <= 253 && HOST_PATTERN.test(text) ? text : null;
}

@Component({
  selector: 'app-competitor-benchmark',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink],
  template: `
    <section class="page cb">
      <article class="cb-card">
        <header class="cb-head">
          <div>
            <p class="eyebrow">COMPETITOR BENCHMARK</p>
            <h2>How your authority compares</h2>
            <p class="cb-sub">
              Compare your domain with up to {{ maxCompetitors }} competitors on provider-sourced authority and referring domains.
            </p>
          </div>
          @if (hasResult()) {
            <button type="button" class="button ghost" (click)="exportCsv()">Export CSV</button>
          }
        </header>

        <form class="cb-add" (submit)="add($event)">
          <input type="text" name="competitor" autocomplete="off" inputmode="url" spellcheck="false"
            placeholder="competitor.com" [value]="draft()" (input)="onDraft($event)"
            [disabled]="competitors().length >= maxCompetitors" aria-label="Competitor domain">
          <button type="submit" class="button ghost" [disabled]="!draft().trim() || competitors().length >= maxCompetitors">Add</button>
        </form>
        @if (inputError()) {
          <p class="cb-alert" role="alert">{{ inputError() }}</p>
        }

        @if (competitors().length) {
          <ul class="cb-chips" aria-label="Competitors to compare">
            @for (domain of competitors(); track domain) {
              <li>
                <span>{{ domain }}</span>
                <button type="button" (click)="remove(domain)" [attr.aria-label]="'Remove ' + domain">×</button>
              </li>
            }
          </ul>
        } @else {
          <p class="cb-hint">Add the domains of the sites you compete with for search visibility.</p>
        }

        <div class="cb-run">
          <button type="button" class="button primary" (click)="compare()" [disabled]="!competitors().length || loading()">
            {{ loading() ? 'Comparing…' : 'Compare' }}
          </button>
          <span class="cb-muted">Results are cached for 24 hours to protect the shared provider quota.</span>
        </div>

        @if (error()) {
          <p class="cb-alert" role="alert">{{ error() }}</p>
        }

        @if (result(); as r) {
          @if (r.message) {
            <p class="cb-unavailable">
              {{ r.message }}
              @if (!r.websiteConfigured) { <a routerLink="/setup">Open setup</a> }
            </p>
          } @else {
            @if (r.insights.length) {
              <ul class="cb-insights">
                @for (insight of r.insights; track insight) {
                  <li>{{ insight }}</li>
                }
              </ul>
            }

            <div class="cb-grid">
              <div class="cb-panel">
                <h3>Authority score</h3>
                <p class="cb-muted">Open Page Rank, 0 to 10. Higher is stronger.</p>
                <ul class="cb-bars">
                  @for (row of authorityRows(); track row.domain; let i = $index) {
                    <li [class.own]="row.isOwn">
                      <div class="cb-bar-top">
                        <span class="cb-rank">{{ row.rank ?? '–' }}</span>
                        <b>{{ row.domain }}</b>
                        @if (row.isOwn) { <em>You</em> }
                        @if (row.chip) { <span [class]="'cb-chip ' + row.chipTone">{{ row.chip }}</span> }
                        <strong>{{ row.label }}</strong>
                      </div>
                      <div class="cb-track"><span [style.width.%]="row.width" [style.animation-delay.ms]="i * 80"></span></div>
                    </li>
                  }
                </ul>
              </div>

              <div class="cb-panel">
                <h3>Referring domains</h3>
                <p class="cb-muted">Distinct domains the provider sees linking to each site.</p>
                <ul class="cb-bars">
                  @for (row of linkRows(); track row.domain; let i = $index) {
                    <li [class.own]="row.isOwn">
                      <div class="cb-bar-top">
                        <span class="cb-rank">{{ row.rank ?? '–' }}</span>
                        <b>{{ row.domain }}</b>
                        @if (row.isOwn) { <em>You</em> }
                        @if (row.chip) { <span [class]="'cb-chip ' + row.chipTone">{{ row.chip }}</span> }
                        <strong>{{ row.label }}</strong>
                      </div>
                      <div class="cb-track alt"><span [style.width.%]="row.width" [style.animation-delay.ms]="i * 80"></span></div>
                    </li>
                  }
                </ul>
              </div>
            </div>

            @if (map(); as m) {
              <div class="cb-map-wrap">
                <h3>Authority map</h3>
                <p class="cb-muted">Further right means stronger authority. Higher up means more referring domains, on a logarithmic scale.</p>
                <svg class="cb-map" [attr.viewBox]="'0 0 ' + m.w + ' ' + m.h" role="img"
                  aria-label="Scatter chart of authority score against referring domains for the compared domains">
                  @for (tick of m.yTicks; track tick.label) {
                    <line class="cb-grid-line" [attr.x1]="m.padL" [attr.x2]="m.w - m.padR" [attr.y1]="tick.y" [attr.y2]="tick.y"></line>
                    <text class="cb-axis" [attr.x]="m.padL - 8" [attr.y]="tick.y + 3.5" text-anchor="end">{{ tick.label }}</text>
                  }
                  @for (tick of m.xTicks; track tick.label) {
                    <text class="cb-axis" [attr.x]="tick.x" [attr.y]="m.h - 14" text-anchor="middle">{{ tick.label }}</text>
                  }
                  <text class="cb-axis-title" [attr.x]="(m.padL + m.w - m.padR) / 2" [attr.y]="m.h - 1" text-anchor="middle">Authority score</text>
                  @for (point of m.points; track point.domain; let i = $index) {
                    <g class="cb-point" [class.own]="point.isOwn" [style.animation-delay.ms]="i * 90">
                      <circle [attr.cx]="point.x" [attr.cy]="point.y" [attr.r]="point.r" tabindex="0" role="img" [attr.aria-label]="point.title">
                        <title>{{ point.title }}</title>
                      </circle>
                      <text [attr.x]="point.anchor === 'start' ? point.x + point.r + 6 : point.x - point.r - 6" [attr.y]="point.y + 4"
                        [attr.text-anchor]="point.anchor">{{ point.label }}</text>
                    </g>
                  }
                </svg>
              </div>
            }

            <div class="cb-table" role="region" aria-label="Benchmark details" tabindex="0">
              <table>
                <thead>
                  <tr>
                    <th>Domain</th><th>Scope</th>
                    <th class="num">Authority</th><th class="num">Rank</th><th class="num">Gap to you</th>
                    <th class="num">Referring domains</th><th class="num">Rank</th><th class="num">Vs. you</th>
                  </tr>
                </thead>
                <tbody>
                  @for (entry of r.entries; track entry.domain) {
                    <tr [class.own]="entry.isOwn">
                      <td>{{ entry.domain }} @if (entry.isOwn) { <em>You</em> }</td>
                      <td>{{ entry.dataScope }}</td>
                      @if (entry.found) {
                        <td class="num">{{ entry.openPageRank !== null ? (entry.openPageRank | number: '1.0-2') : '–' }}</td>
                        <td class="num">{{ entry.authorityRank ?? '–' }}</td>
                        <td class="num">{{ gapText(entry) }}</td>
                        <td class="num">{{ entry.referringDomains !== null ? (entry.referringDomains | number) : '–' }}</td>
                        <td class="num">{{ entry.referringDomainsRank ?? '–' }}</td>
                        <td class="num">{{ ratioText(entry) }}</td>
                      } @else {
                        <td class="num cb-muted" colspan="6">Not found by the provider</td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <p class="cb-note">
              @if (r.asOf) { Provider data as of {{ r.asOf }}. }
              @if (r.fetchedAt) { Fetched {{ r.fetchedAt | date: 'medium' }}. }
              {{ r.note }}
            </p>
          }
        }
      </article>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .cb-card { position: relative; background: #fff; border: 1px solid #e6e9f0; border-radius: 16px; padding: 22px 24px 24px; overflow: hidden; color: #172033; box-shadow: 0 1px 2px rgba(23, 32, 51, 0.04), 0 14px 34px rgba(23, 32, 51, 0.06); }
    .cb-card::before { content: ''; position: absolute; inset: 0 0 auto 0; height: 3px; background: linear-gradient(90deg, #ff9a4d, #ff7927 45%, #4f6bed); }
    .cb-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
    .cb-head h2 { font-size: 20px; letter-spacing: -0.4px; }
    .cb-sub { margin-top: 6px; font-size: 12px; color: #748095; max-width: 600px; line-height: 1.55; }
    .cb-muted { font-size: 11.5px; color: #8490a4; }
    .cb-alert { color: #d64545; margin: 10px 0; font-size: 12px; }
    .cb-hint { margin: 12px 0 0; font-size: 12px; color: #8490a4; }
    .cb-add { display: flex; gap: 8px; margin-top: 18px; flex-wrap: wrap; }
    .cb-add input { flex: 1 1 260px; max-width: 420px; padding: 10px 12px; border: 1px solid #e0e4ee; border-radius: 10px; font: inherit; font-size: 13px; background: #fafbfe; }
    .cb-add input:focus-visible { outline: 2px solid #ff7927; outline-offset: 1px; }
    .cb-chips { list-style: none; padding: 0; margin: 12px 0 0; display: flex; flex-wrap: wrap; gap: 8px; }
    .cb-chips li { display: inline-flex; align-items: center; gap: 6px; padding: 5px 6px 5px 12px; border-radius: 999px; background: #eef0f6; font-size: 12px; font-weight: 600; }
    .cb-chips button { width: 20px; height: 20px; border: 0; border-radius: 50%; background: #dde1ec; color: #5b6880; cursor: pointer; line-height: 1; }
    .cb-chips button:hover { background: #ffd2ad; color: #a8620f; }
    .cb-run { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 16px; }
    .cb-unavailable { margin: 18px 0 0; padding: 14px 16px; border-radius: 12px; background: #fff5ea; color: #7a4a1d; font-size: 12.5px; line-height: 1.6; }
    .cb-unavailable a { color: #e9671d; font-weight: 800; margin-left: 6px; text-decoration: none; }

    .cb-insights { list-style: none; padding: 0; margin: 20px 0 0; display: grid; gap: 8px; }
    .cb-insights li { padding: 11px 14px 11px 16px; border-radius: 12px; background: linear-gradient(90deg, #fff5ea, #f5f6ff); border-left: 4px solid #ff7927; font-size: 12.5px; line-height: 1.55; animation: cb-in 0.4s ease both; }
    .cb-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 20px; }
    .cb-panel { border: 1px solid #e6e9f0; border-radius: 14px; padding: 16px 18px 14px; background: linear-gradient(180deg, #fff, #fafbfe); }
    .cb-panel h3, .cb-map-wrap h3 { font-size: 15px; letter-spacing: -0.3px; }
    .cb-bars { list-style: none; padding: 0; margin: 14px 0 0; display: grid; gap: 14px; }
    .cb-bar-top { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; font-size: 12px; flex-wrap: wrap; }
    .cb-bar-top b { overflow: hidden; text-overflow: ellipsis; }
    .cb-bar-top em, .cb-table em { font-style: normal; font-size: 9px; font-weight: 800; padding: 2px 7px; border-radius: 999px; background: #ffe6d4; color: #c0510f; }
    .cb-bar-top strong { margin-left: auto; font-size: 13px; }
    .cb-rank { width: 20px; height: 20px; display: grid; place-items: center; border-radius: 50%; background: #eef0f6; font-size: 10px; font-weight: 800; color: #5b6880; flex: none; }
    .cb-bars li.own .cb-rank { background: #ff7927; color: #fff; }
    .cb-track { height: 10px; border-radius: 999px; background: #eef0f6; overflow: hidden; }
    .cb-track span { display: block; height: 100%; border-radius: 999px; background: linear-gradient(90deg, #8aa0ff, #4f6bed); transform-origin: left; animation: cb-grow 0.9s cubic-bezier(0.22, 0.8, 0.2, 1) both; }
    .cb-track.alt span { background: linear-gradient(90deg, #5fe0d2, #12a79a); }
    .cb-bars li.own .cb-track span { background: linear-gradient(90deg, #ff9a4d, #ff7927); }
    .cb-chip { font-size: 10px; font-weight: 800; padding: 2px 8px; border-radius: 999px; }
    .cb-chip.up { color: #c23d2e; background: #fdecea; }
    .cb-chip.down { color: #14946d; background: #e9f8f2; }
    .cb-chip.flat { color: #6b778b; background: #eef0f6; }

    .cb-map-wrap { margin-top: 24px; }
    .cb-map { width: 100%; max-width: 720px; height: auto; display: block; margin-top: 8px; overflow: visible; }
    .cb-grid-line { stroke: #edf0f5; stroke-width: 1; }
    .cb-axis { font-family: 'DM Mono', monospace; font-size: 10px; fill: #98a2b5; }
    .cb-axis-title { font-size: 10px; fill: #98a2b5; }
    .cb-point { animation: cb-pop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) both; transform-box: fill-box; transform-origin: center; }
    .cb-point circle { fill: #4f6bed; fill-opacity: 0.85; stroke: #fff; stroke-width: 2; cursor: pointer; outline: none; }
    .cb-point.own circle { fill: #ff7927; }
    .cb-point circle:hover, .cb-point circle:focus-visible { stroke: #172033; }
    .cb-point text { font-size: 11px; font-weight: 700; fill: #172033; }

    .cb-table { margin-top: 22px; overflow-x: auto; }
    .cb-table table { width: 100%; border-collapse: collapse; font-size: 12px; min-width: 640px; }
    .cb-table th { text-align: left; font-size: 9.5px; letter-spacing: 0.7px; text-transform: uppercase; color: #788397; border-bottom: 1px solid #e6e9f0; padding: 6px 8px; }
    .cb-table td { padding: 9px 8px; border-bottom: 1px solid #f0f2f7; }
    .cb-table tr.own td { background: #fffaf5; }
    .cb-table .num { text-align: right; white-space: nowrap; }
    .cb-note { margin-top: 18px; font-size: 11.5px; color: #8490a4; line-height: 1.6; }

    @keyframes cb-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
    @keyframes cb-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @keyframes cb-pop { from { transform: scale(0); opacity: 0; } to { transform: scale(1); } }

    :host-context(.dark-surface) .cb-card, :host-context(.dark-surface) .cb-panel { background: #172033; border-color: #273248; color: #edf2fb; }
    :host-context(.dark-surface) .cb-point text { fill: #edf2fb; }

    @media (max-width: 900px) {
      .cb-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 600px) {
      .cb-card { padding: 18px 14px 20px; }
    }
    @media (prefers-reduced-motion: reduce) {
      .cb-insights li, .cb-track span, .cb-point { animation: none; }
    }
  `]
})
export class CompetitorBenchmarkComponent implements OnInit {
  /** Keeps each account's competitor list separate in this browser. */
  @Input() accountKey = 'default';

  private readonly service = inject(CompetitorBenchmarkService);
  private readonly destroyRef = inject(DestroyRef);

  readonly maxCompetitors = MAX_COMPETITORS;
  readonly competitors = signal<string[]>([]);
  readonly draft = signal('');
  readonly inputError = signal<string | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly result = signal<CompetitorBenchmark | null>(null);

  readonly hasResult = computed(() => {
    const result = this.result();
    return !!result && !result.message && result.entries.length > 0;
  });

  readonly authorityRows = computed<BarRow[]>(() =>
    this.rows(
      entry => entry.openPageRank,
      entry => entry.authorityRank,
      value => value.toFixed(2).replace(/\.?0+$/, ''),
      value => (value / OPR_MAX) * 100,
      (entry, own) => entry.authorityGap === null ? null
        : { text: `${entry.authorityGap > 0 ? '+' : ''}${entry.authorityGap.toFixed(1)} vs you`, tone: entry.authorityGap > 0 ? 'up' : entry.authorityGap < 0 ? 'down' : 'flat' },
      (a, b) => b - a
    )
  );

  readonly linkRows = computed<BarRow[]>(() => {
    const entries = this.result()?.entries.filter(entry => entry.found && entry.referringDomains !== null) ?? [];
    const max = Math.max(1, ...entries.map(entry => entry.referringDomains ?? 0));
    return this.rows(
      entry => entry.referringDomains,
      entry => entry.referringDomainsRank,
      value => compactFormatter.format(value),
      value => Math.sqrt(value / max) * 100,
      entry => entry.referringDomainsRatio === null ? null
        : { text: `${entry.referringDomainsRatio.toFixed(1)}× you`, tone: entry.referringDomainsRatio > 1 ? 'up' : entry.referringDomainsRatio < 1 ? 'down' : 'flat' },
      (a, b) => b - a
    );
  });

  readonly map = computed<BenchmarkMap | null>(() => {
    const entries = (this.result()?.entries ?? []).filter(entry =>
      entry.found && entry.openPageRank !== null && entry.referringDomains !== null);
    if (entries.length < 2) {
      return null;
    }

    const w = 640;
    const h = 320;
    const padL = 54;
    const padR = 28;
    const padT = 20;
    const padB = 40;
    const maxLinks = Math.max(10, ...entries.map(entry => entry.referringDomains ?? 0));
    const logMax = Math.log10(1 + maxLinks * 1.2);
    const xOf = (value: number): number => padL + (Math.min(OPR_MAX, Math.max(0, value)) / OPR_MAX) * (w - padL - padR);
    const yOf = (value: number): number => padT + (1 - Math.log10(1 + value) / logMax) * (h - padT - padB);

    const points: MapPoint[] = entries.map(entry => {
      const x = xOf(entry.openPageRank ?? 0);
      const label = entry.domain.length > 22 ? `${entry.domain.slice(0, 21)}…` : entry.domain;
      return {
        domain: entry.domain,
        label: entry.isOwn ? `${label} (you)` : label,
        isOwn: entry.isOwn,
        x,
        y: yOf(entry.referringDomains ?? 0),
        r: entry.isOwn ? 10 : 8,
        title: `${entry.domain}: authority ${entry.openPageRank}, ${(entry.referringDomains ?? 0).toLocaleString()} referring domains`,
        anchor: x > w - padR - 150 ? 'end' : 'start'
      };
    });

    const yTicks: { y: number; label: string }[] = [];
    for (let power = 0; Math.pow(10, power) <= maxLinks * 1.2; power++) {
      const value = power === 0 ? 0 : Math.pow(10, power);
      yTicks.push({ y: yOf(value), label: compactFormatter.format(value) });
    }

    return {
      w,
      h,
      padL,
      padR,
      padT,
      padB,
      points,
      xTicks: [0, 2, 4, 6, 8, 10].map(value => ({ x: xOf(value), label: String(value) })),
      yTicks
    };
  });

  ngOnInit(): void {
    try {
      const saved = localStorage.getItem(this.storageKey());
      const parsed: unknown = saved ? JSON.parse(saved) : [];
      if (Array.isArray(parsed)) {
        this.competitors.set(
          parsed
            .filter((item): item is string => typeof item === 'string')
            .map(item => normalizeDomain(item))
            .filter((item): item is string => item !== null)
            .slice(0, MAX_COMPETITORS)
        );
      }
    } catch {
      // Browser storage may be unavailable. The list simply starts empty.
    }
  }

  onDraft(event: Event): void {
    this.draft.set((event.target as HTMLInputElement).value);
    this.inputError.set(null);
  }

  add(event: Event): void {
    event.preventDefault();
    const domain = normalizeDomain(this.draft());
    if (!domain) {
      this.inputError.set('Enter a domain such as competitor.com.');
      return;
    }

    if (this.competitors().includes(domain)) {
      this.inputError.set('That competitor is already in the list.');
      return;
    }

    if (this.competitors().length >= MAX_COMPETITORS) {
      this.inputError.set(`You can compare up to ${MAX_COMPETITORS} competitors at a time.`);
      return;
    }

    this.competitors.update(current => [...current, domain]);
    this.draft.set('');
    this.inputError.set(null);
    this.persist();
  }

  remove(domain: string): void {
    this.competitors.update(current => current.filter(item => item !== domain));
    this.persist();
  }

  compare(): void {
    if (this.loading() || this.competitors().length === 0) {
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.service.compare(this.competitors())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: result => {
          this.result.set(result);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.error.set(this.describeError(error));
          this.loading.set(false);
        }
      });
  }

  gapText(entry: BenchmarkEntry): string {
    if (entry.isOwn || entry.authorityGap === null) {
      return '–';
    }

    return `${entry.authorityGap > 0 ? '+' : ''}${entry.authorityGap.toFixed(1)}`;
  }

  ratioText(entry: BenchmarkEntry): string {
    return entry.isOwn || entry.referringDomainsRatio === null ? '–' : `${entry.referringDomainsRatio.toFixed(1)}×`;
  }

  exportCsv(): void {
    const result = this.result();
    if (!result || result.entries.length === 0) {
      return;
    }

    const lines: string[][] = [[
      'Domain', 'Is your site', 'Found by provider', 'Authority (Open Page Rank)', 'Authority rank',
      'Authority gap to you', 'Referring domains', 'Referring domains rank', 'Referring domains vs you', 'Scope'
    ]];
    for (const entry of result.entries) {
      lines.push([
        entry.domain,
        entry.isOwn ? 'Yes' : 'No',
        entry.found ? 'Yes' : 'No',
        entry.openPageRank === null ? '' : String(entry.openPageRank),
        entry.authorityRank === null ? '' : String(entry.authorityRank),
        entry.authorityGap === null ? '' : String(entry.authorityGap),
        entry.referringDomains === null ? '' : String(entry.referringDomains),
        entry.referringDomainsRank === null ? '' : String(entry.referringDomainsRank),
        entry.referringDomainsRatio === null ? '' : String(entry.referringDomainsRatio),
        entry.dataScope
      ]);
    }

    const csv = lines.map(line => line.map(cell => this.csvCell(cell)).join(',')).join('\r\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'competitor-benchmark.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  private rows(
    value: (entry: BenchmarkEntry) => number | null,
    rank: (entry: BenchmarkEntry) => number | null,
    format: (value: number) => string,
    width: (value: number) => number,
    chip: (entry: BenchmarkEntry, own: BenchmarkEntry | undefined) => { text: string; tone: 'up' | 'down' | 'flat' } | null,
    order: (a: number, b: number) => number
  ): BarRow[] {
    const entries = this.result()?.entries.filter(entry => entry.found && value(entry) !== null) ?? [];
    const own = entries.find(entry => entry.isOwn);
    return entries
      .sort((a, b) => order(value(a) ?? 0, value(b) ?? 0))
      .map(entry => {
        const amount = value(entry) ?? 0;
        const badge = entry.isOwn ? null : chip(entry, own);
        return {
          domain: entry.domain,
          isOwn: entry.isOwn,
          value: amount,
          width: Math.max(2, Math.min(100, width(amount))),
          label: format(amount),
          chip: badge?.text ?? null,
          chipTone: badge?.tone ?? null,
          rank: rank(entry)
        };
      });
  }

  private persist(): void {
    try {
      localStorage.setItem(this.storageKey(), JSON.stringify(this.competitors()));
    } catch {
      // The list still works for this session if storage is unavailable.
    }
  }

  private storageKey(): string {
    return `igknight-competitors:${this.accountKey}`;
  }

  /** Quotes the cell and neutralizes spreadsheet formulas. */
  private csvCell(value: string): string {
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return `"${safe.replace(/"/g, '""')}"`;
  }

  private describeError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) {
        return 'Competitor benchmarking is not included in your current plan.';
      }

      const body: unknown = error.error;
      if (body && typeof body === 'object') {
        const record = body as Record<string, unknown>;
        const detail = [record['detail'], record['message'], record['error'], record['title']]
          .find((item): item is string => typeof item === 'string' && item.length > 0);
        if (detail && error.status >= 400 && error.status < 500) {
          return detail;
        }
      }
    }

    return 'The comparison could not be completed. Try again in a moment.';
  }
}
