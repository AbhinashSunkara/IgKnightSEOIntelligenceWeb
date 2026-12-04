
import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { SectionHelpComponent } from './section-help.component';
import {
  ApiService,
  BrandedQueryClassification,
  SearchPerformance,
  SearchPerformanceDay,
  SeoOpportunity
} from '../../../api.service';

type Metric = 'impressions' | 'clicks' | 'ctr';
type Zone = 'gap' | 'striking' | 'strong' | 'other';

interface Point {
  x: number;
  y: number;
}

interface DayPoint extends Point {
  day: SearchPerformanceDay;
  value: number;
}

interface AxisTick {
  y: number;
  label: string;
}

interface XLabel {
  x: number;
  text: string;
  anchor: 'start' | 'middle' | 'end';
}

interface HeroChart {
  w: number;
  h: number;
  padL: number;
  padR: number;
  padT: number;
  padB: number;
  linePath: string;
  areaPath: string;
  points: DayPoint[];
  yTicks: AxisTick[];
  xLabels: XLabel[];
  avgY: number;
  summary: string;
}

interface Tile {
  metric: Metric;
  label: string;
  description: string;
  accent: string;
  value: string;
  delta: number | null;
  deltaText: string;
  line: string;
  area: string;
}

interface QueryAggregate {
  query: string;
  clicks: number;
  impressions: number;
  position: number;
  ctr: number;
  zone: Zone;
  upside: number;
}

interface Bubble extends QueryAggregate {
  id: number;
  cx: number;
  cy: number;
  r: number;
}

interface OpportunityMap {
  w: number;
  h: number;
  padL: number;
  padR: number;
  padT: number;
  padB: number;
  bubbles: Bubble[];
  curve: string;
  bandX: number;
  bandWidth: number;
  xTicks: { x: number; label: string }[];
  yTicks: { y: number; label: string }[];
}

interface UpsideBar extends QueryAggregate {
  width: number;
}

interface DistributionBucket {
  label: string;
  tone: string;
  share: number;
  queries: number;
}

interface Donut {
  circumference: number;
  brandedLength: number;
  nonBrandedLength: number;
  share: number;
  brandedClicks: number;
  nonBrandedClicks: number;
  brandedQueries: number;
  nonBrandedQueries: number;
}

const METRIC_STYLE: Record<Metric, { label: string; accent: string; glow: string }> = {
  impressions: { label: 'Impressions', accent: '#526ee5', glow: 'rgba(82, 110, 229, 0.2)' },
  clicks: { label: 'Clicks', accent: '#129b91', glow: 'rgba(18, 155, 145, 0.2)' },
  ctr: { label: 'Click-through rate', accent: '#8060d6', glow: 'rgba(128, 96, 214, 0.2)' }
};

const CTR_BY_POSITION = [0.28, 0.15, 0.10, 0.07, 0.05, 0.04, 0.03, 0.025, 0.02, 0.018];
const MAP_MAX_CTR = 30;
const CIRCLE_RADIUS = 52;
const compactFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1
});
const dayFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

/** Typical organic CTR (0-1) by average position. Mirrors the API's opportunity model. */
function expectedCtr(position: number): number {
  if (position <= 1) {
    return CTR_BY_POSITION[0];
  }

  if (position <= 10) {
    const lower = Math.floor(position) - 1;
    const upper = Math.min(lower + 1, CTR_BY_POSITION.length - 1);
    return CTR_BY_POSITION[lower] +
      (CTR_BY_POSITION[upper] - CTR_BY_POSITION[lower]) * (position - Math.floor(position));
  }

  return position <= 20 ? 0.018 - (0.014 * (position - 10)) / 10 : 0.002;
}

/** Illustrative extra clicks per reporting period if the page closed its CTR gap or moved up. */
function estimateUpside(position: number, clicks: number, impressions: number): number {
  if (impressions < 100 || position <= 0) {
    return 0;
  }

  const observed = clicks / impressions;
  const expected = expectedCtr(position);
  const gap = position <= 10 && observed < expected * 0.6 ? impressions * (expected - observed) : 0;
  const rank = position > 3 && position <= 20
    ? impressions * Math.max(0, expectedCtr(Math.max(3, position - 3)) - expected)
    : 0;
  return Math.round(Math.max(gap, rank));
}

function zoneFor(position: number, ctr: number, impressions: number): Zone {
  if (impressions >= 100 && position <= 10 && ctr < expectedCtr(position) * 0.6) {
    return 'gap';
  }

  if (position > 3 && position <= 20) {
    return 'striking';
  }

  return position <= 3 ? 'strong' : 'other';
}

/** Smooth monotone curve through the points, so lines never overshoot the data. */
function monotonePath(points: Point[]): string {
  const count = points.length;
  if (count === 0) {
    return '';
  }

  const format = (value: number): string => value.toFixed(2);
  if (count === 1) {
    return `M${format(points[0].x)},${format(points[0].y)}`;
  }

  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < count - 1; i++) {
    dx.push(points[i + 1].x - points[i].x);
    slope.push(dx[i] === 0 ? 0 : (points[i + 1].y - points[i].y) / dx[i]);
  }

  const tangent: number[] = new Array<number>(count).fill(0);
  tangent[0] = slope[0];
  tangent[count - 1] = slope[count - 2];
  for (let i = 1; i < count - 1; i++) {
    tangent[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
  }

  for (let i = 0; i < count - 1; i++) {
    if (slope[i] === 0) {
      tangent[i] = 0;
      tangent[i + 1] = 0;
      continue;
    }

    const a = tangent[i] / slope[i];
    const b = tangent[i + 1] / slope[i];
    const squares = a * a + b * b;
    if (squares > 9) {
      const scale = 3 / Math.sqrt(squares);
      tangent[i] = scale * a * slope[i];
      tangent[i + 1] = scale * b * slope[i];
    }
  }

  let path = `M${format(points[0].x)},${format(points[0].y)}`;
  for (let i = 0; i < count - 1; i++) {
    const handle = dx[i] / 3;
    path += ` C${format(points[i].x + handle)},${format(points[i].y + tangent[i] * handle)}` +
      ` ${format(points[i + 1].x - handle)},${format(points[i + 1].y - tangent[i + 1] * handle)}` +
      ` ${format(points[i + 1].x)},${format(points[i + 1].y)}`;
  }

  return path;
}

function niceScale(max: number, ticks: number): { max: number; step: number } {
  if (max <= 0) {
    return { max: ticks, step: 1 };
  }

  const rough = max / ticks;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const fraction = rough / magnitude;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  const step = nice * magnitude;
  return { max: step * ticks, step };
}

function dayValue(day: SearchPerformanceDay, metric: Metric): number {
  if (metric === 'ctr') {
    return day.impressions > 0 ? (day.clicks / day.impressions) * 100 : 0;
  }

  return metric === 'clicks' ? day.clicks : day.impressions;
}

function metricTotal(days: SearchPerformanceDay[], metric: Metric): number {
  if (metric === 'ctr') {
    const impressions = days.reduce((sum, day) => sum + day.impressions, 0);
    const clicks = days.reduce((sum, day) => sum + day.clicks, 0);
    return impressions > 0 ? (clicks / impressions) * 100 : 0;
  }

  return days.reduce((sum, day) => sum + dayValue(day, metric), 0);
}

function parseDay(value: string): Date {
  return new Date(`${value}T00:00:00`);
}

