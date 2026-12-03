import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  KeywordMover,
  KeywordMovers,
  KeywordMoversService
} from '../../../keyword-movers.service';

type Tab = 'winners' | 'losers' | 'new' | 'lost';
type ChipTone = 'up' | 'down' | 'new' | 'lost';

interface TabDefinition {
  key: Tab;
  label: string;
  count: number;
}

interface SummaryTile {
  key: string;
  label: string;
  value: number;
  hint: string;
  tone: string;
}

interface MoverRow {
  query: string;
  detail: string;
  aria: string;
  beforePct: number | null;
  afterPct: number | null;
  lineLeft: number;
  lineWidth: number;
  direction: 'up' | 'down' | null;
  chipText: string;
  chipTone: ChipTone;
}

interface BandGroup {
  label: string;
  before: number;
  after: number;
  deltaText: string;
  deltaTone: 'up' | 'down' | 'flat';
  cx: number;
  xBefore: number;
  xAfter: number;
  barWidth: number;
  yBefore: number;
  heightBefore: number;
  yAfter: number;
  heightAfter: number;
}

interface BandChart {
  w: number;
  h: number;
  padL: number;
  padR: number;
  padT: number;
  padB: number;
  groups: BandGroup[];
  ticks: { y: number; label: string }[];
  summary: string;
}

const MAX_POSITION = 50;
const COLLAPSED_ROWS = 10;
const AXIS_POSITIONS = [1, 10, 20, 30, 40, 50];
const dateFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function positionPercent(position: number): number {
  return Math.min(100, Math.max(0, ((position - 1) / (MAX_POSITION - 1)) * 100));
}

function niceMax(max: number, ticks: number): { max: number; step: number } {
  if (max <= 0) {
    return { max: ticks, step: 1 };
  }

  const rough = max / ticks;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const fraction = rough / magnitude;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  const step = nice * magnitude;
  return { max: step * ticks, step };
}

function formatDate(value: string): string {
  return dateFormatter.format(new Date(`${value}T00:00:00`));
}

