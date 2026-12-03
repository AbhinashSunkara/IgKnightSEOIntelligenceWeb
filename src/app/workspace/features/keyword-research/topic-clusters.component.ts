import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TopicCluster, TopicClusters, TopicClustersService } from '../../../topic-clusters.service';

type ColorMode = 'position' | 'upside';
type TileSize = 'xs' | 's' | 'm' | 'l';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface TreemapCell<T> {
  data: T;
  rect: Rect;
}

interface TreemapTile {
  topic: TopicCluster;
  left: number;
  top: number;
  width: number;
  height: number;
  size: TileSize;
  toneClass: string;
  heat: number;
  lightText: boolean;
  delay: number;
  aria: string;
}

interface Suggestion {
  text: string;
  link: string;
  linkLabel: string;
}

const DESKTOP_ASPECT = 62;
const NARROW_ASPECT = 120;

/** Squarified treemap: lays items out as near-square rectangles whose areas follow their values. */
function squarify<T>(items: { value: number; data: T }[], bounds: Rect): TreemapCell<T>[] {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  if (total <= 0 || items.length === 0) {
    return [];
  }

  const area = bounds.w * bounds.h;
  const scaled = items
    .map(item => ({ data: item.data, area: (item.value / total) * area }))
    .sort((a, b) => b.area - a.area);
  const cells: TreemapCell<T>[] = [];
  let free: Rect = { ...bounds };
  let row: { data: T; area: number }[] = [];

  const worstRatio = (candidate: { area: number }[], side: number): number => {
    const sum = candidate.reduce((acc, item) => acc + item.area, 0);
    const max = Math.max(...candidate.map(item => item.area));
    const min = Math.min(...candidate.map(item => item.area));
    return Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min));
  };

  const placeRow = (members: { data: T; area: number }[]): void => {
    const sum = members.reduce((acc, item) => acc + item.area, 0);
    if (free.w >= free.h) {
      const columnWidth = sum / free.h;
      let y = free.y;
      for (const item of members) {
        const height = item.area / columnWidth;
        cells.push({ data: item.data, rect: { x: free.x, y, w: columnWidth, h: height } });
        y += height;
      }

      free = { x: free.x + columnWidth, y: free.y, w: free.w - columnWidth, h: free.h };
    } else {
      const rowHeight = sum / free.w;
      let x = free.x;
      for (const item of members) {
        const width = item.area / rowHeight;
        cells.push({ data: item.data, rect: { x, y: free.y, w: width, h: rowHeight } });
        x += width;
      }

      free = { x: free.x, y: free.y + rowHeight, w: free.w, h: free.h - rowHeight };
    }
  };

  for (const item of scaled) {
    const side = Math.min(free.w, free.h);
    if (side <= 0) {
      break;
    }

    if (row.length === 0 || worstRatio([...row, item], side) <= worstRatio(row, side)) {
      row.push(item);
    } else {
      placeRow(row);
      row = [item];
    }
  }

  if (row.length > 0 && Math.min(free.w, free.h) > 0) {
    placeRow(row);
  }

  return cells;
}

function positionTone(position: number): string {
  return position <= 3 ? 'pos-top' : position <= 10 ? 'pos-p1' : position <= 20 ? 'pos-p2' : 'pos-far';
}

