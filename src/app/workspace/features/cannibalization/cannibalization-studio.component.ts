import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, Input, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import type { WorkspaceComponent } from '../../workspace.component';
import {
  CannibalizationConflict,
  CannibalizationInsights,
  CannibalizationInsightsService
} from '../../../cannibalization-insights.service';

type SortKey = 'severity' | 'impressions' | 'headroom';

interface VerdictInfo {
  key: string;
  color: string;
  hint: string;
}

interface DonutSegment {
  verdict: string;
  count: number;
  color: string;
  dash: string;
  offset: number;
}

interface PageSegment {
  url: string;
  label: string;
  color: string;
  share: number;
  isLead: boolean;
}

const VERDICTS: VerdictInfo[] = [
  { key: 'Consolidate', color: '#ff7927', hint: 'Merge or redirect after review' },
  { key: 'Differentiate', color: '#4f6bed', hint: 'Give each page its own angle' },
  { key: 'Link', color: '#12b3a6', hint: 'Point internal links at the leader' },
  { key: 'Monitor', color: '#97a3b7', hint: 'Probably intentional or harmless' },
  { key: 'Review', color: '#f5a524', hint: 'Needs a manual look' }
];
const PAGE_COLORS = ['#ff7927', '#4f6bed', '#12b3a6', '#f5a524', '#8a63f0', '#97a3b7'];
const COLLAPSED_ROWS = 10;
const DONUT_RADIUS = 46;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

function verdictColor(verdict: string): string {
  return VERDICTS.find(item => item.key === verdict)?.color ?? '#97a3b7';
}

function shortPath(url: string): string {
  try {
    const parsed = new URL(url);
    const path = `${parsed.pathname}${parsed.search}`;
    return path === '/' ? parsed.hostname : path;
  } catch {
    return url;
  }
}