@Component({
  selector: 'app-keyword-movers',
  standalone: true,
  imports: [DecimalPipe, RouterLink],
  template: `
    <section class="page km">
      <article class="km-card">
        <header class="km-head">
          <div>
            <p class="eyebrow">KEYWORD POSITION CHANGES</p>
            <h2>Who moved, and by how much</h2>
            @if (periodCaption(); as caption) {
              <p class="km-sub">{{ caption }}</p>
            }
          </div>
          <div class="km-actions">
            <button type="button" class="button ghost" (click)="exportCsv()" [disabled]="!hasRows()">Export CSV</button>
            <button type="button" class="button ghost" (click)="load()" [disabled]="loading()">
              {{ loading() ? 'Loading…' : 'Refresh' }}
            </button>
          </div>
        </header>

        @if (loading() && !report()) {
          <div class="km-skeleton" aria-busy="true" aria-live="polite"><span></span><span></span><span></span></div>
        }

        @if (error()) {
          <p class="km-alert" role="alert">{{ error() }}</p>
        }

        @if (report(); as r) {
          @if (r.summary) {
            <div class="km-tiles">
              @for (tile of tiles(); track tile.key) {
                <div [class]="'km-tile tone-' + tile.tone">
                  <span class="km-tile-label">{{ tile.label }}</span>
                  <strong>{{ tile.value | number }}</strong>
                  <small>{{ tile.hint }}</small>
                </div>
              }
            </div>

            @if (momentum(); as m) {
              <div class="km-momentum">
                <div class="km-momentum-bar" role="img" [attr.aria-label]="m.label">
                  <span class="up" [style.width.%]="m.up"></span>
                  <span class="down" [style.width.%]="m.down"></span>
                </div>
                <p>{{ m.label }}</p>
              </div>
            }

            @if (bands(); as b) {
              <div class="km-bands">
                <div class="km-section-head">
                  <h3>Position distribution</h3>
                  <div class="km-key">
                    <span><i class="before"></i>Previous period</span>
                    <span><i class="after"></i>Latest period</span>
                  </div>
                </div>
                <svg class="km-band-chart" [attr.viewBox]="'0 0 ' + b.w + ' ' + b.h" role="img" [attr.aria-label]="b.summary">
                  <defs>
                    <linearGradient id="km-after-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="#ff9a4d"></stop>
                      <stop offset="100%" stop-color="#ff7927"></stop>
                    </linearGradient>
                  </defs>
                  @for (tick of b.ticks; track tick.label) {
                    <line class="km-grid" [attr.x1]="b.padL" [attr.x2]="b.w - b.padR" [attr.y1]="tick.y" [attr.y2]="tick.y"></line>
                    <text class="km-axis" [attr.x]="b.padL - 8" [attr.y]="tick.y + 3.5" text-anchor="end">{{ tick.label }}</text>
                  }
                  @for (g of b.groups; track g.label; let i = $index) {
                    <rect class="km-bar before" [attr.x]="g.xBefore" [attr.y]="g.yBefore" [attr.width]="g.barWidth" [attr.height]="g.heightBefore" rx="7"
                      [style.animation-delay.ms]="i * 90"></rect>
                    <rect class="km-bar after" [attr.x]="g.xAfter" [attr.y]="g.yAfter" [attr.width]="g.barWidth" [attr.height]="g.heightAfter" rx="7"
                      [style.animation-delay.ms]="i * 90 + 60"></rect>
                    <text class="km-value" [attr.x]="g.xBefore + g.barWidth / 2" [attr.y]="g.yBefore - 6" text-anchor="middle">{{ g.before }}</text>
                    <text class="km-value strong" [attr.x]="g.xAfter + g.barWidth / 2" [attr.y]="g.yAfter - 6" text-anchor="middle">{{ g.after }}</text>
                    <text class="km-cat" [attr.x]="g.cx" [attr.y]="b.h - 18" text-anchor="middle">{{ g.label }}</text>
                    <text [attr.class]="'km-delta ' + g.deltaTone" [attr.x]="g.cx" [attr.y]="b.h - 4" text-anchor="middle">{{ g.deltaText }}</text>
                  }
                </svg>
              </div>
            }

            <div class="km-section-head km-lists-head">
              <h3>Movers</h3>
              <div class="km-tabs" role="tablist" aria-label="Keyword movement type">
                @for (tab of tabs(); track tab.key) {
                  <button type="button" role="tab" [class.active]="activeTab() === tab.key"
                    [attr.aria-selected]="activeTab() === tab.key" (click)="selectTab(tab.key)">
                    {{ tab.label }} <span>{{ tab.count | number }}</span>
                  </button>
                }
              </div>
            </div>

            @if (rows().length) {
              <div class="km-axis-row" aria-hidden="true">
                <span class="km-axis-spacer"></span>
                <div class="km-axis-scale">
                  @for (tick of axisTicks; track tick.label) {
                    <span [style.left.%]="tick.left">{{ tick.label }}</span>
                  }
                </div>
                <span class="km-axis-spacer small"></span>
              </div>
              <ul class="km-rows">
                @for (row of visibleRows(); track row.query; let i = $index) {
                  <li class="km-row" [style.animation-delay.ms]="i * 35">
                    <div class="km-q">
                      <b [attr.title]="row.query">{{ row.query }}</b>
                      <span>{{ row.detail }}</span>
                    </div>
                    <div class="km-track" role="img" [attr.aria-label]="row.aria">
                      @if (row.lineWidth > 0) {
                        <span [class]="'km-link ' + (row.direction ?? '')" [style.left.%]="row.lineLeft" [style.width.%]="row.lineWidth"></span>
                      }
                      @if (row.beforePct !== null) {
                        <span class="km-dot before" [style.left.%]="row.beforePct"></span>
                      }
                      @if (row.afterPct !== null) {
                        <span [class]="'km-dot after ' + (row.direction ?? '')" [style.left.%]="row.afterPct"></span>
                      }
                    </div>
                    <span [class]="'km-chip ' + row.chipTone">{{ row.chipText }}</span>
                  </li>
                }
              </ul>
              @if (rows().length > collapsedRows) {
                <button type="button" class="button ghost km-more" (click)="showAll.set(!showAll())">
                  {{ showAll() ? 'Show fewer' : 'Show all ' + rows().length }}
                </button>
              }
            } @else {
              <p class="km-empty">No keywords in this group for the compared periods.</p>
            }

            <p class="km-note">{{ r.note }}</p>
          } @else {
            <p class="km-empty">
              {{ r.note }}
              <a routerLink="/setup">Import Search Console data</a>
            </p>
          }
        }
      </article>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .km-card { position: relative; background: #fff; border: 1px solid #e6e9f0; border-radius: 16px; padding: 22px 24px 24px; overflow: hidden; color: #172033; box-shadow: 0 1px 2px rgba(23, 32, 51, 0.04), 0 14px 34px rgba(23, 32, 51, 0.06); }
    .km-card::before { content: ''; position: absolute; inset: 0 0 auto 0; height: 3px; background: linear-gradient(90deg, #ff9a4d, #ff7927 45%, #4f6bed); }
    .km-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
    .km-head h2 { font-size: 20px; letter-spacing: -0.4px; }
    .km-sub { margin-top: 6px; font-size: 12px; color: #748095; }
    .km-actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .km-alert { color: #d64545; margin: 14px 0; font-size: 12px; }
    .km-empty { padding: 28px 8px; text-align: center; font-size: 12px; color: #8490a4; line-height: 1.6; }
    .km-empty a { color: #e9671d; font-weight: 800; margin-left: 6px; text-decoration: none; }

    .km-tiles { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; margin-top: 18px; }
    .km-tile { position: relative; display: grid; gap: 2px; padding: 14px 14px 12px; border-radius: 14px; background: linear-gradient(180deg, #fff, #fafbfe); border: 1px solid #e6e9f0; overflow: hidden; }
    .km-tile::after { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--tone, #97a3b7); }
    .km-tile.tone-up { --tone: #14a77d; }
    .km-tile.tone-down { --tone: #e0483a; }
    .km-tile.tone-new { --tone: #4f6bed; }
    .km-tile.tone-lost { --tone: #97a3b7; }
    .km-tile.tone-gold { --tone: #f5a524; }
    .km-tile-label { font-family: 'DM Mono', monospace; font-size: 9.5px; letter-spacing: 1px; color: #788397; text-transform: uppercase; }
    .km-tile strong { font-size: 26px; letter-spacing: -1px; line-height: 1.15; }
    .km-tile small { font-size: 10.5px; color: #8490a4; }

    .km-momentum { margin-top: 16px; }
    .km-momentum-bar { display: flex; height: 10px; border-radius: 999px; overflow: hidden; background: #eef0f6; }
    .km-momentum-bar span { display: block; height: 100%; transition: width 0.7s cubic-bezier(0.22, 0.8, 0.2, 1); }
    .km-momentum-bar .up { background: linear-gradient(90deg, #14a77d, #4fd1a8); }
    .km-momentum-bar .down { background: linear-gradient(90deg, #ff8a7a, #e0483a); }
    .km-momentum p { margin-top: 8px; font-size: 11.5px; color: #748095; }

    .km-section-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin: 26px 0 12px; }
    .km-section-head h3 { font-size: 15px; letter-spacing: -0.3px; }
    .km-key { display: flex; gap: 14px; font-size: 11px; color: #748095; }
    .km-key span { display: inline-flex; align-items: center; gap: 6px; }
    .km-key i { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
    .km-key i.before { background: #c3cbd8; }
    .km-key i.after { background: #ff7927; }
    .km-band-chart { width: 100%; max-width: 640px; height: auto; display: block; overflow: visible; }
    .km-grid { stroke: #edf0f5; stroke-width: 1; }
    .km-axis { font-family: 'DM Mono', monospace; font-size: 10px; fill: #98a2b5; }
    .km-bar { transform-box: fill-box; transform-origin: 50% 100%; animation: km-rise 0.8s cubic-bezier(0.22, 0.8, 0.2, 1) both; }
    .km-bar.before { fill: #c3cbd8; }
    .km-bar.after { fill: url(#km-after-fill); }
    .km-value { font-size: 11px; fill: #748095; font-weight: 600; }
    .km-value.strong { fill: #172033; font-weight: 800; }
    .km-cat { font-size: 11px; fill: #5b6880; font-weight: 700; }
    .km-delta { font-size: 10.5px; font-weight: 800; fill: #8490a4; }
    .km-delta.up { fill: #14946d; }
    .km-delta.down { fill: #c23d2e; }

    .km-lists-head { margin-top: 28px; }
    .km-tabs { display: inline-flex; gap: 2px; padding: 4px; background: #eef0f6; border-radius: 12px; flex-wrap: wrap; }
    .km-tabs button { border: 0; background: transparent; padding: 7px 12px; border-radius: 9px; font-size: 12px; font-weight: 700; color: #5b6880; cursor: pointer; display: inline-flex; gap: 6px; align-items: center; transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease; }
    .km-tabs button span { font-size: 10px; background: #dde1ec; border-radius: 999px; padding: 1px 7px; }
    .km-tabs button.active { background: #fff; color: #172033; box-shadow: 0 2px 8px rgba(23, 32, 51, 0.12); }
    .km-tabs button.active span { background: #ffe6d4; color: #c0510f; }

    .km-axis-row, .km-row { display: grid; grid-template-columns: minmax(150px, 0.9fr) minmax(220px, 2fr) 74px; gap: 16px; align-items: center; }
    .km-axis-row { margin-bottom: 4px; }
    .km-axis-scale { position: relative; height: 16px; }
    .km-axis-scale span { position: absolute; transform: translateX(-50%); font-family: 'DM Mono', monospace; font-size: 9.5px; color: #98a2b5; }
    .km-rows { list-style: none; padding: 0; margin: 0; }
    .km-row { padding: 11px 0; border-top: 1px solid #f0f2f7; animation: km-in 0.45s ease both; }
    .km-q b { display: block; font-size: 12.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .km-q span { display: block; margin-top: 2px; font-size: 10.5px; color: #8490a4; }
    .km-track { position: relative; height: 22px; background: repeating-linear-gradient(90deg, transparent 0, transparent calc(20% - 1px), #edf0f5 calc(20% - 1px), #edf0f5 20%); border-radius: 6px; }
    .km-track::before { content: ''; position: absolute; left: 0; right: 0; top: 50%; height: 2px; margin-top: -1px; background: #f0f2f7; }
    .km-dot { position: absolute; top: 50%; width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; box-sizing: border-box; }
    .km-dot.before { background: #fff; border: 2px solid #aab4c5; }
    .km-dot.after { background: #97a3b7; border: 2px solid #fff; box-shadow: 0 2px 6px rgba(23, 32, 51, 0.25); animation: km-pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 0.2s both; }
    .km-dot.after.up { background: #14a77d; }
    .km-dot.after.down { background: #e0483a; }
    .km-link { position: absolute; top: 50%; height: 4px; margin-top: -2px; border-radius: 4px; transform-origin: left center; animation: km-grow 0.7s cubic-bezier(0.22, 0.8, 0.2, 1) 0.1s both; }
    .km-link.up { background: linear-gradient(90deg, rgba(20, 167, 125, 0.25), #14a77d); }
    .km-link.down { background: linear-gradient(90deg, rgba(224, 72, 58, 0.25), #e0483a); }
    .km-chip { justify-self: end; font-size: 11px; font-weight: 800; padding: 3px 9px; border-radius: 999px; white-space: nowrap; }
    .km-chip.up { color: #14946d; background: #e9f8f2; }
    .km-chip.down { color: #c23d2e; background: #fdecea; }
    .km-chip.new { color: #3f58d4; background: #ecefff; }
    .km-chip.lost { color: #6b778b; background: #eef0f6; }
    .km-more { margin-top: 10px; }
    .km-note { margin-top: 22px; font-size: 11.5px; color: #8490a4; line-height: 1.6; }
    .km-skeleton { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 18px; }
    .km-skeleton span { height: 84px; border-radius: 14px; background: linear-gradient(100deg, #eef0f6 30%, #f8f9fc 50%, #eef0f6 70%); background-size: 200% 100%; animation: km-shimmer 1.4s linear infinite; }

    @keyframes km-rise { from { transform: scaleY(0); } to { transform: scaleY(1); } }
    @keyframes km-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @keyframes km-pop { from { transform: scale(0); } to { transform: scale(1); } }
    @keyframes km-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
    @keyframes km-shimmer { to { background-position: -200% 0; } }

    :host-context(.dark-surface) .km-card, :host-context(.dark-surface) .km-tile { background: #172033; border-color: #273248; color: #edf2fb; }
    :host-context(.dark-surface) .km-tabs, :host-context(.dark-surface) .km-momentum-bar { background: #273248; }
    :host-context(.dark-surface) .km-tabs button.active { background: #172033; color: #edf2fb; }
    :host-context(.dark-surface) .km-row { border-color: #273248; }
    :host-context(.dark-surface) .km-value.strong { fill: #edf2fb; }

    @media (max-width: 1000px) {
      .km-tiles { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    @media (max-width: 700px) {
      .km-card { padding: 18px 14px 20px; }
      .km-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .km-axis-row { display: none; }
      .km-row { grid-template-columns: 1fr auto; row-gap: 8px; }
      .km-track { grid-column: 1 / -1; grid-row: 2; }
    }
    @media (prefers-reduced-motion: reduce) {
      .km-bar, .km-row, .km-link, .km-dot.after, .km-skeleton span { animation: none; }
      .km-momentum-bar span { transition: none; }
    }
  `]
})
export class KeywordMoversComponent implements OnInit {
  private readonly service = inject(KeywordMoversService);
  private readonly destroyRef = inject(DestroyRef);