@Component({
  selector: 'app-topic-clusters',
  standalone: true,
  imports: [DecimalPipe, RouterLink],
  template: `
    <section class="page tc">
      <article class="tc-card">
        <header class="tc-head">
          <div>
            <p class="eyebrow">TOPIC CLUSTERS</p>
            <h2>Where your search visibility concentrates</h2>
            <p class="tc-sub">Your Search Console queries grouped into topics. Bigger tiles earn more impressions.</p>
          </div>
          <div class="tc-actions">
            <button type="button" class="button ghost" (click)="exportCsv()" [disabled]="!topics().length">Export CSV</button>
            <button type="button" class="button ghost" (click)="load()" [disabled]="loading()">
              {{ loading() ? 'Loading…' : 'Refresh' }}
            </button>
          </div>
        </header>

        @if (loading() && !report()) {
          <div class="tc-skeleton" aria-busy="true" aria-live="polite"><span></span><span></span></div>
        }

        @if (error()) {
          <p class="tc-alert" role="alert">{{ error() }}</p>
        }

        @if (report(); as r) {
          @if (r.clusters.length) {
            <div class="tc-stats">
              <div><strong>{{ allTopicsCount() | number }}</strong><span>topics found</span></div>
              <div><strong>{{ r.queriesClustered | number }}</strong><span>of {{ r.queriesAnalyzed | number }} queries grouped</span></div>
              @if (topShare(); as share) {
                <div><strong>{{ share.percent | number: '1.0-0' }}%</strong><span>of impressions in “{{ share.topic }}”</span></div>
              }
            </div>

            <div class="tc-controls">
              <div class="tc-seg" role="group" aria-label="Color tiles by">
                <button type="button" [class.active]="colorMode() === 'position'" (click)="colorMode.set('position')">Color by position</button>
                <button type="button" [class.active]="colorMode() === 'upside'" (click)="colorMode.set('upside')">Color by click upside</button>
              </div>
              <label class="tc-check">
                <input type="checkbox" [checked]="hideBrand()" (change)="toggleBrand($event)">
                Hide brand topics
              </label>
            </div>

            @if (tiles().length) {
              <div class="tc-layout">
                <div class="tc-map-wrap">
                  <div class="tc-map" [style.aspect-ratio]="'100 / ' + aspect()" role="group"
                    aria-label="Topic treemap. Larger tiles have more impressions. Select a tile for details.">
                    @for (tile of tiles(); track tile.topic.topic) {
                      <button type="button"
                        [class]="tileClass(tile)"
                        [style.left.%]="tile.left" [style.top.%]="tile.top"
                        [style.width.%]="tile.width" [style.height.%]="tile.height"
                        [style.--heat]="tile.heat" [style.animation-delay.ms]="tile.delay"
                        [attr.aria-label]="tile.aria"
                        [attr.aria-pressed]="selected()?.topic === tile.topic.topic"
                        [attr.title]="tile.topic.topic + ' · ' + (tile.topic.impressions | number) + ' impressions'"
                        (click)="selectedTopic.set(tile.topic.topic)">
                        <span class="tc-tile-inner">
                          @if (tile.size !== 'xs') {
                            <b>{{ tile.topic.topic }}</b>
                          }
                          @if (tile.size === 'm' || tile.size === 'l') {
                            <small>{{ tile.topic.impressions | number }} impressions</small>
                          }
                          @if (tile.size === 'l') {
                            <small>Pos. {{ tile.topic.position | number: '1.1-1' }} · {{ tile.topic.queryCount | number }} queries</small>
                          }
                          @if (tile.topic.isBrand && tile.size !== 'xs') {
                            <em>Brand</em>
                          }
                        </span>
                      </button>
                    }
                  </div>
                  @if (colorMode() === 'position') {
                    <ul class="tc-legend">
                      <li><i class="pos-top"></i>Top 3</li>
                      <li><i class="pos-p1"></i>Positions 4–10</li>
                      <li><i class="pos-p2"></i>Positions 11–20</li>
                      <li><i class="pos-far"></i>Beyond 20</li>
                    </ul>
                  } @else {
                    <div class="tc-legend heat"><span>Low click upside</span><i class="tc-heat-bar"></i><span>High</span></div>
                  }
                </div>

                @if (selected(); as t) {
                  <aside class="tc-detail" aria-live="polite">
                    <div class="tc-detail-head">
                      <h3>{{ t.topic }}</h3>
                      @if (t.isBrand) { <span class="tc-badge">Brand</span> }
                      @if (t.pageCount >= 3) { <span class="tc-badge warn">Spread across {{ t.pageCount }} pages</span> }
                    </div>
                    <dl class="tc-metrics">
                      <div><dt>Queries</dt><dd>{{ t.queryCount | number }}</dd></div>
                      <div><dt>Impressions</dt><dd>{{ t.impressions | number }}</dd></div>
                      <div><dt>Clicks</dt><dd>{{ t.clicks | number }}</dd></div>
                      <div><dt>CTR</dt><dd>{{ t.ctr | number: '1.1-2' }}%</dd></div>
                      <div><dt>Avg. position</dt><dd>{{ t.position | number: '1.1-1' }}</dd></div>
                      <div><dt>Est. upside</dt><dd>{{ t.estimatedClickUpside > 0 ? '+' + (t.estimatedClickUpside | number) : '—' }}</dd></div>
                    </dl>

                    <h4>Top queries</h4>
                    <ul class="tc-queries">
                      @for (q of t.topQueries; track q.query) {
                        <li>
                          <div class="tc-q-line"><span>{{ q.query }}</span><b>pos. {{ q.position | number: '1.1-1' }}</b></div>
                          <div class="tc-q-bar"><span [style.width.%]="queryBarWidth(q.impressions)"></span></div>
                          <small>{{ q.impressions | number }} impressions · {{ q.clicks | number }} clicks</small>
                        </li>
                      }
                    </ul>

                    @if (t.topPage) {
                      <p class="tc-page"><span>Top page</span> {{ t.topPage }}</p>
                    }

                    @if (suggestion(); as s) {
                      <div class="tc-suggestion">
                        <strong>Suggested review</strong>
                        <p>{{ s.text }}</p>
                        <a [routerLink]="s.link">{{ s.linkLabel }} →</a>
                      </div>
                    }
                  </aside>
                }
              </div>
            } @else {
              <p class="tc-empty">All topics are hidden by the filter.</p>
            }

            <p class="tc-note">{{ r.note }}</p>
          } @else {
            <p class="tc-empty">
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
    .tc-card { position: relative; background: #fff; border: 1px solid #e6e9f0; border-radius: 16px; padding: 22px 24px 24px; overflow: hidden; color: #172033; box-shadow: 0 1px 2px rgba(23, 32, 51, 0.04), 0 14px 34px rgba(23, 32, 51, 0.06); }
    .tc-card::before { content: ''; position: absolute; inset: 0 0 auto 0; height: 3px; background: linear-gradient(90deg, #ff9a4d, #ff7927 45%, #4f6bed); }
    .tc-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
    .tc-head h2 { font-size: 20px; letter-spacing: -0.4px; }
    .tc-sub { margin-top: 6px; font-size: 12px; color: #748095; }
    .tc-actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .tc-alert { color: #d64545; margin: 14px 0; font-size: 12px; }
    .tc-empty { padding: 28px 8px; text-align: center; font-size: 12px; color: #8490a4; line-height: 1.6; }
    .tc-empty a { color: #e9671d; font-weight: 800; margin-left: 6px; text-decoration: none; }
    .tc-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 18px; }
    .tc-stats div { padding: 14px 16px; border-radius: 14px; background: linear-gradient(180deg, #fff, #fafbfe); border: 1px solid #e6e9f0; display: grid; gap: 2px; transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease; }
    .tc-stats div:hover { transform: translateY(-2px); border-color: #f2c8ad; box-shadow: 0 8px 18px rgba(23, 32, 51, 0.07); }
    .tc-stats strong { font-size: 26px; letter-spacing: -1px; line-height: 1.15; }
    .tc-stats span { font-size: 11px; color: #748095; }
    .tc-controls { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin: 20px 0 12px; }
    .tc-seg { display: inline-flex; gap: 2px; padding: 4px; background: #eef0f6; border-radius: 12px; flex-wrap: wrap; }
    .tc-seg button { border: 0; background: transparent; padding: 7px 12px; border-radius: 9px; font-size: 12px; font-weight: 700; color: #5b6880; cursor: pointer; transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease; }
    .tc-seg button.active { background: #fff; color: #172033; box-shadow: 0 2px 8px rgba(23, 32, 51, 0.12); }
    .tc-check { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; color: #5b6880; cursor: pointer; }

    .tc-layout { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr); gap: 18px; align-items: start; }
    .tc-map-wrap { min-width: 0; padding: 10px; border: 1px solid #e8ebf2; border-radius: 17px; background: linear-gradient(180deg, #fcfdff, #f7f9fc); }
    .tc-map { position: relative; width: 100%; border-radius: 12px; overflow: hidden; background: #f1f3f9; box-shadow: inset 0 0 0 1px rgba(23, 32, 51, 0.06); }
    .tc-tile { position: absolute; padding: 3px; border: 0; background: transparent; cursor: pointer; font: inherit; text-align: left; animation: tc-in 0.55s cubic-bezier(0.22, 0.8, 0.2, 1) both; }
    .tc-tile-inner { display: flex; flex-direction: column; gap: 2px; height: 100%; padding: 9px 10px; border-radius: 10px; overflow: hidden; color: #172033; background: var(--tile-bg); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.35); transition: transform 0.22s cubic-bezier(0.22, 0.8, 0.2, 1), box-shadow 0.22s ease, filter 0.22s ease; }
    .tc-tile:hover .tc-tile-inner, .tc-tile:focus-visible .tc-tile-inner { transform: scale(0.97); filter: brightness(1.05); box-shadow: 0 10px 24px rgba(23, 32, 51, 0.25); }
    .tc-tile:focus-visible { outline: 2px solid #172033; outline-offset: -2px; }
    .tc-tile.selected .tc-tile-inner { box-shadow: 0 0 0 2px #fff, 0 0 0 4px #e9671d, 0 10px 24px rgba(23, 32, 51, 0.28); }
    .tc-tile.light .tc-tile-inner { color: #fff; }
    .tc-tile b { font-size: 13px; letter-spacing: -0.2px; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; }
    .tc-tile small { font-size: 10.5px; opacity: 0.85; line-height: 1.3; }
    .tc-tile em { align-self: flex-start; margin-top: auto; font-style: normal; font-size: 9px; font-weight: 800; letter-spacing: 0.8px; text-transform: uppercase; padding: 2px 6px; border-radius: 999px; background: rgba(255, 255, 255, 0.28); }
    .tc-tile.pos-top { --tile-bg: linear-gradient(135deg, #12b3a6, #3fd2c4); }
    .tc-tile.pos-p1 { --tile-bg: linear-gradient(135deg, #4f6bed, #7d93ff); }
    .tc-tile.pos-p2 { --tile-bg: linear-gradient(135deg, #f5a524, #ffc65a); }
    .tc-tile.pos-far { --tile-bg: linear-gradient(135deg, #8c98ad, #b8c1d0); }
    .tc-tile.heat { --tile-bg: color-mix(in srgb, #ff7927 calc(var(--heat) * 100%), #eef0f6); }
    .tc-legend { display: flex; gap: 6px 16px; flex-wrap: wrap; list-style: none; padding: 0; margin: 12px 0 0; font-size: 11px; color: #748095; align-items: center; }
    .tc-legend li { display: inline-flex; align-items: center; gap: 7px; }
    .tc-legend i { width: 12px; height: 12px; border-radius: 4px; display: inline-block; }
    .tc-legend i.pos-top { background: linear-gradient(135deg, #12b3a6, #3fd2c4); }
    .tc-legend i.pos-p1 { background: linear-gradient(135deg, #4f6bed, #7d93ff); }
    .tc-legend i.pos-p2 { background: linear-gradient(135deg, #f5a524, #ffc65a); }
    .tc-legend i.pos-far { background: linear-gradient(135deg, #8c98ad, #b8c1d0); }
    .tc-heat-bar { width: 120px; height: 10px !important; border-radius: 999px !important; background: linear-gradient(90deg, #eef0f6, #ff7927); }

    .tc-detail { border: 1px solid #e6e9f0; border-radius: 14px; padding: 16px 18px 18px; background: linear-gradient(180deg, #fff, #fafbfe); box-shadow: 0 8px 22px rgba(23, 32, 51, 0.05); animation: tc-fade 0.3s ease both; }
    .tc-detail-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .tc-detail-head h3 { font-size: 17px; letter-spacing: -0.3px; }
    .tc-badge { font-size: 10px; font-weight: 800; padding: 3px 8px; border-radius: 999px; background: #eef0f6; color: #5b6880; }
    .tc-badge.warn { background: #fff1de; color: #a8620f; }
    .tc-metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px 12px; margin: 14px 0 4px; }
    .tc-metrics dt { font-family: 'DM Mono', monospace; font-size: 9px; letter-spacing: 0.9px; text-transform: uppercase; color: #8490a4; }
    .tc-metrics dd { margin: 2px 0 0; font-size: 16px; font-weight: 800; letter-spacing: -0.4px; }
    .tc-detail h4 { margin: 16px 0 8px; font-size: 12px; }
    .tc-queries { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
    .tc-q-line { display: flex; justify-content: space-between; gap: 10px; font-size: 12px; }
    .tc-q-line span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .tc-q-line b { font-size: 10.5px; color: #748095; white-space: nowrap; }
    .tc-q-bar { height: 6px; margin: 4px 0 2px; border-radius: 999px; background: #eef0f6; overflow: hidden; }
    .tc-q-bar span { display: block; height: 100%; border-radius: 999px; background: linear-gradient(90deg, #ff9a4d, #ff7927); transform-origin: left; animation: tc-grow 0.7s cubic-bezier(0.22, 0.8, 0.2, 1) both; }
    .tc-queries small { font-size: 10.5px; color: #8490a4; }
    .tc-page { margin: 14px 0 0; font-size: 11px; color: #748095; word-break: break-all; }
    .tc-page span { font-family: 'DM Mono', monospace; font-size: 9px; letter-spacing: 0.9px; text-transform: uppercase; margin-right: 6px; }
    .tc-suggestion { margin-top: 14px; padding: 12px 14px; border-radius: 12px; background: #fff5ea; color: #7a4a1d; }
    .tc-suggestion strong { font-size: 11px; letter-spacing: 0.4px; }
    .tc-suggestion p { margin: 4px 0 6px; font-size: 12px; line-height: 1.5; }
    .tc-suggestion a { font-size: 11.5px; font-weight: 800; color: #e9671d; text-decoration: none; }
    .tc-note { margin-top: 20px; font-size: 11.5px; color: #8490a4; line-height: 1.6; }
    .tc-skeleton { display: grid; grid-template-columns: 1.7fr 1fr; gap: 14px; margin-top: 18px; }
    .tc-skeleton span { height: 260px; border-radius: 14px; background: linear-gradient(100deg, #eef0f6 30%, #f8f9fc 50%, #eef0f6 70%); background-size: 200% 100%; animation: tc-shimmer 1.4s linear infinite; }

    @keyframes tc-in { from { opacity: 0; transform: scale(0.92); } to { opacity: 1; transform: none; } }
    @keyframes tc-fade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
    @keyframes tc-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @keyframes tc-shimmer { to { background-position: -200% 0; } }

    :host-context(.dark-surface) .tc-card, :host-context(.dark-surface) .tc-stats div, :host-context(.dark-surface) .tc-detail { background: #172033; border-color: #273248; color: #edf2fb; }
    :host-context(.dark-surface) .tc-map-wrap { background: linear-gradient(180deg, #1a2639, #172033); border-color: #273248; }
    :host-context(.dark-surface) .tc-map, :host-context(.dark-surface) .tc-seg, :host-context(.dark-surface) .tc-q-bar { background: #273248; }
    :host-context(.dark-surface) .tc-seg button.active { background: #172033; color: #edf2fb; }

    @media (max-width: 1000px) {
      .tc-layout { grid-template-columns: 1fr; }
    }
    @media (max-width: 700px) {
      .tc-card { padding: 18px 14px 20px; }
      .tc-stats { grid-template-columns: 1fr; }
      .tc-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .tc-skeleton { grid-template-columns: 1fr; }
    }
    @media (prefers-reduced-motion: reduce) {
      .tc-tile, .tc-detail, .tc-q-bar span, .tc-skeleton span { animation: none; }
      .tc-tile-inner { transition: none; }
    }
  `]
})
export class TopicClustersComponent implements OnInit {
  private readonly service = inject(TopicClustersService);
  private readonly destroyRef = inject(DestroyRef);

