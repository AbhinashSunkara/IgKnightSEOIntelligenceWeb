import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, Input, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import type { WorkspaceComponent } from '../../workspace.component';
import {
  OpportunityPlan,
  OpportunityPlanItem,
  OpportunityPlanService
} from '../../../opportunity-plan.service';

type SortKey = 'score' | 'upside' | 'impressions';
type QuadrantFilter = 'All' | OpportunityPlanItem['quadrant'];
type Status = 'open' | 'done' | 'ignored';
type VmOpportunity = ReturnType<WorkspaceComponent['opportunities']>[number];

interface PlanRow {
  item: OpportunityPlanItem;
  uid: number;
  key: string;
  status: Status;
  color: string;
}

interface MatrixPoint {
  uid: number;
  x: number;
  y: number;
  r: number;
  color: string;
  query: string;
  title: string;
}

interface Matrix {
  w: number;
  h: number;
  padL: number;
  padR: number;
  padT: number;
  padB: number;
  points: MatrixPoint[];
  columns: { x: number; width: number; label: string }[];
  thresholdY: number;
  yTicks: { y: number; label: string }[];
}

const TYPE_COLORS: Record<string, string> = {
  'CTR gap': '#ff7927',
  'Top-3 push': '#4f6bed',
  'Page-two lift': '#8a63f0',
  Recover: '#e0483a',
  Rising: '#12b3a6',
  Defend: '#97a3b7'
};
const TYPE_HINTS: Record<string, string> = {
  'CTR gap': 'Ranks well but under-clicked',
  'Top-3 push': 'Positions 4 to 10',
  'Page-two lift': 'Positions 11 to 20',
  Recover: 'Losing visibility',
  Rising: 'Gaining momentum',
  Defend: 'Top 3 and slipping'
};
const QUADRANTS: QuadrantFilter[] = ['All', 'Quick win', 'Big bet', 'Fill-in', 'Later'];
const EFFORT_COLUMNS = ['Low', 'Medium', 'High'];
const PAGE_SIZE = 10;
const compactFormatter = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

function typeColor(type: string): string {
  return TYPE_COLORS[type] ?? '#97a3b7';
}

/** A stable value between 0 and 1 for a query, so bubbles keep their place between renders. */
function jitter(text: string): number {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }

  return (hash % 1000) / 1000;
}

function shortPath(url: string | null): string {
  if (!url) {
    return 'Ranking URL unknown';
  }

  try {
    const parsed = new URL(url);
    const path = `${parsed.pathname}${parsed.search}`;
    return path === '/' ? parsed.hostname : path;
  } catch {
    return url;
  }
}