@Component({
  selector: 'app-search-analytics',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink, SectionHelpComponent],
  template: `
    <section class="sa" aria-label="Search performance analytics">
      <header class="sa-head">
        <div>
          <p class="eyebrow">PERFORMANCE ANALYTICS</p>
          <h2>Search visibility, visualized</h2>
          <p class="sa-sub">Interactive Search Console charts. Hover, tap, or use arrow keys for details.</p>
        </div>
        <div class="sa-head-actions">
          @if (days().length > 1) {
            <div class="sa-ranges" role="group" aria-label="Date range">
              @for (option of rangeOptions(); track option.label) {
                <button type="button" [class.active]="range() === option.days" (click)="setRange(option.days)">{{ option.label }}</button>
              }
            </div>
          }
          <app-section-help
            label="Search visibility analytics"
            description="Explore observed Google Search Console performance. Choose a metric and date range to inspect trends, query opportunities, and ranking distribution.">
          </app-section-help>
        </div>
      </header>

      @if (loading()) {
        <div class="sa-skeleton" aria-busy="true" aria-live="polite">
          <span></span><span></span><span></span><span></span>
        </div>
      } @else if (failed()) {
        <article class="sa-card sa-message" role="alert">
          <p>The analytics views could not be loaded right now.</p>
          <button type="button" class="button ghost" (click)="load()">Try again</button>
        </article>
      } @else {
        <div class="sa-tiles">
          @for (tile of tiles(); track tile.metric) {
            <button type="button" class="sa-tile" [class.active]="metric() === tile.metric"
              [style.--tile-accent]="tile.accent" [attr.aria-pressed]="metric() === tile.metric"
              [attr.title]="tile.description"
              (click)="metric.set(tile.metric)">
              <span class="sa-tile-help" aria-hidden="true">?</span>
              <span class="sa-tile-label">{{ tile.label }}</span>
              <strong>{{ tile.value }}</strong>
              @if (tile.delta !== null) {
                <span class="sa-delta" [class.down]="tile.delta < 0">{{ tile.deltaText }}</span>
              } @else {
                <span class="sa-delta-note">Selected period</span>
              }
              <svg class="sa-spark" viewBox="0 0 120 36" preserveAspectRatio="none" aria-hidden="true">
                <path class="sa-spark-area" [attr.d]="tile.area"></path>
                <path class="sa-spark-line" [attr.d]="tile.line"></path>
              </svg>
            </button>
          }
          <div class="sa-tile sa-tile-static" style="--tile-accent: #8a63f0">
            <app-section-help
              label="Average position"
              description="Search Console's impression-weighted average position across the selected period. Lower is generally better, but this is not a fixed rank for every search.">
            </app-section-help>
            <span class="sa-tile-label">Avg. position</span>
            <strong>{{ perf()?.position ?? 0 | number: '1.1-1' }}</strong>
            <span class="sa-delta-note">Lower is better</span>
            <div class="sa-scale" aria-hidden="true">
              <span class="sa-scale-marker" [style.left.%]="positionMarker()"></span>
            </div>
          </div>
        </div>

        <article class="sa-card sa-hero" [style.--sa-accent]="accent()" [style.--sa-glow]="glow()">
          <div class="sa-card-head">
            <div>
              <h3>{{ metricLabel() }} over time</h3>
              <p>{{ heroCaption() }}</p>
            </div>
            <div class="sa-card-tools">
              <div class="sa-key">
                <span><i class="sa-key-line"></i>{{ metricLabel() }}</span>
                <span><i class="sa-key-dash"></i>Period average</span>
              </div>
              <app-section-help
                label="Performance trend"
                description="Shows daily totals for the selected metric. The dashed line marks the average across the selected range. Select another metric above to change this chart.">
              </app-section-help>
            </div>
          </div>

          @if (chart(); as c) {
            <div class="sa-chart-wrap">
              <div class="sa-chart-scroll" role="region" aria-label="Search performance chart. Scroll horizontally on smaller screens to read every date.">
                <svg class="sa-chart" [attr.viewBox]="'0 0 ' + c.w + ' ' + c.h" role="img"
                  [attr.aria-label]="c.summary" tabindex="0"
                  (keydown)="onChartKey($event)" (pointerleave)="hoverIndex.set(null)" (blur)="hoverIndex.set(null)">
                  <defs>
                    <linearGradient id="sa-area-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" class="sa-stop-top"></stop>
                      <stop offset="100%" class="sa-stop-bottom"></stop>
                    </linearGradient>
                  </defs>

                  @for (tick of c.yTicks; track tick.label) {
                    <line class="sa-grid" [attr.x1]="c.padL" [attr.x2]="c.w - c.padR" [attr.y1]="tick.y" [attr.y2]="tick.y"></line>
                    <text class="sa-axis" [attr.x]="c.padL - 10" [attr.y]="tick.y + 3.5" text-anchor="end">{{ tick.label }}</text>
                  }
                  @for (label of c.xLabels; track label.x) {
                    <text class="sa-axis" [attr.x]="label.x" [attr.y]="c.h - 8" [attr.text-anchor]="label.anchor">{{ label.text }}</text>
                  }

                  <line class="sa-avg" [attr.x1]="c.padL" [attr.x2]="c.w - c.padR" [attr.y1]="c.avgY" [attr.y2]="c.avgY"></line>

                  @for (key of [metric()]; track key) {
                    <g class="sa-series">
                      <path class="sa-area" [attr.d]="c.areaPath" fill="url(#sa-area-fill)"></path>
                      <path class="sa-line" [attr.d]="c.linePath" pathLength="1"></path>
                    </g>
                  }

                  @if (hoverPoint(); as p) {
                    <line class="sa-cross" [attr.x1]="p.x" [attr.x2]="p.x" [attr.y1]="c.padT" [attr.y2]="c.h - c.padB"></line>
                    <circle class="sa-dot-halo" [attr.cx]="p.x" [attr.cy]="p.y" r="10"></circle>
                    <circle class="sa-dot" [attr.cx]="p.x" [attr.cy]="p.y" r="4.5"></circle>
                  }

                  <rect class="sa-hit" [attr.x]="c.padL" [attr.y]="c.padT"
                    [attr.width]="c.w - c.padL - c.padR" [attr.height]="c.h - c.padT - c.padB"
                    (pointermove)="onChartMove($event, c)"></rect>
                </svg>
              </div>
              <p class="sa-scroll-hint" aria-hidden="true">Swipe or scroll to explore the full chart</p>

              @if (hoverPoint(); as p) {
                <div class="sa-tooltip" [style.left.%]="tooltipLeft(p.x, c.w)" role="status">
                  <strong>{{ dateOf(p.day.date) | date: 'EEE, MMM d' }}</strong>
                  <div><span>Impressions</span><b>{{ p.day.impressions | number }}</b></div>
                  <div><span>Clicks</span><b>{{ p.day.clicks | number }}</b></div>
                  <div><span>CTR</span><b>{{ ctrOf(p.day) | number: '1.2-2' }}%</b></div>
                </div>
              }
            </div>
          } @else {
            <p class="sa-empty">Sync a daily Search Console report with at least two days of data to see this chart.</p>
          }
        </article>

        <div class="sa-grid-two">
          <article class="sa-card sa-map">
            <div class="sa-card-head">
              <div>
                <h3>Opportunity map</h3>
                <p>Position improves to the left and CTR increases upward. Larger bubbles represent more impressions; the shaded band highlights positions 4–20.</p>
              </div>
              <app-section-help
                label="Opportunity map"
                description="Each bubble is an observed query. Left means a better average position, vertical placement represents CTR on a nonlinear scale, and larger bubbles have more impressions. Hover or focus a bubble for details.">
              </app-section-help>
            </div>
            @if (map(); as m) {
              <div class="sa-chart-wrap">
                <div class="sa-chart-scroll" role="region" aria-label="Query opportunity map. Scroll horizontally on smaller screens to inspect all positions.">
                  <svg class="sa-chart sa-map-chart" [attr.viewBox]="'0 0 ' + m.w + ' ' + m.h" role="img"
                    aria-label="Bubble chart of queries by average position and click-through rate, using a nonlinear CTR scale">
                    <defs>
                      <radialGradient id="sa-g-gap" cx="35%" cy="30%" r="75%"><stop offset="0%" stop-color="#ffb184"></stop><stop offset="100%" stop-color="#f0562b"></stop></radialGradient>
                      <radialGradient id="sa-g-striking" cx="35%" cy="30%" r="75%"><stop offset="0%" stop-color="#9aabff"></stop><stop offset="100%" stop-color="#4f6bed"></stop></radialGradient>
                      <radialGradient id="sa-g-strong" cx="35%" cy="30%" r="75%"><stop offset="0%" stop-color="#7fe6d9"></stop><stop offset="100%" stop-color="#12a79a"></stop></radialGradient>
                      <radialGradient id="sa-g-other" cx="35%" cy="30%" r="75%"><stop offset="0%" stop-color="#cfd6e2"></stop><stop offset="100%" stop-color="#97a3b7"></stop></radialGradient>
                    </defs>
                    <rect class="sa-band" [attr.x]="m.bandX" [attr.y]="m.padT" [attr.width]="m.bandWidth" [attr.height]="m.h - m.padT - m.padB" rx="10"></rect>
                    <text class="sa-band-label" [attr.x]="m.bandX + m.bandWidth / 2" [attr.y]="m.padT + 14" text-anchor="middle">STRIKING DISTANCE · POSITIONS 4–20</text>
                    @for (tick of m.yTicks; track tick.label) {
                      <line class="sa-grid" [attr.x1]="m.padL" [attr.x2]="m.w - m.padR" [attr.y1]="tick.y" [attr.y2]="tick.y"></line>
                      <text class="sa-axis" [attr.x]="m.padL - 10" [attr.y]="tick.y + 3.5" text-anchor="end">{{ tick.label }}</text>
                    }
                    @for (tick of m.xTicks; track tick.label) {
                      <text class="sa-axis" [attr.x]="tick.x" [attr.y]="m.h - 14" text-anchor="middle">{{ tick.label }}</text>
                    }
                    <text class="sa-axis-title" [attr.x]="(m.padL + m.w - m.padR) / 2" [attr.y]="m.h - 1" text-anchor="middle">Average position</text>
                    <path class="sa-curve" [attr.d]="m.curve"></path>
                    @for (b of m.bubbles; track b.id) {
                      <circle class="sa-bubble" [class]="'zone-' + b.zone" [attr.cx]="b.cx" [attr.cy]="b.cy" [attr.r]="b.r"
                        [style.animation-delay.ms]="b.id * 14" tabindex="0" role="img"
                        [attr.aria-label]="b.query + ', position ' + (b.position | number: '1.1-1') + ', ' + (b.impressions | number) + ' impressions'"
                        (pointerenter)="hoverBubble.set(b.id)" (pointerleave)="hoverBubble.set(null)"
                        (focus)="hoverBubble.set(b.id)" (blur)="hoverBubble.set(null)"></circle>
                    }
                  </svg>
                </div>
                <p class="sa-scroll-hint" aria-hidden="true">Swipe or scroll to explore all ranking positions</p>
                @if (bubbleTip(); as b) {
                  <div class="sa-tooltip sa-bubble-tip" [style.left.%]="tooltipLeft(b.cx, m.w)" [style.top.%]="b.cy / m.h * 100" role="status">
                    <strong>{{ b.query }}</strong>
                    <div><span>Position</span><b>{{ b.position | number: '1.1-1' }}</b></div>
                    <div><span>CTR</span><b>{{ b.ctr * 100 | number: '1.1-1' }}%</b></div>
                    <div><span>Impressions</span><b>{{ b.impressions | number }}</b></div>
                    @if (b.upside > 0) {
                      <div><span>Est. upside</span><b>+{{ b.upside | number }} clicks</b></div>
                    }
                  </div>
                }
              </div>
              <ul class="sa-zones">
                <li><i class="zone-gap"></i>CTR gap: ranks well, under-clicked</li>
                <li><i class="zone-striking"></i>Striking distance</li>
                <li><i class="zone-strong"></i>Top 3</li>
                <li><i class="zone-other"></i>Other</li>
                <li><i class="sa-key-dash"></i>Typical CTR</li>
              </ul>
            } @else {
              <p class="sa-empty">Import a Search Console query report to see where your queries sit.</p>
            }
          </article>

          <div class="sa-stack">
            <article class="sa-card">
              <div class="sa-card-head">
                <div>
                  <h3>Branded vs non-branded</h3>
                  <p>Clicks from brand searches versus broader discovery.</p>
                </div>
                <app-section-help
                  label="Branded versus non-branded"
                  description="Compares clicks from queries matching your configured brand name, spaced or joined spellings, and eligible one-character typos with clicks from all other queries. Review ambiguous matches manually.">
                </app-section-help>
              </div>
              @if (donut(); as d) {
                <div class="sa-donut-row">
                  <svg class="sa-donut" viewBox="0 0 140 140" role="img"
                    [attr.aria-label]="d.share + '% of clicks are branded'">
                    <circle class="sa-donut-track" cx="70" cy="70" r="52"></circle>
                    <circle class="sa-donut-arc non" cx="70" cy="70" r="52" transform="rotate(-90 70 70)"
                      [attr.stroke-dasharray]="d.nonBrandedLength + ' ' + d.circumference"
                      [attr.stroke-dashoffset]="-d.brandedLength"></circle>
                    <circle class="sa-donut-arc brand" cx="70" cy="70" r="52" transform="rotate(-90 70 70)"
                      [attr.stroke-dasharray]="d.brandedLength + ' ' + d.circumference"></circle>
                    <text class="sa-donut-value" x="70" y="72" text-anchor="middle">{{ d.share }}%</text>
                    <text class="sa-donut-label" x="70" y="88" text-anchor="middle">branded</text>
                  </svg>
                  <ul class="sa-donut-legend">
                    <li>
                      <i class="brand"></i>
                      <div><b>Branded</b><span>{{ d.brandedClicks | number }} clicks · {{ d.brandedQueries | number }} queries</span></div>
                    </li>
                    <li>
                      <i class="non"></i>
                      <div><b>Non-branded</b><span>{{ d.nonBrandedClicks | number }} clicks · {{ d.nonBrandedQueries | number }} queries</span></div>
                    </li>
                  </ul>
                </div>
              } @else {
                <p class="sa-empty">Add a brand name and import query data to see the split.</p>
              }
            </article>

            <article class="sa-card">
              <div class="sa-card-head">
                <div>
                  <h3>Ranking distribution</h3>
                  <p>Share of impressions by average position.</p>
                </div>
                <app-section-help
                  label="Ranking distribution"
                  description="Groups query impressions by average position: Top 3, positions 4–10, positions 11–20, and beyond 20. These are averages, not exact rankings for every search.">
                </app-section-help>
              </div>
              @if (distribution(); as buckets) {
                <div class="sa-stacked" role="img" [attr.aria-label]="distributionSummary()">
                  @for (bucket of buckets; track bucket.label) {
                    <span [class]="'sa-seg ' + bucket.tone" [style.width.%]="bucket.share"></span>
                  }
                </div>
                <ul class="sa-dist-legend">
                  @for (bucket of buckets; track bucket.label) {
                    <li><i [class]="bucket.tone"></i><span>{{ bucket.label }}</span><b>{{ bucket.share | number: '1.0-0' }}%</b></li>
                  }
                </ul>
                @if (pageOneGap() !== null) {
                  <p class="sa-callout">{{ pageOneGap() | number: '1.0-0' }}% of impressions come from queries ranking beyond page one.</p>
                }
              } @else {
                <p class="sa-empty">Query data is needed to chart rankings.</p>
              }
            </article>
          </div>
        </div>

        <article class="sa-card">
          <div class="sa-card-head">
            <div>
              <h3>Biggest click opportunities</h3>
              <p>Estimated extra clicks per reporting period from closing CTR gaps or moving up about three places. Illustrative, not a forecast.</p>
            </div>
            <div class="sa-card-tools">
              <a class="sa-link" routerLink="/opportunities">All opportunities →</a>
              <app-section-help
                label="Click opportunities"
                description="Directional estimates based on observed impressions and query CTR or position gaps. Use them to prioritize investigation; they are not a forecast or guaranteed result.">
              </app-section-help>
            </div>
          </div>
          @if (upsideBars().length) {
            <ul class="sa-bars">
              @for (bar of upsideBars(); track bar.query; let i = $index) {
                <li>
                  <div class="sa-bar-label">
                    <b>{{ bar.query }}</b>
                    <span>Position {{ bar.position | number: '1.1-1' }} · CTR {{ bar.ctr * 100 | number: '1.1-1' }}% · {{ bar.impressions | number }} impressions</span>
                  </div>
                  <div class="sa-bar-track">
                    <span [class]="'sa-bar-fill zone-' + bar.zone" [style.width.%]="bar.width" [style.animation-delay.ms]="i * 70"></span>
                  </div>
                  <strong>+{{ bar.upside | number }}</strong>
                </li>
              }
            </ul>
          } @else {
            <p class="sa-empty">No queries have enough impressions yet to estimate an opportunity.</p>
          }
        </article>
      }
    </section>
  `,
  styles: [`
    :host { display: block; }
    .sa { display: grid; gap: 18px; margin: 22px 0 8px; color: #172033; }
    .sa-head { display: flex; height: auto; justify-content: space-between; align-items: center; gap: 22px; flex-wrap: wrap; padding: 21px 24px; border: 1px solid #e4eaf2; border-radius: 20px; background: radial-gradient(ellipse at 92% 0%, rgba(255, 143, 78, 0.08), transparent 34%), linear-gradient(115deg, #fff 0%, #fbfcff 100%); box-shadow: 0 6px 20px rgba(23, 32, 51, 0.035); }
    .sa-head > div:first-child { min-width: 0; flex: 1 1 400px; }
    .sa-head-actions { display: flex; flex: 0 0 auto; align-items: center; gap: 12px; margin-left: auto; }
    .sa-head h2 { max-width: 36ch; font-size: 26px; line-height: 1.16; letter-spacing: -0.75px; overflow-wrap: break-word; }
    .sa-sub { margin-top: 8px; font-size: 12.5px; color: #66758b; max-width: 620px; line-height: 1.55; }
    .sa-ranges { display: inline-flex; padding: 4px; gap: 3px; border: 1px solid #e6ebf2; background: #f5f7fa; border-radius: 12px; box-shadow: inset 0 1px 2px rgba(23, 32, 51, 0.04); }
    .sa-ranges button { min-width: 44px; border: 0; background: transparent; padding: 7px 13px; border-radius: 8px; font-size: 11px; font-weight: 700; color: #64748b; cursor: pointer; transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease; }
    .sa-ranges button:hover { color: #172033; }
    .sa-ranges button.active { background: #fff; color: #a94e20; box-shadow: 0 2px 7px rgba(23, 32, 51, 0.11), 0 0 0 1px #e7ebf1; }
    .sa-ranges button:focus-visible { outline: 2px solid #e87939; outline-offset: 2px; }

    .sa-card { position: relative; background: linear-gradient(155deg, #fff 0%, #fff 62%, #fbfcff 100%); border: 1px solid #e3e9f1; border-radius: 20px; padding: 24px 26px 26px; overflow: hidden; box-shadow: 0 2px 5px rgba(23, 32, 51, 0.035), 0 16px 38px rgba(23, 32, 51, 0.065); }
    .sa-card::before { content: ''; position: absolute; inset: 0 0 auto 0; height: 2px; background: linear-gradient(90deg, #ff9a4d, #ff7927 42%, #7a8df0); opacity: 0.82; }
    .sa-hero::before { background: linear-gradient(90deg, #6e84e8, #526ee5 48%, #42aaa3); }
    .sa-card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; margin-bottom: 18px; }
    .sa-card-head h3 { font-size: 16px; letter-spacing: -0.35px; }
    .sa-card-head p { margin-top: 6px; font-size: 12px; color: #68778d; line-height: 1.55; max-width: 620px; }
    .sa-card-tools { display: flex; align-items: flex-start; gap: 12px; margin-left: auto; }
    .sa-link { font-size: 11px; font-weight: 800; color: #e9671d; text-decoration: none; white-space: nowrap; }
    .sa-empty { padding: 28px 8px; text-align: center; font-size: 12px; color: #8490a4; }
    .sa-message { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
    .sa-message p { font-size: 12px; color: #748095; }

    .sa-tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
    .sa-tile { position: relative; display: grid; min-width: 0; min-height: 166px; gap: 6px; text-align: left; padding: 18px 42px 50px 20px; background: linear-gradient(145deg, #fff 0%, #fbfcff 100%); border: 1px solid #e3e9f1; border-radius: 18px; overflow: hidden; cursor: pointer; font: inherit; color: inherit; box-shadow: 0 5px 16px rgba(23, 32, 51, 0.045); transition: transform 0.25s cubic-bezier(0.22, 0.8, 0.2, 1), box-shadow 0.25s ease, border-color 0.25s ease; }
    .sa-tile::before { content: ''; position: absolute; inset: 14px auto 14px 0; width: 3px; border-radius: 0 4px 4px 0; background: var(--tile-accent); opacity: 0.42; }
    .sa-tile:hover { transform: translateY(-2px); box-shadow: 0 12px 24px rgba(23, 32, 51, 0.09); }
    .sa-tile.active { border-color: color-mix(in srgb, var(--tile-accent) 62%, #e3e9f1); background: linear-gradient(145deg, #fff 0%, color-mix(in srgb, var(--tile-accent) 5%, #fff) 100%); box-shadow: 0 0 0 2px color-mix(in srgb, var(--tile-accent) 13%, transparent), 0 12px 24px rgba(23, 32, 51, 0.08); }
    .sa-tile.active::before { opacity: 1; }
    .sa-tile:focus-visible { outline: 2px solid var(--tile-accent); outline-offset: 3px; }
    .sa-tile-static { cursor: default; }
    .sa-tile-static:hover { transform: none; box-shadow: 0 1px 2px rgba(23, 32, 51, 0.04); }
    .sa-tile-static app-section-help { position: absolute; top: 11px; right: 11px; }
    .sa-tile-help { position: absolute; top: 12px; right: 12px; display: grid; width: 20px; height: 20px; place-items: center; border: 1px solid #e1e7ef; border-radius: 50%; background: #f8fafc; color: #78879b; font-size: 12px; font-weight: 700; line-height: 1; }
    .sa-tile-label { display: flex; min-height: 22px; align-items: center; font-family: 'DM Mono', monospace; font-size: 9px; letter-spacing: 0.65px; line-height: 1.35; color: #68778d; text-transform: uppercase; }
    .sa-tile strong { font-size: 30px; letter-spacing: -1.1px; line-height: 1.08; }
    .sa-delta { justify-self: start; white-space: nowrap; font-size: 10px; font-weight: 800; line-height: 1.25; color: #14946d; background: #e9f8f2; padding: 5px 9px; border-radius: 999px; }
    .sa-delta.down { color: #c23d2e; background: #fdecea; }
    .sa-delta-note { font-size: 11px; color: #8490a4; }
    .sa-spark { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; height: 38px; }
    .sa-spark-line { fill: none; stroke: var(--tile-accent); stroke-width: 2; vector-effect: non-scaling-stroke; stroke-linecap: round; }
    .sa-spark-area { fill: var(--tile-accent); opacity: 0.12; }
    .sa-scale { position: absolute; left: 18px; right: 18px; bottom: 16px; height: 6px; border-radius: 999px; background: linear-gradient(90deg, #12b3a6, #f5a524 55%, #f0562b); }
    .sa-scale-marker { position: absolute; top: 50%; width: 14px; height: 14px; border-radius: 50%; background: #fff; border: 3px solid #172033; transform: translate(-50%, -50%); box-shadow: 0 2px 6px rgba(23, 32, 51, 0.3); transition: left 0.6s cubic-bezier(0.22, 0.8, 0.2, 1); }

    .sa-key { display: flex; gap: 16px; flex-wrap: wrap; font-size: 11px; color: #748095; }
    .sa-key span { display: inline-flex; align-items: center; gap: 7px; }
    .sa-key-line { display: inline-block; width: 18px; height: 3px; border-radius: 3px; background: var(--sa-accent, #ff7927); }
    .sa-key-dash { display: inline-block; width: 18px; height: 0; border-top: 2px dashed #9aa6b8; }

    .sa-chart-wrap { position: relative; min-width: 0; }
    .sa-chart-scroll { min-width: 0; border: 1px solid #e8edf4; border-radius: 16px; background: linear-gradient(180deg, #f8faff 0%, #fff 78%); }
    .sa-chart { width: 100%; height: auto; display: block; outline: none; overflow: visible; }
    .sa-hero .sa-chart-wrap { width: 100%; max-width: 860px; margin-inline: auto; }
    .sa-chart:focus-visible { outline: 2px solid var(--sa-accent, #ff7927); outline-offset: -2px; border-radius: 8px; }
    .sa-grid { stroke: #e5eaf2; stroke-width: 1; }
    .sa-axis { font-family: 'DM Mono', monospace; font-size: 10px; fill: #748197; }
    .sa-axis-title { font-size: 10px; fill: #748197; letter-spacing: 0.4px; }
    .sa-avg { stroke: #77869b; stroke-width: 1.5; stroke-dasharray: 5 5; opacity: 0.86; }
    .sa-stop-top { stop-color: var(--sa-accent, #526ee5); stop-opacity: 0.23; }
    .sa-stop-bottom { stop-color: var(--sa-accent, #ff7927); stop-opacity: 0; }
    .sa-line { fill: none; stroke: var(--sa-accent, #526ee5); stroke-width: 3.25; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; filter: drop-shadow(0 3px 6px var(--sa-glow, rgba(82, 110, 229, 0.2))); animation: sa-draw 1.2s cubic-bezier(0.22, 0.8, 0.2, 1) both; }
    .sa-area { animation: sa-fade 1s ease 0.3s both; }
    .sa-cross { stroke: var(--sa-accent, #ff7927); stroke-width: 1.5; stroke-dasharray: 4 4; opacity: 0.55; }
    .sa-dot { fill: #fff; stroke: var(--sa-accent, #ff7927); stroke-width: 3; }
    .sa-dot-halo { fill: var(--sa-accent, #ff7927); opacity: 0.18; }
    .sa-hit { fill: transparent; cursor: crosshair; }
    .sa-tooltip { position: absolute; top: 4px; transform: translateX(-50%); box-sizing: border-box; min-width: 150px; max-width: calc(100% - 24px); padding: 10px 12px; border-radius: 12px; background: rgba(17, 24, 39, 0.94); color: #f3f6fb; box-shadow: 0 16px 36px rgba(17, 24, 39, 0.3); pointer-events: none; z-index: 2; animation: sa-tip 0.16s ease both; backdrop-filter: blur(6px); }
    .sa-tooltip strong { display: block; margin-bottom: 6px; font-size: 12px; }
    .sa-tooltip div { display: flex; justify-content: space-between; gap: 18px; font-size: 11px; line-height: 1.8; }
    .sa-tooltip span { color: #a7b2c6; }
    .sa-scroll-hint { display: none; }
    .sa-bubble-tip { transform: translate(-50%, calc(-100% - 16px)); top: auto; max-width: min(240px, calc(100% - 24px)); }
    .sa-bubble-tip strong { overflow-wrap: anywhere; }

    .sa-grid-two { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; align-items: start; }
    .sa-map .sa-chart-wrap { width: 100%; max-width: 860px; margin-inline: auto; }
    .sa-stack { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; align-items: start; }
    .sa-band { fill: rgba(79, 107, 237, 0.085); stroke: rgba(79, 107, 237, 0.24); stroke-dasharray: 4 5; }
    .sa-band-label { font-family: 'DM Mono', monospace; font-size: 9px; font-weight: 700; letter-spacing: 0.8px; fill: #5368c6; }
    .sa-curve { fill: none; stroke: #75839a; stroke-width: 2.25; stroke-dasharray: 7 6; opacity: 0.88; }
    .sa-bubble { stroke: #fff; stroke-width: 2; opacity: 0.9; cursor: pointer; outline: none; transform-box: fill-box; transform-origin: center; animation: sa-pop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) both; transition: opacity 0.2s ease, filter 0.2s ease; }
    .sa-bubble:hover, .sa-bubble:focus-visible { opacity: 1; filter: drop-shadow(0 6px 12px rgba(23, 32, 51, 0.3)); stroke: #172033; }
    circle.zone-gap { fill: url(#sa-g-gap); }
    circle.zone-striking { fill: url(#sa-g-striking); }
    circle.zone-strong { fill: url(#sa-g-strong); }
    circle.zone-other { fill: url(#sa-g-other); }
    .sa-zones { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; padding: 0; margin: 14px 0 0; font-size: 10.5px; color: #5f6e84; }
    .sa-zones li { display: inline-flex; align-items: center; gap: 7px; padding: 7px 10px; border: 1px solid #e8edf3; border-radius: 999px; background: #fbfcfe; }
    .sa-zones i:not(.sa-key-dash) { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
    i.zone-gap { background: #f0562b; }
    i.zone-striking { background: #4f6bed; }
    i.zone-strong { background: #12a79a; }
    i.zone-other { background: #97a3b7; }

    .sa-donut-row { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
    .sa-donut { width: 150px; height: 150px; flex: none; }
    .sa-donut circle { fill: none; stroke-width: 16; }
    .sa-donut-track { stroke: #eef0f6; }
    .sa-donut-arc.brand { stroke: #ff7927; animation: sa-donut 1s cubic-bezier(0.22, 0.8, 0.2, 1) both; }
    .sa-donut-arc.non { stroke: #4f6bed; animation: sa-donut 1s cubic-bezier(0.22, 0.8, 0.2, 1) 0.15s both; }
    .sa-donut-value { font-size: 26px; font-weight: 800; fill: #172033; letter-spacing: -1px; }
    .sa-donut-label { font-size: 10px; fill: #8490a4; }
    .sa-donut-legend { list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; }
    .sa-donut-legend li { display: flex; gap: 10px; align-items: flex-start; }
    .sa-donut-legend i { width: 12px; height: 12px; margin-top: 3px; border-radius: 4px; display: inline-block; }
    .sa-donut-legend i.brand { background: #ff7927; }
    .sa-donut-legend i.non { background: #4f6bed; }
    .sa-donut-legend b { display: block; font-size: 12px; }
    .sa-donut-legend span { font-size: 11px; color: #748095; }

    .sa-stacked { display: flex; height: 18px; border-radius: 999px; overflow: hidden; background: #eef0f6; }
    .sa-seg { display: block; height: 100%; transform-origin: left; animation: sa-grow 0.9s cubic-bezier(0.22, 0.8, 0.2, 1) both; }
    .b1 { background: linear-gradient(90deg, #12b3a6, #3fd2c4); }
    .b2 { background: linear-gradient(90deg, #4f6bed, #7d93ff); }
    .b3 { background: linear-gradient(90deg, #f5a524, #ffc65a); }
    .b4 { background: linear-gradient(90deg, #97a3b7, #bcc5d4); }
    .sa-dist-legend { list-style: none; padding: 0; margin: 12px 0 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 16px; font-size: 11.5px; color: #5b6880; }
    .sa-dist-legend li { display: flex; align-items: center; gap: 8px; }
    .sa-dist-legend i { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
    .sa-dist-legend b { margin-left: auto; color: #172033; }
    .sa-callout { margin-top: 14px; padding: 10px 12px; border-radius: 10px; background: #fff5ea; color: #8a5a2b; font-size: 11.5px; line-height: 1.5; }

    .sa-bars { list-style: none; padding: 0; margin: 0; display: grid; gap: 14px; }
    .sa-bars li { display: grid; grid-template-columns: minmax(150px, 0.9fr) minmax(0, 2fr) 70px; align-items: center; gap: 16px; }
    .sa-bar-label b { display: block; font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sa-bar-label span { display: block; margin-top: 2px; font-size: 10.5px; color: #8490a4; }
    .sa-bar-track { height: 12px; border-radius: 999px; background: #eef0f6; overflow: hidden; }
    .sa-bar-fill { display: block; height: 100%; border-radius: 999px; transform-origin: left; animation: sa-grow 0.9s cubic-bezier(0.22, 0.8, 0.2, 1) both; }
    .sa-bar-fill.zone-gap { background: linear-gradient(90deg, #f0562b, #ff9a6a); }
    .sa-bar-fill.zone-striking { background: linear-gradient(90deg, #4f6bed, #8aa0ff); }
    .sa-bar-fill.zone-strong { background: linear-gradient(90deg, #12a79a, #5fe0d2); }
    .sa-bar-fill.zone-other { background: linear-gradient(90deg, #97a3b7, #c3cbd8); }
    .sa-bars strong { text-align: right; font-size: 13px; color: #14946d; }

    .sa-skeleton { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
    .sa-skeleton span { height: 110px; border-radius: 16px; background: linear-gradient(100deg, #eef0f6 30%, #f8f9fc 50%, #eef0f6 70%); background-size: 200% 100%; animation: sa-shimmer 1.4s linear infinite; }

    @keyframes sa-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes sa-fade { from { opacity: 0; } to { opacity: 1; } }
    @keyframes sa-pop { from { transform: scale(0); opacity: 0; } to { transform: scale(1); } }
    @keyframes sa-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @keyframes sa-donut { from { stroke-dasharray: 0 327; } }
    @keyframes sa-tip { from { opacity: 0; } to { opacity: 1; } }
    @keyframes sa-shimmer { to { background-position: -200% 0; } }

    :host-context(.dark-surface) .sa { color: #edf2fb; }
    :host-context(.dark-surface) .sa-head { border-color: #273248; background: radial-gradient(ellipse at 92% 0%, rgba(255, 143, 78, 0.08), transparent 34%), linear-gradient(115deg, #172033 0%, #1b2940 100%); }
    :host-context(.dark-surface) .sa-card, :host-context(.dark-surface) .sa-tile { background: #172033; border-color: #273248; }
    :host-context(.dark-surface) .sa-donut-value { fill: #edf2fb; }
    :host-context(.dark-surface) .sa-grid { stroke: #344158; }
    :host-context(.dark-surface) .sa-chart-scroll { border-color: #2b3a52; background: linear-gradient(180deg, #1a2639 0%, #172033 78%); }
    :host-context(.dark-surface) .sa-zones li { border-color: #2b3a52; background: #1b2940; }
    :host-context(.dark-surface) .sa-ranges, :host-context(.dark-surface) .sa-bar-track, :host-context(.dark-surface) .sa-stacked { background: #273248; }
    :host-context(.dark-surface) .sa-ranges button.active { background: #172033; color: #edf2fb; }

    @media (max-width: 1000px) {
      .sa-tiles, .sa-skeleton { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .sa-grid-two { grid-template-columns: 1fr; }
    }
    @media (max-width: 760px) {
      .sa-head { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; padding: 18px; }
      .sa-head > div:first-child { flex-basis: auto; }
      .sa-head-actions { width: 100%; justify-content: space-between; margin-left: 0; }
      .sa-head h2 { font-size: 23px; }
      .sa-sub { max-width: none; }
    }
    @media (max-width: 600px) {
      .sa-card { padding: 18px 14px 20px; border-radius: 17px; }
      .sa-head-actions { gap: 7px; }
      .sa-card-tools { gap: 8px; }
      .sa-tile { padding: 14px 34px 42px 15px; }
      .sa-tile-label { font-size: 8.5px; letter-spacing: 0.7px; overflow-wrap: anywhere; }
      .sa-tile-help { top: 9px; right: 9px; width: 18px; height: 18px; }
      .sa-tile strong { font-size: 24px; }
      .sa-chart-scroll { overflow-x: auto; overscroll-behavior-x: contain; padding-bottom: 6px; scrollbar-color: #aab5c5 #eef0f6; scrollbar-width: thin; -webkit-overflow-scrolling: touch; }
      .sa-chart-scroll::-webkit-scrollbar { height: 7px; }
      .sa-chart-scroll::-webkit-scrollbar-thumb { border-radius: 7px; background: #aab5c5; }
      .sa-chart-scroll::-webkit-scrollbar-track { border-radius: 7px; background: #eef0f6; }
      .sa-chart { min-width: 640px; }
      .sa-map-chart { min-width: 680px; }
      .sa-scroll-hint { display: block; margin: 3px 2px 0; color: #788397; font-size: 10px; line-height: 1.4; }
      .sa-tooltip { left: 50% !important; }
      .sa-bubble-tip { top: 4px !important; transform: translateX(-50%); }
      .sa-stack { grid-template-columns: 1fr; }
      .sa-bars li { grid-template-columns: minmax(0, 1fr) 60px; }
      .sa-bar-label { min-width: 0; }
      .sa-bars .sa-bar-track { grid-column: 1 / -1; grid-row: 2; }
    }
    @media (prefers-reduced-motion: reduce) {
      .sa-line, .sa-area, .sa-bubble, .sa-bar-fill, .sa-seg, .sa-donut-arc, .sa-tooltip, .sa-skeleton span { animation: none; }
      .sa-tile, .sa-scale-marker { transition: none; }
    }
  `]
})
export class SearchAnalyticsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly perf = signal<SearchPerformance | null>(null);
  readonly opportunities = signal<SeoOpportunity[]>([]);
  readonly brand = signal<BrandedQueryClassification | null>(null);
  readonly loading = signal(true);
  readonly failed = signal(false);

  readonly metric = signal<Metric>('impressions');
  readonly range = signal(0);
  readonly hoverIndex = signal<number | null>(null);
  readonly hoverBubble = signal<number | null>(null);

  readonly days = computed<SearchPerformanceDay[]>(() =>
    [...(this.perf()?.dailyPerformance ?? [])].sort((a, b) => a.date.localeCompare(b.date))
  );

  readonly rangeOptions = computed(() => {
    const total = this.days().length;
    const options = [
      { label: '7D', days: 7 },
      { label: '14D', days: 14 },
      { label: '30D', days: 30 }
    ].filter(option => total > option.days);
    return [...options, { label: 'All', days: 0 }];
  });

  readonly windowDays = computed(() => {
    const days = this.days();
    const range = this.range();
    return range > 0 ? days.slice(-range) : days;
  });

  private readonly previousDays = computed(() => {
    const days = this.days();
    const range = this.range();
    return range > 0 && days.length >= range * 2 ? days.slice(-range * 2, -range) : null;
  });

  readonly accent = computed(() => METRIC_STYLE[this.metric()].accent);
  readonly glow = computed(() => METRIC_STYLE[this.metric()].glow);
  readonly metricLabel = computed(() => METRIC_STYLE[this.metric()].label);
  readonly positionMarker = computed(() =>
    Math.min(100, Math.max(0, ((this.perf()?.position ?? 0) / 30) * 100))
  );

  readonly tiles = computed<Tile[]>(() => {
    const current = this.windowDays();
    const previous = this.previousDays();
    return (['impressions', 'clicks', 'ctr'] as Metric[]).map(metric => {
      const total = metricTotal(current, metric);
      const before = previous ? metricTotal(previous, metric) : null;
      const delta = before !== null && before > 0 ? ((total - before) / before) * 100 : null;
      const spark = this.sparkline(current.map(day => dayValue(day, metric)));
      const description = metric === 'impressions'
        ? 'How often a result from your property appeared in Google Search during this period.'
        : metric === 'clicks'
          ? 'Clicks from Google Search results to your property during this period. Other traffic sources are not included.'
          : 'Clicks divided by impressions. CTR varies with query, device, and position, so compare similar periods.';
      return {
        metric,
        label: METRIC_STYLE[metric].label,
        description,
        accent: METRIC_STYLE[metric].accent,
        value: metric === 'ctr' ? `${total.toFixed(2)}%` : compactFormatter.format(total),
        delta,
        deltaText: delta === null
          ? ''
          : `${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta).toFixed(1)}% vs previous`,
        line: spark.line,
        area: spark.area
      };
    });
  });

  readonly chart = computed<HeroChart | null>(() => {
    const days = this.windowDays();
    if (days.length < 2) {
      return null;
    }

    const metric = this.metric();
    const w = 760;
    const h = 300;
    const padL = 48;
    const padR = 16;
    const padT = 16;
    const padB = 30;
    const values = days.map(day => dayValue(day, metric));
    const scale = niceScale(Math.max(...values), 4);
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const yOf = (value: number): number => padT + (1 - value / scale.max) * plotH;
    const points: DayPoint[] = days.map((day, index) => ({
      x: padL + (index / (days.length - 1)) * plotW,
      y: yOf(values[index]),
      day,
      value: values[index]
    }));
    const linePath = monotonePath(points);
    const baseY = h - padB;
    const areaPath = `${linePath} L${points[points.length - 1].x.toFixed(2)},${baseY} L${points[0].x.toFixed(2)},${baseY} Z`;
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    const labelCount = Math.min(5, days.length);
    const xLabels: XLabel[] = Array.from({ length: labelCount }, (_, i): XLabel => {
      const index = Math.round((i * (days.length - 1)) / (labelCount - 1));
      return {
        x: points[index].x,
        text: dayFormatter.format(parseDay(days[index].date)),
        anchor: i === 0 ? 'start' : i === labelCount - 1 ? 'end' : 'middle'
      };
    });
    const yTicks: AxisTick[] = Array.from({ length: 5 }, (_, i): AxisTick => {
      const value = scale.step * i;
      return { y: yOf(value), label: this.axisLabel(value, metric) };
    });
    const peak = points.reduce((best, point) => (point.value > best.value ? point : best), points[0]);

    return {
      w,
      h,
      padL,
      padR,
      padT,
      padB,
      linePath,
      areaPath,
      points,
      yTicks,
      xLabels,
      avgY: yOf(average),
      summary: `${METRIC_STYLE[metric].label} from ${xLabels[0].text} to ${xLabels[xLabels.length - 1].text}. ` +
        `Average ${this.axisLabel(average, metric)}, peak ${this.axisLabel(peak.value, metric)} on ${dayFormatter.format(parseDay(peak.day.date))}.`
    };
  });

  readonly hoverPoint = computed<DayPoint | null>(() => {
    const index = this.hoverIndex();
    const chart = this.chart();
    return chart && index !== null ? chart.points[index] ?? null : null;
  });

  readonly heroCaption = computed(() => {
    const chart = this.chart();
    if (!chart) {
      return 'Daily totals reported by Search Console.';
    }

    const metric = this.metric();
    const peak = chart.points.reduce((best, point) => (point.value > best.value ? point : best), chart.points[0]);
    const average = chart.points.reduce((sum, point) => sum + point.value, 0) / chart.points.length;
    return `Peak ${this.axisLabel(peak.value, metric)} on ${dayFormatter.format(parseDay(peak.day.date))} · ` +
      `average ${this.axisLabel(average, metric)} per day across ${chart.points.length} days.`;
  });

  private readonly aggregates = computed<QueryAggregate[]>(() => {
    const byQuery = new Map<string, { query: string; clicks: number; impressions: number; weighted: number }>();
    for (const item of this.opportunities()) {
      const query = item.query?.trim();
      const impressions = item.impressions ?? 0;
      if (!query || impressions <= 0) {
        continue;
      }

      const key = query.toLowerCase();
      const entry = byQuery.get(key) ?? { query, clicks: 0, impressions: 0, weighted: 0 };
      entry.clicks += item.clicks ?? 0;
      entry.impressions += impressions;
      entry.weighted += (item.position ?? 0) * impressions;
      byQuery.set(key, entry);
    }

    return [...byQuery.values()].map(entry => {
      const position = entry.weighted / entry.impressions;
      const ctr = entry.clicks / entry.impressions;
      return {
        query: entry.query,
        clicks: entry.clicks,
        impressions: entry.impressions,
        position,
        ctr,
        zone: zoneFor(position, ctr, entry.impressions),
        upside: estimateUpside(position, entry.clicks, entry.impressions)
      };
    });
  });

  readonly map = computed<OpportunityMap | null>(() => {
    const items = this.aggregates()
      .filter(item => item.position >= 1 && item.position <= 30)
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 60);
    if (items.length === 0) {
      return null;
    }

    const w = 760;
    const h = 320;
    const padL = 52;
    const padR = 20;
    const padT = 16;
    const padB = 44;
    const xOf = (position: number): number => padL + ((position - 1) / 29) * (w - padL - padR);
    // Spread the many low-CTR queries without clipping the expected-CTR curve.
    const yOf = (ctrPercent: number): number => {
      const normalizedCtr = Math.min(ctrPercent, MAP_MAX_CTR) / MAP_MAX_CTR;
      return padT + (1 - Math.pow(normalizedCtr, 0.35)) * (h - padT - padB);
    };
    const maxImpressions = Math.max(...items.map(item => item.impressions));
    const bubbles: Bubble[] = items.map((item, id) => ({
      ...item,
      id,
      cx: xOf(item.position),
      cy: yOf(item.ctr * 100),
      r: 3.5 + 8.5 * Math.sqrt(item.impressions / maxImpressions)
    }));
    const curvePoints: Point[] = [];
    for (let position = 1; position <= 30; position += 0.5) {
      curvePoints.push({ x: xOf(position), y: yOf(expectedCtr(position) * 100) });
    }

    return {
      w,
      h,
      padL,
      padR,
      padT,
      padB,
      bubbles,
      curve: monotonePath(curvePoints),
      bandX: xOf(4),
      bandWidth: xOf(20) - xOf(4),
      xTicks: [1, 5, 10, 15, 20, 25, 30].map(position => ({ x: xOf(position), label: String(position) })),
      yTicks: [0, 1, 2, 5, 10, 20, 30].map(value => ({ y: yOf(value), label: `${value}%` }))
    };
  });

  readonly bubbleTip = computed<Bubble | null>(() => {
    const id = this.hoverBubble();
    const map = this.map();
    return map && id !== null ? map.bubbles.find(bubble => bubble.id === id) ?? null : null;
  });

  readonly upsideBars = computed<UpsideBar[]>(() => {
    const items = this.aggregates()
      .filter(item => item.upside > 0)
      .sort((a, b) => b.upside - a.upside)
      .slice(0, 8);
    const max = items[0]?.upside ?? 1;
    return items.map(item => ({ ...item, width: Math.max(4, (item.upside / max) * 100) }));
  });

  readonly distribution = computed<DistributionBucket[] | null>(() => {
    const items = this.aggregates();
    const total = items.reduce((sum, item) => sum + item.impressions, 0);
    if (total <= 0) {
      return null;
    }

    const definitions = [
      { label: 'Top 3', tone: 'b1', test: (p: number) => p <= 3 },
      { label: 'Positions 4–10', tone: 'b2', test: (p: number) => p > 3 && p <= 10 },
      { label: 'Positions 11–20', tone: 'b3', test: (p: number) => p > 10 && p <= 20 },
      { label: 'Beyond 20', tone: 'b4', test: (p: number) => p > 20 }
    ];
    return definitions.map(definition => {
      const members = items.filter(item => definition.test(item.position));
      return {
        label: definition.label,
        tone: definition.tone,
        share: (members.reduce((sum, item) => sum + item.impressions, 0) / total) * 100,
        queries: members.length
      };
    });
  });

  readonly pageOneGap = computed<number | null>(() => {
    const buckets = this.distribution();
    if (!buckets) {
      return null;
    }

    const beyond = buckets[2].share + buckets[3].share;
    return beyond >= 1 ? beyond : null;
  });

  readonly donut = computed<Donut | null>(() => {
    const brand = this.brand();
    if (!brand) {
      return null;
    }

    const branded = brand.buckets.find(bucket => bucket.category === 'Branded');
    const nonBranded = brand.buckets.find(bucket => bucket.category === 'Non-branded');
    const brandedClicks = branded?.clicks ?? 0;
    const nonBrandedClicks = nonBranded?.clicks ?? 0;
    const total = brandedClicks + nonBrandedClicks;
    if (total <= 0) {
      return null;
    }

    const circumference = 2 * Math.PI * CIRCLE_RADIUS;
    const share = brandedClicks / total;
    return {
      circumference,
      brandedLength: share * circumference,
      nonBrandedLength: (1 - share) * circumference,
      share: Math.round(share * 100),
      brandedClicks,
      nonBrandedClicks,
      brandedQueries: branded?.queryCount ?? 0,
      nonBrandedQueries: nonBranded?.queryCount ?? 0
    };
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    forkJoin({
      perf: this.api.dashboard().pipe(catchError(() => of(null as SearchPerformance | null))),
      opportunities: this.api.opportunities().pipe(catchError(() => of(null as SeoOpportunity[] | null))),
      brand: this.api.brandedQueryClassification().pipe(
        catchError(() => of(null as BrandedQueryClassification | null)))
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(result => {
        if (!result.perf && !result.opportunities) {
          this.failed.set(true);
        }

        this.perf.set(result.perf);
        this.opportunities.set(result.opportunities ?? []);
        this.brand.set(result.brand);
        this.loading.set(false);
      });
  }

  setRange(days: number): void {
    this.range.set(days);
    this.hoverIndex.set(null);
  }

  onChartMove(event: PointerEvent, chart: HeroChart): void {
    const target = event.currentTarget as SVGGraphicsElement;
    const rect = target.getBoundingClientRect();
    if (rect.width <= 0) {
      return;
    }

    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    this.hoverIndex.set(Math.round(ratio * (chart.points.length - 1)));
  }

  onChartKey(event: KeyboardEvent): void {
    const count = this.chart()?.points.length ?? 0;
    if (count === 0) {
      return;
    }

    const current = this.hoverIndex() ?? count - 1;
    let next: number | null = current;
    switch (event.key) {
      case 'ArrowLeft':
        next = Math.max(0, current - 1);
        break;
      case 'ArrowRight':
        next = Math.min(count - 1, current + 1);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = count - 1;
        break;
      case 'Escape':
        next = null;
        break;
      default:
        return;
    }

    event.preventDefault();
    this.hoverIndex.set(next);
  }

  tooltipLeft(x: number, width: number): number {
    return Math.min(88, Math.max(12, (x / width) * 100));
  }

  dateOf(value: string): Date {
    return parseDay(value);
  }

  ctrOf(day: SearchPerformanceDay): number {
    return dayValue(day, 'ctr');
  }

  distributionSummary(): string {
    return (this.distribution() ?? [])
      .map(bucket => `${bucket.label}: ${Math.round(bucket.share)}% of impressions`)
      .join(', ');
  }

  private axisLabel(value: number, metric: Metric): string {
    if (metric === 'ctr') {
      return `${Number(value.toFixed(2))}%`;
    }

    return compactFormatter.format(value);
  }

  private sparkline(values: number[]): { line: string; area: string } {
    if (values.length < 2) {
      return { line: '', area: '' };
    }

    const width = 120;
    const height = 36;
    const pad = 4;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const points: Point[] = values.map((value, index) => ({
      x: (index / (values.length - 1)) * width,
      y: max === min ? height / 2 : pad + (1 - (value - min) / span) * (height - pad * 2 - 6)
    }));
    const line = monotonePath(points);
    return { line, area: `${line} L${width},${height} L0,${height} Z` };
  }
}