  readonly report = signal<TopicClusters | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly colorMode = signal<ColorMode>('position');
  readonly hideBrand = signal(false);
  readonly selectedTopic = signal<string | null>(null);
  private readonly narrow = signal(false);

  readonly aspect = computed(() => (this.narrow() ? NARROW_ASPECT : DESKTOP_ASPECT));

  /** Topics shown on the map: real topics only, optionally without brand topics. */
  readonly topics = computed<TopicCluster[]>(() => {
    const hideBrand = this.hideBrand();
    return (this.report()?.clusters ?? [])
      .filter(cluster => !cluster.isOther && cluster.impressions > 0 && !(hideBrand && cluster.isBrand))
      .sort((a, b) => b.impressions - a.impressions);
  });

  readonly allTopicsCount = computed(() =>
    (this.report()?.clusters ?? []).filter(cluster => !cluster.isOther).length
  );

  readonly topShare = computed(() => {
    const clusters = (this.report()?.clusters ?? []).filter(cluster => !cluster.isOther);
    const total = (this.report()?.clusters ?? []).reduce((sum, cluster) => sum + cluster.impressions, 0);
    if (clusters.length === 0 || total <= 0) {
      return null;
    }

    const top = clusters.reduce((best, cluster) => (cluster.impressions > best.impressions ? cluster : best), clusters[0]);
    return { topic: top.topic, percent: (top.impressions / total) * 100 };
  });