@Component({
  selector: 'app-opportunity-studio',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink],
  template: `
    <section class="page os">
      <article class="os-card">
        <header class="os-head">
          <div>
            <p class="eyebrow">OPPORTUNITY STUDIO</p>
            <h2>Where to act first</h2>
            <p class="os-sub">
              Observed Search Console queries ranked by estimated click upside and effort, so the quick wins rise to the top.
            </p>
          </div>
          <div class="os-actions">
            <button type="button" class="button ghost" (click)="exportCsv()" [disabled]="!rows().length">Export plan</button>
            <button type="button" class="button ghost" (click)="load()" [disabled]="loading()">{{ loading() ? 'Loading…' : 'Refresh' }}</button>
          </div>
        </header>

        @if (loading() && !plan()) {
          <div class="os-skeleton" aria-busy="true" aria-live="polite"><span></span><span></span><span></span></div>
        }

        @if (error()) {
          <p class="os-alert" role="alert">{{ error() }}</p>
        }

        @if (plan(); as p) {
          @if (p.hasData && p.summary; as s) {
            <p class="os-meta">
              {{ p.source }}
              @if (p.periodStart && p.periodEnd) { · {{ p.periodStart }} to {{ p.periodEnd }} }
              @if (p.importedAt) { · imported {{ p.importedAt | date: 'medium' }} }
              @if (!p.hasComparison) { · no earlier report to compare }
            </p>

            <div class="os-tiles">
              <div class="os-tile tone-orange"><span>Opportunities</span><strong>{{ s.opportunities | number }}</strong><small>ranked by priority</small></div>
              <div class="os-tile tone-teal"><span>Est. click upside</span><strong>+{{ s.clickUpside | number: '1.0-0' }}</strong><small>illustrative, not a forecast</small></div>
              <div class="os-tile tone-green"><span>Quick wins</span><strong>{{ s.quickWins | number }}</strong><small>high impact, lower effort</small></div>
              <div class="os-tile tone-blue"><span>Big bets</span><strong>{{ s.bigBets | number }}</strong><small>high impact, high effort</small></div>
              <div class="os-tile tone-red"><span>To recover</span><strong>{{ p.hasComparison ? (s.recoveries | number) : '—' }}</strong><small>losing visibility</small></div>
              <div class="os-tile tone-violet"><span>Rising</span><strong>{{ p.hasComparison ? (s.rising | number) : '—' }}</strong><small>gaining momentum</small></div>
            </div>

            <div class="os-week">
              <div class="os-week-head">
                <div>
                  <h3>This week’s plan</h3>
                  <p>The best quick wins you haven’t finished yet.</p>
                </div>
                @if (weekUpside() > 0) { <span class="os-week-total">+{{ weekUpside() | number: '1.0-0' }} clicks potential</span> }
              </div>
              @if (weekPlan().length) {
                <ol class="os-week-list">
                  @for (row of weekPlan(); track row.uid) {
                    <li>
                      <label>
                        <input type="checkbox" [checked]="false" (change)="setStatus(row, 'done')" [attr.aria-label]="'Mark ' + row.item.query + ' as done'">
                        <span>
                          <b>{{ row.item.query }}</b>
                          <em [style.background]="row.color">{{ row.item.type }}</em>
                          <small>{{ row.item.actions[0] }}</small>
                        </span>
                      </label>
                      <strong>+{{ row.item.clickUpside | number: '1.0-0' }}</strong>
                    </li>
                  }
                </ol>
              } @else {
                <p class="os-muted">No open quick wins right now. Check the matrix below for bigger bets.</p>
              }
            </div>

            @if (matrix(); as m) {
              <div class="os-matrix-wrap">
                <h3>Impact and effort</h3>
                <p class="os-muted">Higher means more estimated clicks. Further left means less effort. Bubble size shows impressions.</p>
                <div class="os-chart-wrap">
                  <svg class="os-matrix" [attr.viewBox]="'0 0 ' + m.w + ' ' + m.h" role="img"
                    aria-label="Bubble chart of opportunities by effort and estimated click upside">
                    @for (column of m.columns; track column.label; let i = $index) {
                      <rect class="os-col" [class.alt]="i % 2 === 1" [attr.x]="column.x" [attr.y]="m.padT" [attr.width]="column.width" [attr.height]="m.h - m.padT - m.padB"></rect>
                      <text class="os-axis" [attr.x]="column.x + column.width / 2" [attr.y]="m.h - 16" text-anchor="middle">{{ column.label }}</text>
                    }
                    @for (tick of m.yTicks; track tick.label) {
                      <line class="os-grid" [attr.x1]="m.padL" [attr.x2]="m.w - m.padR" [attr.y1]="tick.y" [attr.y2]="tick.y"></line>
                      <text class="os-axis" [attr.x]="m.padL - 8" [attr.y]="tick.y + 3.5" text-anchor="end">{{ tick.label }}</text>
                    }
                    <line class="os-threshold" [attr.x1]="m.padL" [attr.x2]="m.w - m.padR" [attr.y1]="m.thresholdY" [attr.y2]="m.thresholdY"></line>
                    <text class="os-quad good" [attr.x]="m.padL + 10" [attr.y]="m.padT + 16">QUICK WINS</text>
                    <text class="os-quad blue" [attr.x]="m.w - m.padR - 10" [attr.y]="m.padT + 16" text-anchor="end">BIG BETS</text>
                    <text class="os-quad gold" [attr.x]="m.padL + 10" [attr.y]="m.h - m.padB - 10">FILL-INS</text>
                    @for (point of m.points; track point.uid; let i = $index) {
                      <circle class="os-bubble" [attr.cx]="point.x" [attr.cy]="point.y" [attr.r]="point.r" [attr.fill]="point.color"
                        [style.animation-delay.ms]="i * 14" tabindex="0" role="button" [attr.aria-label]="point.title"
                        (pointerenter)="hoverUid.set(point.uid)" (pointerleave)="hoverUid.set(null)"
                        (focus)="hoverUid.set(point.uid)" (blur)="hoverUid.set(null)"
                        (click)="select(point.uid)" (keydown.enter)="select(point.uid)"></circle>
                    }
                  </svg>
                  @if (hoverPoint(); as h) {
                    <div class="os-tooltip" [style.left.%]="h.x / m.w * 100" [style.top.%]="h.y / m.h * 100" role="status">{{ h.title }}</div>
                  }
                </div>
              </div>
            }

            <div class="os-toolbar">
              <div class="os-types" role="group" aria-label="Filter by opportunity type">
                <button type="button" [class.active]="typeFilter() === 'All'" (click)="setType('All')">All <span>{{ p.items.length }}</span></button>
                @for (type of p.types; track type.type) {
                  <button type="button" [class.active]="typeFilter() === type.type" (click)="setType(type.type)">
                    <i [style.background]="color(type.type)"></i>{{ type.type }} <span>{{ type.count }}</span>
                  </button>
                }
              </div>
              <div class="os-controls">
                <input type="search" placeholder="Search a query or URL" [value]="search()" (input)="onSearch($event)" aria-label="Search opportunities">
                <select [value]="quadrantFilter()" (change)="onQuadrant($event)" aria-label="Filter by quadrant">
                  @for (quadrant of quadrants; track quadrant) {
                    <option [value]="quadrant">{{ quadrant === 'All' ? 'All quadrants' : quadrant + 's' }}</option>
                  }
                </select>
                <select [value]="sort()" (change)="onSort($event)" aria-label="Sort opportunities">
                  <option value="score">Sort: priority</option>
                  <option value="upside">Sort: click upside</option>
                  <option value="impressions">Sort: impressions</option>
                </select>
                <label class="os-check"><input type="checkbox" [checked]="showHidden()" (change)="onShowHidden($event)"> Show done and ignored</label>
              </div>
            </div>

            @if (filtered().length) {
              <ul class="os-list">
                @for (row of visible(); track row.uid; let i = $index) {
                  <li class="os-row" [attr.id]="'os-row-' + row.uid" [class.selected]="selectedUid() === row.uid" [class.dim]="row.status !== 'open'"
                    [style.animation-delay.ms]="i * 28">
                    <button type="button" class="os-row-main" [attr.aria-expanded]="isOpen(row.uid)" (click)="toggle(row.uid)">
                      <span class="os-score" [style.--score-color]="row.color">{{ row.item.score }}</span>
                      <span class="os-query">
                        <b>{{ row.item.query }}</b>
                        <span class="os-chips">
                          <span class="os-chip" [style.background]="row.color">{{ row.item.type }}</span>
                          <span [class]="'os-chip soft quad-' + quadClass(row.item.quadrant)">{{ row.item.quadrant }}</span>
                          <span class="os-chip soft">{{ row.item.effort }} effort</span>
                          @if (row.item.hasOverlap) { <span class="os-chip outline warn">Overlap</span> }
                          @if (row.status !== 'open') { <span class="os-chip outline">{{ row.status === 'done' ? 'Done' : 'Ignored' }}</span> }
                        </span>
                      </span>
                      <span class="os-nums">
                        <span>pos. <b>{{ row.item.position | number: '1.1-1' }}</b></span>
                        <span>CTR <b>{{ row.item.ctr | number: '1.1-2' }}%</b></span>
                        <span><b>{{ row.item.impressions | number: '1.0-0' }}</b> impr.</span>
                      </span>
                      <span class="os-upside">
                        @if (row.item.clickUpside > 0) { <b>+{{ row.item.clickUpside | number: '1.0-0' }}</b><small>clicks</small> }
                        @else { <small>momentum</small> }
                        @if (row.item.trend && row.item.trend.impressionsChangePercent !== null) {
                          <small [class.up]="row.item.trend.impressionsChangePercent >= 0" [class.down]="row.item.trend.impressionsChangePercent < 0">
                            {{ row.item.trend.impressionsChangePercent >= 0 ? '▲' : '▼' }} {{ abs(row.item.trend.impressionsChangePercent) | number: '1.0-0' }}%
                          </small>
                        }
                      </span>
                      <span class="os-caret" [class.open]="isOpen(row.uid)" aria-hidden="true">›</span>
                    </button>

                    @if (isOpen(row.uid)) {
                      <div class="os-detail">
                        <p class="os-why"><b>Effort: {{ row.item.effort }}.</b> {{ row.item.effortReason }}</p>
                        <h4>Suggested actions</h4>
                        <ul class="os-actions-list">
                          @for (action of row.item.actions; track action) { <li>{{ action }}</li> }
                        </ul>
                        @if (row.item.trend; as t) {
                          <p class="os-trend">
                            Previous report: position {{ t.previousPosition | number: '1.1-1' }}, {{ t.previousImpressions | number: '1.0-0' }} impressions.
                            @if (t.positionChange !== 0) { {{ t.positionChange > 0 ? 'Improved' : 'Slipped' }} by {{ abs(t.positionChange) | number: '1.1-1' }} places. }
                          </p>
                        }
                        <p class="os-page">
                          Page: <span>{{ shortUrl(row.item.pageUrl) }}</span>
                          @if (row.item.pageCount > 1) { · {{ row.item.pageCount }} pages rank for this query }
                          · {{ row.item.confidence }} confidence
                        </p>
                        @if (row.item.hasOverlap) {
                          <p class="os-overlap">More than one page competes for this query. <a routerLink="/cannibalization">Review cannibalization</a></p>
                        }
                        <div class="os-buttons">
                          @if (vmMatch(row.item); as match) {
                            <button type="button" class="button secondary" (click)="vm.prepareOpportunityBrief(match)">Review page</button>
                          }
                          @if (row.status === 'open') {
                            <button type="button" class="button ghost" (click)="setStatus(row, 'done')">Mark done</button>
                            <button type="button" class="button ghost" (click)="setStatus(row, 'ignored')">Ignore</button>
                          } @else {
                            <button type="button" class="button ghost" (click)="setStatus(row, 'open')">Restore</button>
                          }
                          <button type="button" class="button ghost" (click)="copyPlan(row)">{{ copiedUid() === row.uid ? 'Copied' : 'Copy plan' }}</button>
                        </div>
                      </div>
                    }
                  </li>
                }
              </ul>
              @if (pageCount() > 1) {
                <div class="os-pagination">
                  <span aria-live="polite">
                    Showing {{ firstVisibleRecord() }}–{{ lastVisibleRecord() }} of {{ filtered().length }} opportunities
                  </span>
                  <div class="os-pagination-controls" role="group" aria-label="Opportunity pages">
                    <button type="button" class="button ghost" (click)="previousPage()" [disabled]="currentPage() === 0">
                      Previous
                    </button>
                    <strong>Page {{ currentPage() + 1 }} of {{ pageCount() }}</strong>
                    <button type="button" class="button ghost" (click)="nextPage()" [disabled]="currentPage() + 1 >= pageCount()">
                      Next
                    </button>
                  </div>
                </div>
              }
            } @else {
              <p class="os-empty">No opportunities match the current filters.</p>
            }

            <p class="os-note">{{ p.note }}</p>
          } @else {
            <p class="os-empty">
              {{ p.note }}
              <a routerLink="/setup">Review Search Console data</a>
            </p>
          }
        }
      </article>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .os-card { position: relative; background: #fff; border: 1px solid #e6e9f0; border-radius: 16px; padding: 22px 24px 24px; overflow: hidden; color: #172033; box-shadow: 0 1px 2px rgba(23, 32, 51, 0.04), 0 14px 34px rgba(23, 32, 51, 0.06); }
    .os-card::before { content: ''; position: absolute; inset: 0 0 auto 0; height: 3px; background: linear-gradient(90deg, #ff9a4d, #ff7927 45%, #4f6bed); }
    .os-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
    .os-head h2 { font-size: 20px; letter-spacing: -0.4px; }
    .os-sub { margin-top: 6px; font-size: 12px; color: #748095; max-width: 620px; line-height: 1.55; }
    .os-actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .os-alert { color: #d64545; margin: 14px 0; font-size: 12px; }
    .os-meta { margin-top: 12px; font-size: 11.5px; color: #8490a4; }
    .os-muted { font-size: 11.5px; color: #8490a4; }
    .os-empty { padding: 28px 8px; text-align: center; font-size: 12px; color: #8490a4; line-height: 1.6; }
    .os-empty a { color: #e9671d; font-weight: 800; margin-left: 6px; text-decoration: none; }

    .os-tiles { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; margin-top: 16px; }
    .os-tile { position: relative; display: grid; gap: 2px; padding: 14px 14px 12px; border-radius: 14px; background: linear-gradient(180deg, #fff, #fafbfe); border: 1px solid #e6e9f0; overflow: hidden; }
    .os-tile::after { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--tone, #97a3b7); }
    .os-tile.tone-orange { --tone: #ff7927; }
    .os-tile.tone-teal { --tone: #12b3a6; }
    .os-tile.tone-green { --tone: #14a77d; }
    .os-tile.tone-blue { --tone: #4f6bed; }
    .os-tile.tone-red { --tone: #e0483a; }
    .os-tile.tone-violet { --tone: #8a63f0; }
    .os-tile span { font-family: 'DM Mono', monospace; font-size: 9px; letter-spacing: 1px; color: #788397; text-transform: uppercase; }
    .os-tile strong { font-size: 24px; letter-spacing: -0.8px; line-height: 1.15; }
    .os-tile small { font-size: 10.5px; color: #8490a4; }

    .os-week { margin-top: 20px; padding: 16px 18px; border-radius: 14px; background: linear-gradient(100deg, #fff7ef, #f5f6ff); border: 1px solid #ffe0c6; }
    .os-week-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
    .os-week-head h3 { font-size: 15px; letter-spacing: -0.3px; }
    .os-week-head p { margin-top: 3px; font-size: 11.5px; color: #8a6a4a; }
    .os-week-total { font-size: 11.5px; font-weight: 800; color: #14946d; background: #e9f8f2; padding: 4px 10px; border-radius: 999px; }
    .os-week-list { list-style: none; padding: 0; margin: 12px 0 0; display: grid; gap: 8px; }
    .os-week-list li { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 12px; border-radius: 12px; background: #fff; border: 1px solid #f0e6dc; }
    .os-week-list label { display: flex; align-items: flex-start; gap: 10px; cursor: pointer; flex: 1; min-width: 0; }
    .os-week-list input { margin-top: 3px; width: 16px; height: 16px; accent-color: #ff7927; }
    .os-week-list label > span { display: grid; gap: 3px; min-width: 0; }
    .os-week-list b { font-size: 12.5px; }
    .os-week-list em { justify-self: start; font-style: normal; font-size: 9.5px; font-weight: 800; color: #fff; padding: 1px 8px; border-radius: 999px; }
    .os-week-list small { font-size: 11px; color: #748095; line-height: 1.45; }
    .os-week-list strong { color: #14946d; font-size: 13px; white-space: nowrap; }

    .os-matrix-wrap { margin-top: 24px; }
    .os-matrix-wrap h3 { font-size: 15px; letter-spacing: -0.3px; }
    .os-chart-wrap { position: relative; margin-top: 8px; }
    .os-matrix { width: 100%; max-width: 760px; height: auto; display: block; overflow: visible; }
    .os-col { fill: rgba(79, 107, 237, 0.035); }
    .os-col.alt { fill: rgba(255, 121, 39, 0.035); }
    .os-grid { stroke: #edf0f5; stroke-width: 1; }
    .os-axis { font-family: 'DM Mono', monospace; font-size: 10px; fill: #98a2b5; }
    .os-threshold { stroke: #9aa6b8; stroke-width: 1.5; stroke-dasharray: 5 5; }
    .os-quad { font-family: 'DM Mono', monospace; font-size: 9.5px; letter-spacing: 1.2px; font-weight: 700; }
    .os-quad.good { fill: #14a77d; }
    .os-quad.blue { fill: #4f6bed; }
    .os-quad.gold { fill: #c98a00; }
    .os-bubble { fill-opacity: 0.82; stroke: #fff; stroke-width: 2; cursor: pointer; outline: none; transform-box: fill-box; transform-origin: center; animation: os-pop 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) both; transition: fill-opacity 0.2s ease, filter 0.2s ease; }
    .os-bubble:hover, .os-bubble:focus-visible { fill-opacity: 1; stroke: #172033; filter: drop-shadow(0 6px 10px rgba(23, 32, 51, 0.3)); }
    .os-tooltip { position: absolute; transform: translate(-50%, calc(-100% - 14px)); max-width: 260px; padding: 8px 11px; border-radius: 10px; background: rgba(17, 24, 39, 0.94); color: #f3f6fb; font-size: 11px; line-height: 1.45; pointer-events: none; z-index: 2; }

    .os-toolbar { display: grid; gap: 12px; margin: 24px 0 12px; }
    .os-types { display: flex; flex-wrap: wrap; gap: 6px; }
    .os-types button { display: inline-flex; align-items: center; gap: 7px; border: 1px solid #e6e9f0; background: #fff; padding: 6px 12px; border-radius: 999px; font: inherit; font-size: 11.5px; font-weight: 700; color: #5b6880; cursor: pointer; transition: background 0.2s ease, border-color 0.2s ease; }
    .os-types button i { width: 9px; height: 9px; border-radius: 50%; }
    .os-types button span { font-size: 10px; background: #eef0f6; border-radius: 999px; padding: 1px 7px; }
    .os-types button.active { background: #fff5ea; border-color: #ffd2ad; color: #172033; }
    .os-controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .os-controls input[type='search'] { width: 240px; max-width: 100%; padding: 8px 12px; border: 1px solid #e0e4ee; border-radius: 10px; font: inherit; font-size: 12px; background: #fafbfe; }
    .os-controls select { padding: 8px 10px; border: 1px solid #e0e4ee; border-radius: 10px; font: inherit; font-size: 12px; background: #fafbfe; }
    .os-check { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; color: #5b6880; cursor: pointer; }

    .os-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
    .os-row { border: 1px solid #e6e9f0; border-radius: 14px; background: linear-gradient(180deg, #fff, #fafbfe); animation: os-in 0.4s ease both; overflow: hidden; transition: box-shadow 0.25s ease, border-color 0.25s ease; }
    .os-row.selected { border-color: #ff7927; box-shadow: 0 0 0 3px rgba(255, 121, 39, 0.16); }
    .os-row.dim { opacity: 0.62; }
    .os-row-main { width: 100%; display: grid; grid-template-columns: 46px minmax(160px, 1.6fr) minmax(150px, 1fr) 90px 16px; gap: 16px; align-items: center; padding: 14px 16px; border: 0; background: transparent; font: inherit; color: inherit; text-align: left; cursor: pointer; }
    .os-row-main:hover { background: rgba(255, 121, 39, 0.04); }
    .os-row-main:focus-visible { outline: 2px solid #ff7927; outline-offset: -2px; }
    .os-score { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 50%; font-size: 14px; font-weight: 800; color: #172033; background: color-mix(in srgb, var(--score-color, #97a3b7) 16%, #fff); box-shadow: inset 0 0 0 3px var(--score-color, #97a3b7); }
    .os-query { display: grid; gap: 6px; min-width: 0; }
    .os-query b { font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .os-chips { display: flex; gap: 6px; flex-wrap: wrap; }
    .os-chip { font-size: 10px; font-weight: 800; padding: 2px 8px; border-radius: 999px; color: #fff; background: #97a3b7; white-space: nowrap; }
    .os-chip.soft { color: #5b6880; background: #eef0f6; }
    .os-chip.soft.quad-quick { color: #14946d; background: #e9f8f2; }
    .os-chip.soft.quad-big { color: #3f58d4; background: #ecefff; }
    .os-chip.soft.quad-fill { color: #a8620f; background: #fff1de; }
    .os-chip.outline { color: #5b6880; background: #fff; box-shadow: inset 0 0 0 1px #dde1ec; }
    .os-chip.outline.warn { color: #a8620f; background: #fff1de; box-shadow: none; }
    .os-nums { display: grid; gap: 1px; font-size: 11.5px; color: #748095; }
    .os-nums b { color: #172033; }
    .os-upside { display: grid; gap: 1px; justify-items: end; text-align: right; }
    .os-upside b { font-size: 15px; color: #14946d; }
    .os-upside small { font-size: 10px; color: #8490a4; }
    .os-upside small.up { color: #14946d; font-weight: 800; }
    .os-upside small.down { color: #c23d2e; font-weight: 800; }
    .os-caret { font-size: 18px; color: #98a2b5; transition: transform 0.2s ease; }
    .os-caret.open { transform: rotate(90deg); }

    .os-detail { padding: 4px 18px 18px; border-top: 1px solid #f0f2f7; animation: os-fade 0.25s ease both; }
    .os-why { margin: 14px 0 0; font-size: 12px; color: #5b6880; line-height: 1.55; }
    .os-detail h4 { margin: 14px 0 6px; font-size: 12px; }
    .os-actions-list { margin: 0; padding-left: 18px; font-size: 12px; color: #5b6880; line-height: 1.65; }
    .os-trend, .os-page { margin: 12px 0 0; font-size: 11.5px; color: #748095; line-height: 1.55; }
    .os-page span { word-break: break-all; color: #172033; font-weight: 600; }
    .os-overlap { margin: 10px 0 0; padding: 9px 12px; border-radius: 10px; background: #fff1de; color: #a8620f; font-size: 11.5px; }
    .os-overlap a { color: #e9671d; font-weight: 800; margin-left: 6px; text-decoration: none; }
    .os-buttons { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
    .os-pagination { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 14px; color: #748095; font-size: 11.5px; }
    .os-pagination-controls { display: flex; align-items: center; gap: 8px; }
    .os-pagination-controls strong { color: #5b6880; white-space: nowrap; }
    .os-note { margin-top: 22px; font-size: 11.5px; color: #8490a4; line-height: 1.6; }
    .os-skeleton { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 18px; }
    .os-skeleton span { height: 90px; border-radius: 14px; background: linear-gradient(100deg, #eef0f6 30%, #f8f9fc 50%, #eef0f6 70%); background-size: 200% 100%; animation: os-shimmer 1.4s linear infinite; }

    @keyframes os-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
    @keyframes os-fade { from { opacity: 0; } to { opacity: 1; } }
    @keyframes os-pop { from { transform: scale(0); opacity: 0; } to { transform: scale(1); } }
    @keyframes os-shimmer { to { background-position: -200% 0; } }

    :host-context(.dark-surface) .os-card, :host-context(.dark-surface) .os-tile, :host-context(.dark-surface) .os-row, :host-context(.dark-surface) .os-week-list li { background: #172033; border-color: #273248; color: #edf2fb; }
    :host-context(.dark-surface) .os-score { color: #edf2fb; }

    @media (max-width: 1100px) {
      .os-tiles { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    @media (max-width: 900px) {
      .os-row-main { grid-template-columns: 46px minmax(0, 1fr) 16px; row-gap: 12px; }
      .os-nums, .os-upside { grid-column: 1 / -1; }
      .os-nums { grid-auto-flow: column; justify-content: start; gap: 14px; }
      .os-upside { justify-items: start; text-align: left; grid-auto-flow: column; gap: 8px; align-items: baseline; }
      .os-caret { grid-column: 3; grid-row: 1; }
    }
    @media (max-width: 600px) {
      .os-card { padding: 18px 14px 20px; }
      .os-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .os-skeleton { grid-template-columns: 1fr; }
      .os-pagination { align-items: flex-start; flex-direction: column; }
    }
    @media (prefers-reduced-motion: reduce) {
      .os-row, .os-detail, .os-bubble, .os-skeleton span { animation: none; }
      .os-caret { transition: none; }
    }
  `]
})
export class OpportunityStudioComponent implements OnInit {
  @Input({ required: true }) vm!: WorkspaceComponent;
  /** Keeps each account's done and ignored choices separate in this browser. */
  @Input() accountKey = 'default';