  readonly report = signal<KeywordMovers | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly activeTab = signal<Tab>('winners');
  readonly showAll = signal(false);

  readonly collapsedRows = COLLAPSED_ROWS;
  readonly axisTicks = AXIS_POSITIONS.map(position => ({
    label: position === MAX_POSITION ? `${position}+` : String(position),
    left: positionPercent(position)
  }));

  readonly periodCaption = computed(() => {
    const report = this.report();
    if (!report?.before || !report.after) {
      return null;
    }

    return `${formatDate(report.after.startDate)} – ${formatDate(report.after.endDate)} compared with ` +
      `${formatDate(report.before.startDate)} – ${formatDate(report.before.endDate)}`;
  });

  readonly tiles = computed<SummaryTile[]>(() => {
    const summary = this.report()?.summary;
    if (!summary) {
      return [];
    }

    return [
      { key: 'improved', label: 'Improved', value: summary.improved, hint: 'Moved up 1+ places', tone: 'up' },
      { key: 'declined', label: 'Declined', value: summary.declined, hint: 'Moved down 1+ places', tone: 'down' },
      { key: 'new', label: 'New', value: summary.newKeywords, hint: 'Newly visible', tone: 'new' },
      { key: 'lost', label: 'Lost', value: summary.lostKeywords, hint: 'No longer visible', tone: 'lost' },
      { key: 'entered', label: 'Entered top 10', value: summary.enteredTop10, hint: 'From beyond page one', tone: 'gold' },
      { key: 'left', label: 'Left top 10', value: summary.leftTop10, hint: 'Slipped off page one', tone: 'down' }
    ];
  });