  readonly selected = computed<TopicCluster | null>(() => {
    const topics = this.topics();
    return topics.find(topic => topic.topic === this.selectedTopic()) ?? topics[0] ?? null;
  });

  readonly tiles = computed<TreemapTile[]>(() => {
    const topics = this.topics();
    const aspect = this.aspect();
    const mode = this.colorMode();
    const maxUpside = Math.max(1, ...topics.map(topic => topic.estimatedClickUpside));
    const cells = squarify(
      topics.map(topic => ({ value: topic.impressions, data: topic })),
      { x: 0, y: 0, w: 100, h: aspect }
    );

    return cells.map((cell, index) => {
      const width = cell.rect.w;
      const height = (cell.rect.h / aspect) * 100;
      const minSide = Math.min(width, (height * aspect) / 100);
      const size: TileSize = minSide >= 22 ? 'l' : minSide >= 12 ? 'm' : minSide >= 6.5 ? 's' : 'xs';
      const heat = Math.min(1, 0.12 + (cell.data.estimatedClickUpside / maxUpside) * 0.88);
      return {
        topic: cell.data,
        left: cell.rect.x,
        top: (cell.rect.y / aspect) * 100,
        width,
        height,
        size,
        toneClass: mode === 'position' ? positionTone(cell.data.position) : 'heat',
        heat,
        lightText: mode === 'position' ? cell.data.position <= 10 : heat > 0.55,
        delay: Math.min(index * 30, 600),
        aria: `${cell.data.topic}: ${Math.round(cell.data.impressions).toLocaleString()} impressions, ` +
          `average position ${cell.data.position.toFixed(1)}, ${cell.data.queryCount} queries`
      };
    });
  });