  private readonly service = inject(OpportunityPlanService);
  private readonly destroyRef = inject(DestroyRef);

  readonly plan = signal<OpportunityPlan | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly typeFilter = signal<string>('All');
  readonly quadrantFilter = signal<QuadrantFilter>('All');
  readonly sort = signal<SortKey>('score');
  readonly search = signal('');
  readonly showHidden = signal(false);
  readonly page = signal(0);
  readonly selectedUid = signal<number | null>(null);
  readonly hoverUid = signal<number | null>(null);
  readonly copiedUid = signal<number | null>(null);
  private readonly open = signal<ReadonlySet<number>>(new Set<number>());
  private readonly statuses = signal<Readonly<Record<string, Status>>>({});

  readonly quadrants = QUADRANTS;
  readonly color = typeColor;
  readonly shortUrl = shortPath;

  readonly rows = computed<PlanRow[]>(() => {
    const statuses = this.statuses();
    return (this.plan()?.items ?? []).map((item, uid) => {
      const key = item.query.trim().toLowerCase();
      return { item, uid, key, status: statuses[key] ?? 'open', color: typeColor(item.type) };
    });
  });

  readonly filtered = computed<PlanRow[]>(() => {
    const type = this.typeFilter();
    const quadrant = this.quadrantFilter();
    const term = this.search().trim().toLowerCase();
    const showHidden = this.showHidden();
    const sort = this.sort();
    return this.rows()
      .filter(row => showHidden || row.status === 'open')
      .filter(row => type === 'All' || row.item.type === type)
      .filter(row => quadrant === 'All' || row.item.quadrant === quadrant)
      .filter(row => term === '' ||
        row.item.query.toLowerCase().includes(term) ||
        (row.item.pageUrl ?? '').toLowerCase().includes(term))
      .sort((a, b) =>
        sort === 'upside' ? b.item.clickUpside - a.item.clickUpside || b.item.score - a.item.score
          : sort === 'impressions' ? b.item.impressions - a.item.impressions
          : b.item.score - a.item.score || b.item.impressions - a.item.impressions);
  });