  readonly momentum = computed(() => {
    const summary = this.report()?.summary;
    if (!summary) {
      return null;
    }

    const total = summary.improved + summary.declined;
    if (total === 0) {
      return null;
    }

    const up = (summary.improved / total) * 100;
    return {
      up,
      down: 100 - up,
      label: `${summary.improved.toLocaleString()} keywords improved and ${summary.declined.toLocaleString()} declined among ${summary.trackedKeywords.toLocaleString()} compared.`
    };
  });

  readonly bands = computed<BandChart | null>(() => {
    const report = this.report();
    const before = report?.beforeBands;
    const after = report?.afterBands;
    if (!before || !after) {
      return null;
    }

    const labels = ['Top 3', 'Positions 4–10', 'Positions 11–20', 'Beyond 20'];
    const beforeValues = [before.top3, before.positions4To10, before.positions11To20, before.beyond20];
    const afterValues = [after.top3, after.positions4To10, after.positions11To20, after.beyond20];
    const w = 600;
    const h = 250;
    const padL = 40;
    const padR = 12;
    const padT = 24;
    const padB = 46;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const scale = niceMax(Math.max(1, ...beforeValues, ...afterValues), 4);
    const groupWidth = plotW / labels.length;
    const barWidth = 38;
    const gap = 8;
    const heightOf = (value: number): number => (value / scale.max) * plotH;

    const groups: BandGroup[] = labels.map((label, index) => {
      const cx = padL + groupWidth * (index + 0.5);
      const heightBefore = heightOf(beforeValues[index]);
      const heightAfter = heightOf(afterValues[index]);
      const delta = afterValues[index] - beforeValues[index];
      return {
        label,
        before: beforeValues[index],
        after: afterValues[index],
        deltaText: delta === 0 ? 'no change' : `${delta > 0 ? '+' : ''}${delta}`,
        deltaTone: delta === 0 ? 'flat' : delta > 0 ? (index < 2 ? 'up' : 'down') : (index < 2 ? 'down' : 'up'),
        cx,
        xBefore: cx - gap / 2 - barWidth,
        xAfter: cx + gap / 2,
        barWidth,
        yBefore: padT + plotH - heightBefore,
        heightBefore,
        yAfter: padT + plotH - heightAfter,
        heightAfter
      };
    });
    const ticks = Array.from({ length: 5 }, (_, i) => ({
      y: padT + plotH - heightOf(scale.step * i),
      label: String(Math.round(scale.step * i * 100) / 100)
    }));

    return {
      w,
      h,
      padL,
      padR,
      padT,
      padB,
      groups,
      ticks,
      summary: 'Keywords by position band, previous period versus latest period. ' +
        groups.map(group => `${group.label}: ${group.before} then ${group.after}`).join('; ') + '.'
    };
  });