@Component({
  selector: 'app-cannibalization-studio',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink],
  template: `
    <section class="page cs">
      <article class="cs-card">
        <header class="cs-head">
          <div>
            <p class="eyebrow">CANNIBALIZATION STUDIO</p>
            <h2>Pages competing with each other</h2>
            <p class="cs-sub">
              Overlaps from your Search Console query and page data, each with a verdict, an explained severity and the clicks that may be on the table.
            </p>
          </div>
          <div class="cs-actions">
            <button type="button" class="button ghost" (click)="exportCsv()" [disabled]="!filtered().length">Export CSV</button>
            <button type="button" class="button ghost" (click)="load()" [disabled]="loading()">
              {{ loading() ? 'Loading…' : 'Refresh' }}
            </button>
          </div>
        </header>

        @if (loading() && !report()) {
          <div class="cs-skeleton" aria-busy="true" aria-live="polite"><span></span><span></span><span></span></div>
        }

        @if (error()) {
          <p class="cs-alert" role="alert">{{ error() }}</p>
        }

        @if (report(); as r) {
          @if (r.hasData && r.summary; as s) {
            <div class="cs-meta" aria-label="Report details">
              <span class="cs-meta-source"><i aria-hidden="true"></i>{{ r.source || 'Search Console' }}</span>
              @if (r.periodStart && r.periodEnd) {
                <span><b>Period</b>{{ r.periodStart }} – {{ r.periodEnd }}</span>
              }
              @if (r.importedAt) {
                <span><b>Imported</b>{{ r.importedAt | date: 'medium' }}</span>
              }
              @if (r.hasComparison) {
                <span><b>Compared with</b>{{ r.previousPeriodStart }} – {{ r.previousPeriodEnd }}</span>
              } @else {
                <span class="cs-meta-muted">No earlier report to compare</span>
              }
            </div>

            <div class="cs-tiles">
              <div class="cs-tile tone-orange"><span>Overlaps found</span><strong>{{ s.conflicts | number }}</strong><small>queries with competing pages</small></div>
              <div class="cs-tile tone-blue"><span>Impressions affected</span><strong>{{ s.impressionsAffected | number: '1.0-0' }}</strong><small>across these queries</small></div>
              <div class="cs-tile tone-teal"><span>Clicks affected</span><strong>{{ s.clicksAffected | number: '1.0-0' }}</strong><small>currently earned</small></div>
              <div class="cs-tile tone-gold"><span>Click headroom</span><strong>{{ s.clickHeadroom | number: '1.0-0' }}</strong><small>illustrative, not a forecast</small></div>
              <div class="cs-tile tone-red"><span>High severity</span><strong>{{ s.highSeverity | number }}</strong><small>worth reviewing first</small></div>
              <div class="cs-tile tone-violet">
                <span>Since last report</span>
                <strong>{{ r.hasComparison ? ((s.newConflicts | number) + ' new') : '—' }}</strong>
                <small>{{ r.hasComparison ? ((s.leadChanges | number) + ' lead page changes') : 'Needs an earlier report' }}</small>
              </div>
            </div>

            @if (s.conflicts > 0) {
              <section class="cs-overview" aria-label="Overlap verdict summary">
                <div class="cs-overview-head">
                  <div>
                    <p class="eyebrow">VERDICT BREAKDOWN</p>
                    <h3>Recommended next steps</h3>
                    <p>Filter the query list by the suggested review approach.</p>
                  </div>
                </div>
                <div class="cs-donut-wrap">
                  <svg class="cs-donut" viewBox="0 0 120 120" role="img" [attr.aria-label]="donutLabel()">
                    <circle class="cs-donut-track" cx="60" cy="60" r="46"></circle>
                    @for (segment of donut(); track segment.verdict) {
                      <circle class="cs-donut-arc" cx="60" cy="60" r="46" transform="rotate(-90 60 60)"
                        [attr.stroke]="segment.color" [attr.stroke-dasharray]="segment.dash"
                        [attr.stroke-dashoffset]="-segment.offset"></circle>
                    }
                    <text class="cs-donut-value" x="60" y="62" text-anchor="middle">{{ s.conflicts }}</text>
                    <text class="cs-donut-label" x="60" y="78" text-anchor="middle">overlaps</text>
                  </svg>
                  <ul class="cs-verdicts">
                    @for (item of verdictRows(); track item.key) {
                      <li>
                        <button type="button" [class.active]="verdictFilter() === item.key" (click)="toggleVerdict(item.key)">
                          <i [style.background]="item.color"></i>
                          <span><b>{{ item.key }}</b> <em>{{ item.hint }}</em></span>
                          <strong>{{ item.count | number }}</strong>
                        </button>
                      </li>
                    }
                  </ul>
                </div>
              </section>

              <section class="cs-results">
                <div class="cs-results-head">
                  <div>
                    <p class="eyebrow">QUERY DETAIL</p>
                    <h3>Review competing queries</h3>
                    <p>Expand a query to compare its pages, evidence and recommended review.</p>
                  </div>
                  <span class="cs-result-count">{{ filtered().length }} of {{ s.conflicts }} queries</span>
                </div>

                <div class="cs-toolbar">
              <div class="cs-search">
                <input type="search" placeholder="Search a query or URL" [value]="search()" (input)="onSearch($event)"
                  aria-label="Search overlaps by query or URL">
              </div>
              <div class="cs-seg" role="group" aria-label="Sort overlaps">
                <button type="button" [class.active]="sort() === 'severity'" (click)="setSort('severity')">Severity</button>
                <button type="button" [class.active]="sort() === 'impressions'" (click)="setSort('impressions')">Impressions</button>
                <button type="button" [class.active]="sort() === 'headroom'" (click)="setSort('headroom')">Headroom</button>
              </div>
              @if (verdictFilter() !== 'All' || search().trim()) {
                <button type="button" class="cs-clear" (click)="verdictFilter.set('All'); search.set(''); showAll.set(false)">Clear filters</button>
              }
                </div>

              @if (filtered().length) {
              <ul class="cs-list">
                @for (item of visible(); track item.query; let i = $index) {
                  <li class="cs-row" [style.animation-delay.ms]="i * 30">
                    <button type="button" class="cs-row-main" [attr.aria-expanded]="isOpen(item.query)" (click)="toggle(item.query)">
                      <svg class="cs-ring" viewBox="0 0 44 44" aria-hidden="true">
                        <circle class="cs-ring-track" cx="22" cy="22" r="18"></circle>
                        <circle class="cs-ring-value" cx="22" cy="22" r="18" transform="rotate(-90 22 22)"
                          [attr.stroke]="severityColor(item.severity)" [attr.stroke-dasharray]="ringDash(item.severityScore)"></circle>
                        <text x="22" y="26" text-anchor="middle">{{ item.severityScore }}</text>
                      </svg>

                      <span class="cs-query">
                        <b>{{ item.query }}</b>
                        <span class="cs-chips">
                          <span class="cs-chip" [style.background]="verdictColor(item.verdict)">{{ item.verdict }}</span>
                          <span class="cs-chip soft" [class]="'cs-chip soft sev-' + item.severity.toLowerCase()">{{ item.severity }} severity</span>
                          @if (item.newConflict) { <span class="cs-chip outline">New</span> }
                          @if (item.leadChanged) { <span class="cs-chip outline warn">Lead changed</span> }
                        </span>
                      </span>

                      <span class="cs-share" role="img" [attr.aria-label]="shareLabel(item)">
                        <span class="cs-share-bar">
                          @for (segment of segments(item); track segment.url) {
                            <span [style.width.%]="segment.share * 100" [style.background]="segment.color"
                              [attr.title]="segment.label + ' · ' + (segment.share * 100 | number: '1.0-0') + '% of impressions'"></span>
                          }
                        </span>
                        <span class="cs-share-legend">
                          @for (segment of segments(item).slice(0, 2); track segment.url) {
                            <span><i [style.background]="segment.color"></i>{{ segment.label }} · {{ segment.share * 100 | number: '1.0-0' }}%</span>
                          }
                        </span>
                      </span>

                      <span class="cs-metrics">
                        <span><b>{{ item.totalImpressions | number: '1.0-0' }}</b> impr.</span>
                        <span><b>{{ item.totalClicks | number: '1.0-0' }}</b> clicks</span>
                        <span>pos. <b>{{ item.bestPosition | number: '1.1-1' }}</b></span>
                        @if (item.clickHeadroom > 0) { <span class="cs-headroom">+{{ item.clickHeadroom | number: '1.0-0' }} headroom</span> }
                      </span>

                      <span class="cs-caret" [class.open]="isOpen(item.query)" aria-hidden="true">›</span>
                    </button>

                    @if (isOpen(item.query)) {
                      <div class="cs-detail">
                        <div class="cs-verdict-box" [style.border-color]="verdictColor(item.verdict)">
                          <strong>{{ item.verdict }}</strong>
                          <p>{{ item.verdictReason }}</p>
                        </div>

                        <h4>Why this score</h4>
                        <ul class="cs-factors">
                          @for (factor of item.factors; track factor) {
                            <li>{{ factor }}</li>
                          }
                        </ul>
                        @if (item.leadChanged && item.previousLeadUrl) {
                          <p class="cs-flip">Previous lead page: <span>{{ item.previousLeadUrl }}</span></p>
                        }

                        <div class="cs-table" role="region" aria-label="Competing pages" tabindex="0">
                          <table>
                            <thead>
                              <tr><th>Page</th><th>Type</th><th class="num">Position</th><th class="num">Impressions</th><th class="num">Share</th><th class="num">CTR</th></tr>
                            </thead>
                            <tbody>
                              @for (page of item.pages; track page.url; let p = $index) {
                                <tr>
                                  <td>
                                    <span class="cs-dot" [style.background]="pageColor(p)"></span>
                                    <a [href]="page.url" target="_blank" rel="noopener noreferrer">{{ shortUrl(page.url) }}</a>
                                    @if (page.isLead) { <span class="cs-lead">Lead</span> }
                                    @if (page.title) { <small>{{ page.title }}</small> }
                                  </td>
                                  <td>{{ page.pageType }}</td>
                                  <td class="num">{{ page.position | number: '1.1-1' }}</td>
                                  <td class="num">{{ page.impressions | number: '1.0-0' }}</td>
                                  <td class="num">{{ page.impressionShare * 100 | number: '1.0-0' }}%</td>
                                  <td class="num">{{ page.ctr | number: '1.1-2' }}%</td>
                                </tr>
                              }
                            </tbody>
                          </table>
                        </div>

                        <div class="cs-buttons">
                          @if (candidateFor(item.query); as candidate) {
                            @if (vm.isRecommendationQueued(candidate.id)) {
                              <small>Already tracked in the action queue.</small>
                            } @else {
                              <button type="button" class="button ghost" (click)="vm.addRecommendationToQueue(candidate.id)" [disabled]="vm.queueBusy()">
                                Add overlap review to queue
                              </button>
                            }
                          }
                          <button type="button" class="button secondary" (click)="openBlueprint(item.query)" [disabled]="vm.consolidationBlueprintLoading()">
                            {{ vm.consolidationBlueprintLoading() ? 'Rechecking evidence…' : 'Build consolidation blueprint' }}
                          </button>
                          <button type="button" class="button ghost" (click)="copySummary(item)">
                            {{ copiedQuery() === item.query ? 'Copied' : 'Copy summary' }}
                          </button>
                        </div>
                      </div>
                    }
                  </li>
                }
              </ul>
              @if (filtered().length > collapsedRows) {
                <button type="button" class="button ghost cs-more" (click)="showAll.set(!showAll())">
                  {{ showAll() ? 'Show fewer' : 'Show all ' + filtered().length }}
                </button>
              }
              } @else {
                <div class="cs-empty cs-no-match" role="status">
                  <strong>No overlaps match these filters</strong>
                  <p>Clear the filters to see all {{ s.conflicts }} reported query overlaps.</p>
                </div>
              }
              </section>
            } @else {
              <section class="cs-empty-overview" role="status">
                <div class="cs-empty-mark" aria-hidden="true">
                  <svg viewBox="0 0 32 32" focusable="false">
                    <path d="M8 16.5 13.2 22 24 10"></path>
                  </svg>
                </div>
                <div class="cs-empty-copy">
                  <p class="eyebrow">REPORT STATUS</p>
                  <h3>No competing pages found</h3>
                  <p>No query overlaps were found for this report period.</p>
                </div>
                <div class="cs-empty-context">
                  <span>Report source</span>
                  <strong>{{ r.source || 'Search Console' }}</strong>
                  @if (r.periodStart && r.periodEnd) {
                    <span>Reporting period</span>
                    <strong>{{ r.periodStart }} – {{ r.periodEnd }}</strong>
                  }
                </div>
              </section>
            }

            @if (r.pagePairs.length) {
              <div class="cs-pairs">
                <h3>Pages that keep colliding</h3>
                <p class="cs-pairs-sub">The same two pages competing across several queries are the strongest candidates to merge or separate.</p>
                <ul>
                  @for (pair of r.pagePairs; track pair.urlA + pair.urlB; let i = $index) {
                    <li class="cs-pair" [style.animation-delay.ms]="i * 40">
                      <div class="cs-pair-pages">
                        <span class="cs-pill" [attr.title]="pair.urlA">{{ shortUrl(pair.urlA) }}</span>
                        <span class="cs-link" [style.height.px]="pairThickness(pair.combinedImpressions)"></span>
                        <span class="cs-pill" [attr.title]="pair.urlB">{{ shortUrl(pair.urlB) }}</span>
                      </div>
                      <div class="cs-pair-meta">
                        <span class="cs-chip" [style.background]="verdictColor(pair.verdict)">{{ pair.verdict }}</span>
                        <span><b>{{ pair.sharedQueries | number }}</b> shared {{ pair.sharedQueries === 1 ? 'query' : 'queries' }}</span>
                        <span><b>{{ pair.combinedImpressions | number: '1.0-0' }}</b> impressions</span>
                        @if (pair.titleSimilarity !== null) { <span>{{ pair.titleSimilarity * 100 | number: '1.0-0' }}% title overlap</span> }
                      </div>
                      <p class="cs-pair-queries">{{ pair.topQueries.join(' · ') }}</p>
                    </li>
                  }
                </ul>
              </div>
            }

            <p class="cs-note">{{ r.note }}</p>
          } @else {
            <p class="cs-empty">
              {{ r.note }}
              <a routerLink="/setup">Review Search Console data</a>
            </p>
          }
        }
      </article>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .cs-card { position: relative; background: #fff; border: 1px solid #e6e9f0; border-radius: 16px; padding: 22px 24px 24px; overflow: hidden; color: #172033; box-shadow: 0 1px 2px rgba(23, 32, 51, 0.04), 0 14px 34px rgba(23, 32, 51, 0.06); }
    .cs-card::before { content: ''; position: absolute; inset: 0 0 auto 0; height: 3px; background: linear-gradient(90deg, #ff9a4d, #ff7927 45%, #4f6bed); }
    .cs-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
    .cs-head h2 { font-size: 20px; letter-spacing: -0.4px; }
    .cs-sub { margin-top: 6px; font-size: 12px; color: #748095; max-width: 600px; line-height: 1.55; }
    .cs-actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .cs-alert { color: #d64545; margin: 14px 0; font-size: 12px; }
    .cs-meta { margin-top: 12px; font-size: 11.5px; color: #8490a4; }
    .cs-empty { padding: 28px 8px; text-align: center; font-size: 12px; color: #8490a4; line-height: 1.6; }
    .cs-empty a { color: #e9671d; font-weight: 800; margin-left: 6px; text-decoration: none; }

    .cs-tiles { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; margin-top: 16px; }
    .cs-tile { position: relative; display: grid; gap: 2px; padding: 14px 14px 12px; border-radius: 14px; background: linear-gradient(180deg, #fff, #fafbfe); border: 1px solid #e6e9f0; overflow: hidden; }
    .cs-tile::after { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--tone, #97a3b7); }
    .cs-tile.tone-orange { --tone: #ff7927; }
    .cs-tile.tone-blue { --tone: #4f6bed; }
    .cs-tile.tone-teal { --tone: #12b3a6; }
    .cs-tile.tone-gold { --tone: #f5a524; }
    .cs-tile.tone-red { --tone: #e0483a; }
    .cs-tile.tone-violet { --tone: #8a63f0; }
    .cs-tile span { font-family: 'DM Mono', monospace; font-size: 9px; letter-spacing: 1px; color: #788397; text-transform: uppercase; }
    .cs-tile strong { font-size: 24px; letter-spacing: -0.8px; line-height: 1.15; }
    .cs-tile small { font-size: 10.5px; color: #8490a4; }

    .cs-overview { margin-top: 18px; }
    .cs-donut-wrap { display: flex; align-items: center; gap: 22px; flex-wrap: wrap; }
    .cs-donut { width: 150px; height: 150px; flex: none; }
    .cs-donut circle { fill: none; stroke-width: 14; }
    .cs-donut-track { stroke: #eef0f6; }
    .cs-donut-arc { animation: cs-donut 0.9s cubic-bezier(0.22, 0.8, 0.2, 1) both; }
    .cs-donut-value { font-size: 26px; font-weight: 800; fill: #172033; letter-spacing: -1px; }
    .cs-donut-label { font-size: 10px; fill: #8490a4; }
    .cs-verdicts { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; flex: 1 1 320px; }
    .cs-verdicts button { width: 100%; display: flex; align-items: center; gap: 10px; padding: 8px 10px; border: 1px solid transparent; border-radius: 10px; background: transparent; font: inherit; color: inherit; text-align: left; cursor: pointer; transition: background 0.2s ease, border-color 0.2s ease; }
    .cs-verdicts button:hover { background: #f6f7fb; }
    .cs-verdicts button.active { background: #fff5ea; border-color: #ffd2ad; }
    .cs-verdicts i { width: 12px; height: 12px; border-radius: 4px; flex: none; }
    .cs-verdicts span { flex: 1; font-size: 12px; }
    .cs-verdicts em { font-style: normal; color: #8490a4; margin-left: 4px; font-size: 11px; }
    .cs-verdicts strong { font-size: 14px; }

    .cs-toolbar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin: 22px 0 12px; }
    .cs-search input { width: 260px; max-width: 100%; padding: 9px 12px; border: 1px solid #e0e4ee; border-radius: 10px; font: inherit; font-size: 12px; background: #fafbfe; }
    .cs-seg { display: inline-flex; gap: 2px; padding: 4px; background: #eef0f6; border-radius: 12px; }
    .cs-seg button { border: 0; background: transparent; padding: 7px 12px; border-radius: 9px; font-size: 12px; font-weight: 700; color: #5b6880; cursor: pointer; transition: background 0.2s ease, box-shadow 0.2s ease; }
    .cs-seg button.active { background: #fff; color: #172033; box-shadow: 0 2px 8px rgba(23, 32, 51, 0.12); }
    .cs-clear { border: 0; background: #fff5ea; color: #a8620f; padding: 7px 12px; border-radius: 999px; font-size: 11.5px; font-weight: 700; cursor: pointer; }

    .cs-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
    .cs-row { border: 1px solid #e6e9f0; border-radius: 14px; background: linear-gradient(180deg, #fff, #fafbfe); animation: cs-in 0.45s ease both; overflow: hidden; }
    .cs-row-main { width: 100%; display: grid; grid-template-columns: 48px minmax(150px, 1.2fr) minmax(180px, 1.6fr) minmax(150px, 1fr) 16px; gap: 16px; align-items: center; padding: 14px 16px; border: 0; background: transparent; font: inherit; color: inherit; text-align: left; cursor: pointer; }
    .cs-row-main:hover { background: rgba(255, 121, 39, 0.04); }
    .cs-row-main:focus-visible { outline: 2px solid #ff7927; outline-offset: -2px; }
    .cs-ring { width: 48px; height: 48px; }
    .cs-ring circle { fill: none; stroke-width: 5; }
    .cs-ring-track { stroke: #eef0f6; }
    .cs-ring-value { stroke-linecap: round; transition: stroke-dasharray 0.8s cubic-bezier(0.22, 0.8, 0.2, 1); }
    .cs-ring text { font-size: 12px; font-weight: 800; fill: #172033; }
    .cs-query { display: grid; gap: 6px; min-width: 0; }
    .cs-query b { font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cs-chips { display: flex; gap: 6px; flex-wrap: wrap; }
    .cs-chip { font-size: 10px; font-weight: 800; padding: 2px 8px; border-radius: 999px; color: #fff; background: #97a3b7; white-space: nowrap; }
    .cs-chip.soft { color: #5b6880; background: #eef0f6; }
    .cs-chip.soft.sev-high { color: #c23d2e; background: #fdecea; }
    .cs-chip.soft.sev-medium { color: #a8620f; background: #fff1de; }
    .cs-chip.outline { color: #3f58d4; background: #ecefff; }
    .cs-chip.outline.warn { color: #a8620f; background: #fff1de; }
    .cs-share { display: grid; gap: 6px; }
    .cs-share-bar { display: flex; height: 12px; border-radius: 999px; overflow: hidden; background: #eef0f6; }
    .cs-share-bar span { display: block; height: 100%; transform-origin: left; animation: cs-grow 0.8s cubic-bezier(0.22, 0.8, 0.2, 1) both; border-right: 2px solid #fff; }
    .cs-share-bar span:last-child { border-right: 0; }
    .cs-share-legend { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 10.5px; color: #748095; }
    .cs-share-legend span { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cs-share-legend i { width: 8px; height: 8px; border-radius: 50%; flex: none; }
    .cs-metrics { display: grid; gap: 1px; font-size: 11.5px; color: #748095; }
    .cs-metrics b { color: #172033; }
    .cs-headroom { color: #14946d; font-weight: 800; }
    .cs-caret { font-size: 18px; color: #98a2b5; transition: transform 0.2s ease; }
    .cs-caret.open { transform: rotate(90deg); }

    .cs-detail { padding: 4px 18px 18px; border-top: 1px solid #f0f2f7; animation: cs-fade 0.25s ease both; }
    .cs-verdict-box { margin-top: 14px; padding: 12px 14px; border-left: 4px solid #97a3b7; border-radius: 10px; background: #f8f9fc; }
    .cs-verdict-box strong { font-size: 13px; }
    .cs-verdict-box p { margin: 4px 0 0; font-size: 12px; line-height: 1.55; color: #5b6880; }
    .cs-detail h4 { margin: 16px 0 6px; font-size: 12px; }
    .cs-factors { margin: 0; padding-left: 18px; font-size: 12px; color: #5b6880; line-height: 1.6; }
    .cs-flip { margin: 8px 0 0; font-size: 11.5px; color: #a8620f; word-break: break-all; }
    .cs-table { margin-top: 14px; overflow-x: auto; }
    .cs-table table { width: 100%; border-collapse: collapse; font-size: 12px; min-width: 560px; }
    .cs-table th { text-align: left; font-size: 9.5px; letter-spacing: 0.7px; text-transform: uppercase; color: #788397; border-bottom: 1px solid #e6e9f0; padding: 6px 8px; }
    .cs-table td { padding: 8px; border-bottom: 1px solid #f0f2f7; vertical-align: top; }
    .cs-table td a { color: #172033; text-decoration: none; font-weight: 600; word-break: break-all; }
    .cs-table td a:hover { color: #e9671d; }
    .cs-table small { display: block; margin-top: 2px; color: #8490a4; font-size: 10.5px; }
    .cs-table .num { text-align: right; white-space: nowrap; }
    .cs-dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 7px; }
    .cs-lead { margin-left: 6px; font-size: 9px; font-weight: 800; padding: 1px 6px; border-radius: 999px; background: #fff1de; color: #a8620f; }
    .cs-buttons { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-top: 14px; }
    .cs-more { margin-top: 12px; }

    .cs-pairs { margin-top: 30px; }
    .cs-pairs h3 { font-size: 15px; letter-spacing: -0.3px; }
    .cs-pairs-sub { margin: 4px 0 12px; font-size: 11.5px; color: #8490a4; }
    .cs-pairs ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
    .cs-pair { border: 1px solid #e6e9f0; border-radius: 14px; padding: 14px 16px; background: linear-gradient(180deg, #fff, #fafbfe); animation: cs-in 0.45s ease both; }
    .cs-pair-pages { display: flex; align-items: center; gap: 0; }
    .cs-pill { max-width: 38%; padding: 6px 12px; border-radius: 999px; background: #eef0f6; font-size: 11.5px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cs-link { flex: 1; min-width: 24px; max-height: 12px; border-radius: 999px; background: linear-gradient(90deg, #ff9a4d, #4f6bed); transform-origin: center; animation: cs-grow 0.8s cubic-bezier(0.22, 0.8, 0.2, 1) both; }
    .cs-pair-meta { display: flex; gap: 14px; flex-wrap: wrap; align-items: center; margin-top: 10px; font-size: 11.5px; color: #748095; }
    .cs-pair-meta b { color: #172033; }
    .cs-pair-queries { margin: 8px 0 0; font-size: 11px; color: #8490a4; }
    .cs-note { margin-top: 22px; font-size: 11.5px; color: #8490a4; line-height: 1.6; }
    .cs-skeleton { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 18px; }
    .cs-skeleton span { height: 90px; border-radius: 14px; background: linear-gradient(100deg, #eef0f6 30%, #f8f9fc 50%, #eef0f6 70%); background-size: 200% 100%; animation: cs-shimmer 1.4s linear infinite; }

    @keyframes cs-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
    @keyframes cs-fade { from { opacity: 0; } to { opacity: 1; } }
    @keyframes cs-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @keyframes cs-donut { from { stroke-dasharray: 0 290; } }
    @keyframes cs-shimmer { to { background-position: -200% 0; } }

    :host-context(.dark-surface) .cs-card, :host-context(.dark-surface) .cs-tile, :host-context(.dark-surface) .cs-row, :host-context(.dark-surface) .cs-pair { background: #172033; border-color: #273248; color: #edf2fb; }
    :host-context(.dark-surface) .cs-donut-value, :host-context(.dark-surface) .cs-ring text { fill: #edf2fb; }
    :host-context(.dark-surface) .cs-table td a { color: #edf2fb; }

    @media (max-width: 1100px) {
      .cs-tiles { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    @media (max-width: 900px) {
      .cs-row-main { grid-template-columns: 48px minmax(0, 1fr) 16px; row-gap: 12px; }
      .cs-share, .cs-metrics { grid-column: 1 / -1; }
      .cs-metrics { grid-auto-flow: column; justify-content: start; gap: 14px; }
      .cs-caret { grid-column: 3; grid-row: 1; }
    }
    @media (max-width: 600px) {
      .cs-card { padding: 18px 14px 20px; }
      .cs-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .cs-skeleton { grid-template-columns: 1fr; }
      .cs-pill { max-width: 42%; }
    }
    @media (prefers-reduced-motion: reduce) {
      .cs-row, .cs-pair, .cs-detail, .cs-donut-arc, .cs-share-bar span, .cs-link, .cs-skeleton span { animation: none; }
      .cs-ring-value, .cs-caret { transition: none; }
    }
    .cs-head { align-items: center; padding-bottom: 17px; border-bottom: 1px solid #e8ecf3; }
    .cs-head h2 { margin: 0; color: #1d2b41; font-size: 22px; letter-spacing: -0.55px; }
    .cs-sub { margin-bottom: 0; }
    .cs-actions { align-items: center; }
    .cs-meta { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; margin: 14px 0 0; }
    .cs-meta>span { display: inline-flex; align-items: center; gap: 6px; min-height: 28px; padding: 4px 9px; border: 1px solid #e6eaf1; border-radius: 999px; background: #f8fafc; color: #68768b; font-size: 10px; line-height: 1.35; }
    .cs-meta>span b { color: #34445c; font-size: 9px; font-weight: 800; text-transform: uppercase; letter-spacing: .45px; }
    .cs-meta .cs-meta-source { border-color: #ccebe1; background: #f0faf6; color: #267c61; font-weight: 700; }
    .cs-meta-source i { width: 7px; height: 7px; border-radius: 50%; background: #28b487; box-shadow: 0 0 0 3px rgba(40, 180, 135, .12); }
    .cs-meta>span.cs-meta-muted { color: #8792a4; }
    .cs-tiles { gap: 10px; margin-top: 16px; }
    .cs-tile { min-height: 82px; align-content: center; padding: 12px 12px 11px 15px; border-radius: 12px; box-shadow: 0 2px 6px rgba(23, 32, 51, .025); }
    .cs-tile span { font-size: 9.5px; letter-spacing: .75px; }
    .cs-tile strong { margin-top: 2px; font-size: 25px; }
    .cs-tile small { line-height: 1.35; }
    .cs-overview { margin-top: 18px; padding: 17px 18px; border: 1px solid #e6eaf1; border-radius: 15px; background: linear-gradient(135deg, #f8fafd 0%, #fff 70%); }
    .cs-overview-head h3, .cs-results-head h3 { margin: 0; color: #25344b; font-size: 15px; letter-spacing: -.25px; }
    .cs-overview-head .eyebrow, .cs-results-head .eyebrow { margin: 0 0 5px; color: #9a6a4e; font-size: 9px; letter-spacing: 1px; }
    .cs-overview-head>div>p:last-child, .cs-results-head>div>p:last-child { margin: 4px 0 0; color: #7d899b; font-size: 11px; line-height: 1.5; }
    .cs-donut-wrap { display: grid; grid-template-columns: 132px minmax(0, 1fr); align-items: center; gap: 18px; margin-top: 12px; }
    .cs-donut { width: 128px; height: 128px; }
    .cs-verdicts { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }
    .cs-verdicts button { min-height: 55px; padding: 9px 10px; border-color: #e9edf3; background: rgba(255, 255, 255, .84); }
    .cs-verdicts button:hover { border-color: #d7dfea; background: #fff; }
    .cs-verdicts button.active { border-color: #f3c59f; background: #fff7f0; box-shadow: 0 0 0 2px rgba(255, 121, 39, .06); }
    .cs-verdicts span { min-width: 0; font-size: 11px; }
    .cs-verdicts em { display: block; margin: 3px 0 0; font-size: 10px; }
    .cs-results { margin-top: 22px; }
    .cs-results-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
    .cs-result-count { flex: none; padding: 6px 10px; border: 1px solid #e6eaf1; border-radius: 999px; background: #f8fafc; color: #66758b; font-size: 10px; font-weight: 700; }
    .cs-toolbar { margin: 0 0 12px; padding: 10px; border: 1px solid #e8ecf3; border-radius: 12px; background: #f8fafd; }
    .cs-search { flex: 1 1 250px; min-width: 0; }
    .cs-search input { box-sizing: border-box; width: 100%; min-height: 39px; border-radius: 9px; background: #fff; }
    .cs-seg { max-width: 100%; background: #edf1f6; }
    .cs-seg button { white-space: nowrap; }
    .cs-list { gap: 8px; }
    .cs-no-match { display: grid; gap: 4px; justify-items: start; padding: 18px; border: 1px dashed #dfe5ee; border-radius: 12px; background: #fafbfd; text-align: left; }
    .cs-no-match strong { color: #34445c; font-size: 12px; }
    .cs-no-match p { margin: 0; color: #8490a4; font-size: 11px; }
    .cs-empty-overview { display: grid; grid-template-columns: 52px minmax(0, 1fr) minmax(210px, .75fr); align-items: center; gap: 16px; margin-top: 18px; padding: 20px; border: 1px solid #dfece7; border-radius: 15px; background: radial-gradient(ellipse at 0% 50%, rgba(35, 162, 119, .06), transparent 42%), linear-gradient(120deg, #f8fcfa, #fff 72%); }
    .cs-empty-mark { display: grid; width: 48px; height: 48px; place-items: center; border: 1px solid #cfe9de; border-radius: 15px; background: #eef9f4; color: #258d69; }
    .cs-empty-mark svg { width: 25px; height: 25px; fill: none; stroke: currentColor; stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
    .cs-empty-copy .eyebrow { margin: 0 0 5px; color: #388365; font-size: 9px; letter-spacing: 1px; }
    .cs-empty-copy h3 { margin: 0; color: #253b35; font-size: 15px; letter-spacing: -.2px; }
    .cs-empty-copy p:last-child { margin: 5px 0 0; color: #70877e; font-size: 11px; line-height: 1.5; }
    .cs-empty-context { display: grid; grid-template-columns: 1fr; gap: 3px; padding: 11px 13px; border: 1px solid #e3eee9; border-radius: 10px; background: rgba(255, 255, 255, .72); }
    .cs-empty-context span { color: #819187; font-size: 9px; font-weight: 700; letter-spacing: .5px; text-transform: uppercase; }
    .cs-empty-context strong { margin-bottom: 5px; color: #42584f; font-size: 10px; overflow-wrap: anywhere; }
    .cs-empty-context strong:last-child { margin-bottom: 0; }
    .cs-pairs { margin-top: 24px; padding-top: 20px; border-top: 1px solid #e8ecf3; }
    .cs-pairs h3 { margin: 0; color: #25344b; }
    .cs-pairs-sub { line-height: 1.55; }
    .cs-note { margin-top: 18px; padding: 11px 13px; border: 1px solid #e8ecf3; border-radius: 10px; background: #f8fafd; }
    :host-context(.dark-surface) .cs-head { border-color: #2b384d; }
    :host-context(.dark-surface) .cs-head h2, :host-context(.dark-surface) .cs-overview-head h3, :host-context(.dark-surface) .cs-results-head h3, :host-context(.dark-surface) .cs-pairs h3 { color: #edf2fb; }
    :host-context(.dark-surface) .cs-meta>span, :host-context(.dark-surface) .cs-result-count, :host-context(.dark-surface) .cs-toolbar, :host-context(.dark-surface) .cs-no-match, :host-context(.dark-surface) .cs-note { border-color: #2b384d; background: #111827; color: #aab4c5; }
    :host-context(.dark-surface) .cs-meta>span b, :host-context(.dark-surface) .cs-no-match strong { color: #d8e1ee; }
    :host-context(.dark-surface) .cs-meta .cs-meta-source { border-color: #285348; background: #172f2a; color: #a8e0cb; }
    :host-context(.dark-surface) .cs-overview, :host-context(.dark-surface) .cs-empty-overview { border-color: #2b384d; background: linear-gradient(135deg, #172033, #151f31); }
    :host-context(.dark-surface) .cs-verdicts button, :host-context(.dark-surface) .cs-empty-context { border-color: #2b384d; background: #111827; color: #edf2fb; }
    :host-context(.dark-surface) .cs-verdicts button.active { border-color: #9a5c39; background: #332b2a; }
    :host-context(.dark-surface) .cs-empty-mark { border-color: #285348; background: #172f2a; color: #8dd5b7; }
    :host-context(.dark-surface) .cs-empty-copy h3, :host-context(.dark-surface) .cs-empty-context strong { color: #d8e1ee; }
    :host-context(.dark-surface) .cs-empty-copy p:last-child, :host-context(.dark-surface) .cs-empty-context span { color: #aab4c5; }
    :host-context(.dark-surface) .cs-pairs { border-color: #2b384d; }
    @media (max-width: 900px) {
      .cs-donut-wrap { grid-template-columns: 112px minmax(0, 1fr); gap: 12px; }
      .cs-donut { width: 110px; height: 110px; }
      .cs-verdicts { grid-template-columns: 1fr; }
    }
    @media (max-width: 600px) {
      .cs-head { align-items: flex-start; }
      .cs-actions { width: 100%; }
      .cs-actions .button { flex: 1; }
      .cs-meta { align-items: flex-start; }
      .cs-tiles { gap: 8px; }
      .cs-tile { min-height: 76px; padding: 10px 9px 9px 12px; }
      .cs-tile strong { font-size: 21px; }
      .cs-donut-wrap { grid-template-columns: 1fr; justify-items: center; }
      .cs-verdicts { width: 100%; }
      .cs-results-head { align-items: flex-start; flex-direction: column; }
      .cs-seg { width: 100%; justify-content: space-between; }
      .cs-seg button { flex: 1; padding-inline: 8px; font-size: 10px; }
      .cs-empty-overview { grid-template-columns: 44px minmax(0, 1fr); gap: 12px; padding: 15px; }
      .cs-empty-mark { width: 42px; height: 42px; }
      .cs-empty-context { grid-column: 1 / -1; }
    }
  `]
})
export class CannibalizationStudioComponent implements OnInit {
  @Input({ required: true }) vm!: WorkspaceComponent;