  readonly suggestion = computed<Suggestion | null>(() => {
    const topic = this.selected();
    if (!topic) {
      return null;
    }

    if (topic.pageCount >= 3) {
      return {
        text: `Impressions for this topic are spread across ${topic.pageCount} pages. Consider choosing one primary page and consolidating overlapping content.`,
        link: '/cannibalization',
        linkLabel: 'Review cannibalization'
      };
    }

    if (topic.position > 10 && topic.impressions >= 100) {
      return {
        text: 'Most visibility for this topic sits beyond page one. A dedicated, deeper page for it may help.',
        link: '/opportunities',
        linkLabel: 'Explore opportunities'
      };
    }

    if (topic.estimatedClickUpside > 0) {
      return {
        text: 'Closing click-through gaps on the queries below is the quickest observed win for this topic.',
        link: '/opportunities',
        linkLabel: 'See click opportunities'
      };
    }

    return null;
  });

  private readonly maxQueryImpressions = computed(() =>
    Math.max(1, ...(this.selected()?.topQueries.map(query => query.impressions) ?? [1]))
  );

  constructor() {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const query = window.matchMedia('(max-width: 700px)');
      this.narrow.set(query.matches);
      const handler = (event: MediaQueryListEvent): void => this.narrow.set(event.matches);
      query.addEventListener('change', handler);
      this.destroyRef.onDestroy(() => query.removeEventListener('change', handler));
    }
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.topicClusters()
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