  readonly pageCount = computed(() => Math.ceil(this.filtered().length / PAGE_SIZE));
  readonly currentPage = computed(() => Math.min(this.page(), Math.max(0, this.pageCount() - 1)));
  readonly visible = computed(() => {
    const rows = this.filtered();
    const start = this.currentPage() * PAGE_SIZE;
    return rows.slice(start, start + PAGE_SIZE);
  });
  readonly firstVisibleRecord = computed(() =>
    this.filtered().length === 0 ? 0 : this.currentPage() * PAGE_SIZE + 1
  );
  readonly lastVisibleRecord = computed(() =>
    Math.min((this.currentPage() + 1) * PAGE_SIZE, this.filtered().length)
  );

  readonly weekPlan = computed(() =>
    this.rows()
      .filter(row => row.status === 'open' && row.item.quadrant === 'Quick win')
      .sort((a, b) => b.item.score - a.item.score)
      .slice(0, 5)
  );

  readonly weekUpside = computed(() =>
    this.weekPlan().reduce((sum, row) => sum + row.item.clickUpside, 0)
  );

  readonly matrix = computed<Matrix | null>(() => {
    const rows = this.rows().filter(row => row.status === 'open');
    if (rows.length === 0) {
      return null;
    }

    const w = 720;
    const h = 340;
    const padL = 56;
    const padR = 20;
    const padT = 24;
    const padB = 44;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const columnWidth = plotW / EFFORT_COLUMNS.length;
    const maxUpside = Math.max(10, ...rows.map(row => row.item.clickUpside));
    const logMax = Math.log10(1 + maxUpside * 1.1);
    const maxImpressions = Math.max(1, ...rows.map(row => row.item.impressions));
    const yOf = (upside: number): number => padT + (1 - Math.log10(1 + upside) / logMax) * plotH;

    const points: MatrixPoint[] = rows.map(row => {
      const column = Math.max(0, EFFORT_COLUMNS.indexOf(row.item.effort));
      const x = padL + columnWidth * column + columnWidth * (0.12 + jitter(row.key) * 0.76);
      const y = row.item.clickUpside > 0
        ? yOf(row.item.clickUpside)
        : padT + plotH - 8 - jitter(row.key + 'y') * 18;
      return {
        uid: row.uid,
        x,
        y,
        r: 5 + 12 * Math.sqrt(row.item.impressions / maxImpressions),
        color: row.color,
        query: row.item.query,
        title: `${row.item.query} · ${row.item.type} · ${row.item.clickUpside > 0 ? '+' + Math.round(row.item.clickUpside).toLocaleString() + ' clicks' : 'momentum'} · ${row.item.effort} effort`
      };
    });

    // Quick wins start where impact reaches about 60% of the log scale used for scoring.
    const thresholdValue = Math.pow(1 + maxUpside, 0.6) - 1;
    const yTicks: { y: number; label: string }[] = [];
    for (let power = 0; Math.pow(10, power) <= maxUpside * 1.1; power++) {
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
      columns: EFFORT_COLUMNS.map((label, index) => ({
        x: padL + columnWidth * index,
        width: columnWidth,
        label: `${label} effort`
      })),
      thresholdY: yOf(thresholdValue),
      yTicks
    };
  });