  private readonly service = inject(CannibalizationInsightsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly report = signal<CannibalizationInsights | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly verdictFilter = signal<string>('All');
  readonly search = signal('');
  readonly sort = signal<SortKey>('severity');
  readonly showAll = signal(false);
  readonly copiedQuery = signal<string | null>(null);
  private readonly open = signal<ReadonlySet<string>>(new Set<string>());

  readonly collapsedRows = COLLAPSED_ROWS;
  readonly verdictColor = verdictColor;
  readonly shortUrl = shortPath;

  readonly verdictRows = computed(() => {
    const counts = new Map((this.report()?.verdicts ?? []).map(item => [item.verdict, item.count] as const));
    return VERDICTS
      .map(info => ({ ...info, count: counts.get(info.key) ?? 0 }))
      .filter(info => info.count > 0);
  });

  readonly donut = computed<DonutSegment[]>(() => {
    const rows = this.verdictRows();
    const total = rows.reduce((sum, row) => sum + row.count, 0);
    if (total === 0) {
      return [];
    }

    let offset = 0;
    return rows.map(row => {
      const length = (row.count / total) * DONUT_CIRCUMFERENCE;
      const segment: DonutSegment = {
        verdict: row.key,
        count: row.count,
        color: row.color,
        dash: `${Math.max(0, length - 2).toFixed(1)} ${DONUT_CIRCUMFERENCE.toFixed(1)}`,
        offset
      };
      offset += length;
      return segment;
    });
  });

  readonly donutLabel = computed(() =>
    'Overlaps by verdict: ' + this.verdictRows().map(row => `${row.count} ${row.key}`).join(', ') + '.'
  );

  readonly filtered = computed<CannibalizationConflict[]>(() => {
    const report = this.report();
    if (!report) {
      return [];
    }

    const verdict = this.verdictFilter();
    const term = this.search().trim().toLowerCase();
    const sort = this.sort();
    return report.conflicts
      .filter(item => verdict === 'All' || item.verdict === verdict)
      .filter(item =>
        term === '' ||
        item.query.toLowerCase().includes(term) ||
        item.pages.some(page => page.url.toLowerCase().includes(term)))
      .sort((a, b) =>
        sort === 'impressions' ? b.totalImpressions - a.totalImpressions
          : sort === 'headroom' ? b.clickHeadroom - a.clickHeadroom
          : b.severityScore - a.severityScore || b.totalImpressions - a.totalImpressions);
  });

  readonly visible = computed(() => {
    const rows = this.filtered();
    return this.showAll() ? rows : rows.slice(0, COLLAPSED_ROWS);
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.insights()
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

  toggleVerdict(verdict: string): void {
    this.verdictFilter.set(this.verdictFilter() === verdict ? 'All' : verdict);
    this.showAll.set(false);
  }

  onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    this.showAll.set(false);
  }

  setSort(sort: SortKey): void {
    this.sort.set(sort);
  }

  isOpen(query: string): boolean {
    return this.open().has(query);
  }

  toggle(query: string): void {
    this.open.update(current => {
      const next = new Set(current);
      if (next.has(query)) {
        next.delete(query);
      } else {
        next.add(query);
      }

      return next;
    });
  }

  severityColor(severity: string): string {
    return severity === 'High' ? '#e0483a' : severity === 'Medium' ? '#f5a524' : '#7d93b8';
  }

  ringDash(score: number): string {
    const circumference = 2 * Math.PI * 18;
    return `${(Math.min(100, Math.max(0, score)) / 100 * circumference).toFixed(1)} ${circumference.toFixed(1)}`;
  }

  pageColor(index: number): string {
    return PAGE_COLORS[index % PAGE_COLORS.length];
  }

  segments(item: CannibalizationConflict): PageSegment[] {
    const segments = item.pages.map((page, index) => ({
      url: page.url,
      label: shortPath(page.url),
      color: this.pageColor(index),
      share: page.impressionShare,
      isLead: page.isLead
    }));
    const covered = segments.reduce((sum, segment) => sum + segment.share, 0);
    if (covered < 0.995) {
      segments.push({ url: 'other', label: 'Other pages', color: '#dde1ec', share: 1 - covered, isLead: false });
    }

    return segments;
  }

  shareLabel(item: CannibalizationConflict): string {
    return `${item.query}: ` + item.pages
      .map(page => `${shortPath(page.url)} ${Math.round(page.impressionShare * 100)}% of impressions`)
      .join(', ');
  }

  pairThickness(impressions: number): number {
    const max = Math.max(1, ...(this.report()?.pagePairs.map(pair => pair.combinedImpressions) ?? [1]));
    return Math.max(3, Math.round((impressions / max) * 12));
  }

  /** The matching overlap recommendation from the existing analysis, used for queueing. */
  candidateFor(query: string): { id: number } | undefined {
    const wanted = query.trim().toLowerCase();
    return this.vm.seoAnalysis()?.cannibalization
      .find(candidate => candidate.query.trim().toLowerCase() === wanted);
  }

  openBlueprint(query: string): void {
    this.vm.loadConsolidationBlueprint(query);
    setTimeout(() => {
      document
        .querySelector('.consolidation-blueprint, .consolidation-blueprint-loading, .consolidation-blueprint-error')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 700);
  }

  async copySummary(item: CannibalizationConflict): Promise<void> {
    const lines = [
      `Cannibalization: "${item.query}"`,
      `Verdict: ${item.verdict} (${item.severity} severity, score ${item.severityScore}/100)`,
      item.verdictReason,
      ...item.pages.map(page =>
        `- ${page.url}: position ${page.position.toFixed(1)}, ${Math.round(page.impressions).toLocaleString()} impressions (${Math.round(page.impressionShare * 100)}%), ${Math.round(page.clicks).toLocaleString()} clicks`)
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      this.copiedQuery.set(item.query);
      setTimeout(() => this.copiedQuery.set(null), 1800);
    } catch {
      this.copiedQuery.set(null);
    }
  }

  exportCsv(): void {
    const rows = this.filtered();
    if (rows.length === 0) {
      return;
    }

    const lines: string[][] = [[
      'Query', 'Severity', 'Severity score', 'Verdict', 'Total impressions', 'Total clicks',
      'Best position', 'Click headroom', 'Lead page', 'Second page', 'Lead changed', 'New overlap', 'Reason'
    ]];
    for (const item of rows) {
      lines.push([
        item.query,
        item.severity,
        String(item.severityScore),
        item.verdict,
        String(Math.round(item.totalImpressions)),
        String(Math.round(item.totalClicks)),
        item.bestPosition.toFixed(1),
        String(Math.round(item.clickHeadroom)),
        item.pages[0]?.url ?? '',
        item.pages[1]?.url ?? '',
        item.leadChanged ? 'Yes' : 'No',
        item.newConflict ? 'Yes' : 'No',
        item.verdictReason
      ]);
    }

    const csv = lines.map(line => line.map(cell => this.csvCell(cell)).join(',')).join('\r\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cannibalization-overlaps.csv';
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
      return 'Cannibalization insights are not included in your current plan.';
    }

    return 'Cannibalization insights could not be loaded. Try again in a moment.';
  }
}