  toggleBrand(event: Event): void {
    this.hideBrand.set((event.target as HTMLInputElement).checked);
  }

  tileClass(tile: TreemapTile): string {
    return `tc-tile ${tile.toneClass}${tile.lightText ? ' light' : ''}${this.selected()?.topic === tile.topic.topic ? ' selected' : ''}`;
  }

  queryBarWidth(impressions: number): number {
    return Math.max(4, (impressions / this.maxQueryImpressions()) * 100);
  }

  exportCsv(): void {
    const clusters = this.report()?.clusters ?? [];
    if (clusters.length === 0) {
      return;
    }

    const lines: string[][] = [[
      'Topic', 'Brand topic', 'Queries', 'Impressions', 'Clicks', 'CTR %',
      'Average position', 'Estimated click upside', 'Pages with 10%+ of impressions', 'Top page'
    ]];
    for (const cluster of clusters) {
      lines.push([
        cluster.topic,
        cluster.isBrand ? 'Yes' : 'No',
        String(cluster.queryCount),
        String(Math.round(cluster.impressions)),
        String(Math.round(cluster.clicks)),
        cluster.ctr.toFixed(2),
        cluster.position.toFixed(1),
        String(Math.round(cluster.estimatedClickUpside)),
        String(cluster.pageCount),
        cluster.topPage ?? ''
      ]);
    }

    const csv = lines.map(line => line.map(cell => this.csvCell(cell)).join(',')).join('\r\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'topic-clusters.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  /** Quotes the cell and neutralizes spreadsheet formulas in query-derived text. */
  private csvCell(value: string): string {
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return `"${safe.replace(/"/g, '""')}"`;
  }

  private describeError(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 403) {
      return 'Topic clusters are not included in your current plan.';
    }

    return 'Topic clusters could not be loaded. Try again in a moment.';
  }
}