  readonly tabs = computed<TabDefinition[]>(() => {
    const report = this.report();
    return [
      { key: 'winners', label: 'Winners', count: report?.summary?.improved ?? 0 },
      { key: 'losers', label: 'Losers', count: report?.summary?.declined ?? 0 },
      { key: 'new', label: 'New', count: report?.summary?.newKeywords ?? 0 },
      { key: 'lost', label: 'Lost', count: report?.summary?.lostKeywords ?? 0 }
    ];
  });

  readonly rows = computed<MoverRow[]>(() => {
    const report = this.report();
    if (!report) {
      return [];
    }

    const tab = this.activeTab();
    const list = tab === 'winners' ? report.winners
      : tab === 'losers' ? report.losers
      : tab === 'new' ? report.newKeywords
      : report.lostKeywords;
    return list.map(mover => this.toRow(mover, tab));
  });

  readonly visibleRows = computed(() => {
    const rows = this.rows();
    return this.showAll() ? rows : rows.slice(0, COLLAPSED_ROWS);
  });

  readonly hasRows = computed(() => {
    const report = this.report();
    return !!report && (report.winners.length + report.losers.length +
      report.newKeywords.length + report.lostKeywords.length) > 0;
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.keywordMovers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: report => {
          this.report.set(report);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.error.set(this.describeError(error));
          this.loading.set(false);
        }
      });
  }

  selectTab(tab: Tab): void {
    this.activeTab.set(tab);
    this.showAll.set(false);
  }

  exportCsv(): void {
    const report = this.report();
    if (!report || !this.hasRows()) {
      return;
    }

    const lines: string[][] = [[
      'Group', 'Query', 'Position before', 'Position after', 'Positions gained',
      'Clicks before', 'Clicks after', 'Impressions before', 'Impressions after'
    ]];
    const add = (group: string, list: KeywordMover[]): void => {
      for (const item of list) {
        lines.push([
          group,
          item.query,
          item.positionBefore === null ? '' : item.positionBefore.toFixed(1),
          item.positionAfter === null ? '' : item.positionAfter.toFixed(1),
          item.positionChange === null ? '' : item.positionChange.toFixed(1),
          String(Math.round(item.clicksBefore)),
          String(Math.round(item.clicksAfter)),
          String(Math.round(item.impressionsBefore)),
          String(Math.round(item.impressionsAfter))
        ]);
      }
    };
    add('Winner', report.winners);
    add('Loser', report.losers);
    add('New', report.newKeywords);
    add('Lost', report.lostKeywords);

    const csv = lines.map(line => line.map(cell => this.csvCell(cell)).join(',')).join('\r\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'keyword-position-changes.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  /** Quotes the cell and neutralizes spreadsheet formulas in query text. */
  private csvCell(value: string): string {
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return `"${safe.replace(/"/g, '""')}"`;
  }

  private toRow(mover: KeywordMover, tab: Tab): MoverRow {
    const beforePct = mover.positionBefore === null ? null : positionPercent(mover.positionBefore);
    const afterPct = mover.positionAfter === null ? null : positionPercent(mover.positionAfter);
    const change = mover.positionChange;
    const direction: 'up' | 'down' | null = change === null ? null : change > 0 ? 'up' : 'down';
    const impressionsBefore = Math.round(mover.impressionsBefore).toLocaleString();
    const impressionsAfter = Math.round(mover.impressionsAfter).toLocaleString();
    const clicksBefore = Math.round(mover.clicksBefore).toLocaleString();
    const clicksAfter = Math.round(mover.clicksAfter).toLocaleString();

    let detail: string;
    let chipText: string;
    let chipTone: ChipTone;
    let aria: string;
    if (tab === 'new') {
      detail = `${impressionsAfter} impressions · ${clicksAfter} clicks`;
      chipText = 'New';
      chipTone = 'new';
      aria = `${mover.query}: newly visible at position ${(mover.positionAfter ?? 0).toFixed(1)}`;
    } else if (tab === 'lost') {
      detail = `Was ${impressionsBefore} impressions · ${clicksBefore} clicks`;
      chipText = 'Lost';
      chipTone = 'lost';
      aria = `${mover.query}: no longer visible, previously position ${(mover.positionBefore ?? 0).toFixed(1)}`;
    } else {
      detail = `${impressionsBefore} → ${impressionsAfter} impressions · ${clicksBefore} → ${clicksAfter} clicks`;
      chipText = `${direction === 'up' ? '▲' : '▼'} ${Math.abs(change ?? 0).toFixed(1)}`;
      chipTone = direction === 'up' ? 'up' : 'down';
      aria = `${mover.query}: position ${(mover.positionBefore ?? 0).toFixed(1)} to ${(mover.positionAfter ?? 0).toFixed(1)}`;
    }

    const bothDots = beforePct !== null && afterPct !== null;
    return {
      query: mover.query,
      detail,
      aria,
      beforePct,
      afterPct,
      lineLeft: bothDots ? Math.min(beforePct, afterPct) : 0,
      lineWidth: bothDots ? Math.abs(afterPct - beforePct) : 0,
      direction,
      chipText,
      chipTone
    };
  }

  private describeError(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 403) {
      return 'Keyword position changes are not included in your current plan.';
    }

    return 'Keyword position changes could not be loaded. Try again in a moment.';
  }
}