  readonly hoverPoint = computed<MatrixPoint | null>(() => {
    const uid = this.hoverUid();
    return this.matrix()?.points.find(point => point.uid === uid) ?? null;
  });

  ngOnInit(): void {
    this.restoreStatuses();
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.plan()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: plan => {
          this.plan.set(plan);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.error.set(this.describeError(error));
          this.loading.set(false);
        }
      });
  }

  abs(value: number): number {
    return Math.abs(value);
  }

  quadClass(quadrant: string): string {
    return quadrant === 'Quick win' ? 'quick' : quadrant === 'Big bet' ? 'big' : quadrant === 'Fill-in' ? 'fill' : 'later';
  }

  setType(type: string): void {
    this.typeFilter.set(type);
    this.page.set(0);
  }

  onQuadrant(event: Event): void {
    this.quadrantFilter.set((event.target as HTMLSelectElement).value as QuadrantFilter);
    this.page.set(0);
  }

  onSort(event: Event): void {
    this.sort.set((event.target as HTMLSelectElement).value as SortKey);
    this.page.set(0);
  }

  onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    this.page.set(0);
  }

  onShowHidden(event: Event): void {
    this.showHidden.set((event.target as HTMLInputElement).checked);
    this.page.set(0);
  }

  previousPage(): void {
    this.setPage(this.currentPage() - 1);
  }

  nextPage(): void {
    this.setPage(this.currentPage() + 1);
  }

  private setPage(page: number): void {
    this.page.set(Math.min(Math.max(page, 0), Math.max(0, this.pageCount() - 1)));
  }

  isOpen(uid: number): boolean {
    return this.open().has(uid);
  }

  toggle(uid: number): void {
    this.open.update(current => {
      const next = new Set(current);
      if (next.has(uid)) {
        next.delete(uid);
      } else {
        next.add(uid);
      }

      return next;
    });
  }

  /** Opens a row from the matrix and scrolls it into view. */
  select(uid: number): void {
    this.selectedUid.set(uid);
    this.showHidden.set(this.rows().find(row => row.uid === uid)?.status !== 'open' || this.showHidden());
    this.typeFilter.set('All');
    this.quadrantFilter.set('All');
    this.search.set('');
    const rowIndex = this.filtered().findIndex(row => row.uid === uid);
    this.page.set(rowIndex < 0 ? 0 : Math.floor(rowIndex / PAGE_SIZE));
    this.open.update(current => new Set(current).add(uid));
    setTimeout(() => {
      document.getElementById(`os-row-${uid}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  }

  setStatus(row: PlanRow, status: Status): void {
    this.statuses.update(current => {
      const next: Record<string, Status> = { ...current };
      if (status === 'open') {
        delete next[row.key];
      } else {
        next[row.key] = status;
      }

      return next;
    });
    this.page.set(0);
    try {
      localStorage.setItem(this.storageKey(), JSON.stringify(this.statuses()));
    } catch {
      // The choice still applies for this session if browser storage is unavailable.
    }
  }

  /** The matching opportunity from the workspace list, used by the existing page review flow. */
  vmMatch(item: OpportunityPlanItem): VmOpportunity | undefined {
    const wanted = item.query.trim().toLowerCase();
    const matches = this.vm.opportunities().filter(candidate => candidate.query.trim().toLowerCase() === wanted);
    return matches.find(candidate => candidate.page === item.pageUrl) ?? matches[0];
  }

  async copyPlan(row: PlanRow): Promise<void> {
    const item = row.item;
    const lines = [
      `Opportunity: "${item.query}" (${item.type}, ${item.quadrant})`,
      `Position ${item.position.toFixed(1)}, ${Math.round(item.impressions).toLocaleString()} impressions, CTR ${item.ctr.toFixed(2)}%` +
        (item.clickUpside > 0 ? `, estimated upside +${Math.round(item.clickUpside).toLocaleString()} clicks` : ''),
      `Effort: ${item.effort}. ${item.effortReason}`,
      item.pageUrl ? `Page: ${item.pageUrl}` : 'Page: unknown',
      'Actions:',
      ...item.actions.map(action => `- ${action}`)
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      this.copiedUid.set(row.uid);
      setTimeout(() => this.copiedUid.set(null), 1800);
    } catch {
      this.copiedUid.set(null);
    }
  }

  exportCsv(): void {
    const rows = this.filtered();
    if (rows.length === 0) {
      return;
    }

    const lines: string[][] = [[
      'Query', 'Type', 'Quadrant', 'Effort', 'Priority score', 'Estimated click upside', 'Position',
      'CTR %', 'Impressions', 'Clicks', 'Impressions change %', 'Page', 'Status', 'First action'
    ]];
    for (const row of rows) {
      const item = row.item;
      lines.push([
        item.query,
        item.type,
        item.quadrant,
        item.effort,
        String(item.score),
        String(Math.round(item.clickUpside)),
        item.position.toFixed(1),
        item.ctr.toFixed(2),
        String(Math.round(item.impressions)),
        String(Math.round(item.clicks)),
        item.trend?.impressionsChangePercent === null || item.trend === null
          ? ''
          : String(item.trend.impressionsChangePercent),
        item.pageUrl ?? '',
        row.status,
        item.actions[0] ?? ''
      ]);
    }

    const csv = lines.map(line => line.map(cell => this.csvCell(cell)).join(',')).join('\r\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'opportunity-plan.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  private restoreStatuses(): void {
    try {
      const saved = localStorage.getItem(this.storageKey());
      const parsed: unknown = saved ? JSON.parse(saved) : {};
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const clean: Record<string, Status> = {};
        for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
          if (value === 'done' || value === 'ignored') {
            clean[key] = value;
          }
        }

        this.statuses.set(clean);
      }
    } catch {
      // Browser storage may be unavailable. Every opportunity simply starts as open.
    }
  }

  private storageKey(): string {
    return `igknight-opportunity-status:${this.accountKey}`;
  }

  /** Quotes the cell and neutralizes spreadsheet formulas in query-derived text. */
  private csvCell(value: string): string {
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return `"${safe.replace(/"/g, '""')}"`;
  }

  private describeError(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 403) {
      return 'The opportunity plan is not included in your current plan.';
    }

    return 'The opportunity plan could not be loaded. Try again in a moment.';
  }
}
