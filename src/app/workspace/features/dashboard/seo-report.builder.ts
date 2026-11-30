import type { SearchPerformance, SeoOpportunity } from '../../../api.service';
import type { KeywordMover, KeywordMovers } from '../../../keyword-movers.service';
import type { SiteHealth, SiteHealthHistory } from '../../../site-health.service';
import type { TopicClusters } from '../../../topic-clusters.service';

export interface SeoReportInput {
  siteName: string;
  siteHost: string | null;
  generatedAt: Date;
  performance: SearchPerformance | null;
  health: SiteHealth | null;
  healthHistory: SiteHealthHistory | null;
  movers: KeywordMovers | null;
  topics: TopicClusters | null;
  opportunities: SeoOpportunity[];
}

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

/** Every piece of site-derived text goes through this before it is placed in the report HTML. */
export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, character => HTML_ESCAPES[character]);
}

const count = (value: number | null | undefined): string =>
  Math.round(value ?? 0).toLocaleString('en-US');

const decimal = (value: number | null | undefined, digits: number): string =>
  (value ?? 0).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });

function formatDay(value: string | null | undefined): string {
  if (!value) {
    return '';
  }

  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function lineChart(values: number[], color: string, label: string): string {
  if (values.length < 2) {
    return '<p class="muted">Not enough daily data to chart.</p>';
  }

  const width = 360;
  const height = 120;
  const pad = 6;
  const max = Math.max(...values, 1);
  const x = (index: number): number => pad + (index / (values.length - 1)) * (width - pad * 2);
  const y = (value: number): number => pad + (1 - value / max) * (height - pad * 2);
  const line = values
    .map((value, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)},${y(value).toFixed(1)}`)
    .join(' ');
  const area = `${line} L${x(values.length - 1).toFixed(1)},${height - pad} L${x(0).toFixed(1)},${height - pad} Z`;
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(label)}">` +
    `<path d="${area}" fill="${color}" opacity="0.14"></path>` +
    `<path d="${line}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></path>` +
    '</svg>';
}

function scoreRing(score: number, grade: string): string {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const color = score >= 90 ? '#1a9f6b' : score >= 75 ? '#6aa84f' : score >= 50 ? '#e0a100' : '#d64545';
  const dash = (Math.min(100, Math.max(0, score)) / 100) * circumference;
  return `<svg class="ring" viewBox="0 0 120 120" role="img" aria-label="Site health score ${score} out of 100">` +
    `<circle cx="60" cy="60" r="${radius}" fill="none" stroke="#e8ebf2" stroke-width="10"></circle>` +
    `<circle cx="60" cy="60" r="${radius}" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" ` +
    `stroke-dasharray="${dash.toFixed(1)} ${circumference.toFixed(1)}" transform="rotate(-90 60 60)"></circle>` +
    `<text x="60" y="66" text-anchor="middle" font-size="30" font-weight="800" fill="#172033">${score}</text>` +
    `<text x="60" y="84" text-anchor="middle" font-size="10" fill="#748095">${escapeHtml(grade)}</text>` +
    '</svg>';
}

function barSvg(percent: number, color: string): string {
  const width = Math.min(100, Math.max(2, percent));
  return '<svg class="bar" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">' +
    '<rect width="100" height="8" rx="4" fill="#eef0f6"></rect>' +
    `<rect width="${width.toFixed(1)}" height="8" rx="4" fill="${color}"></rect></svg>`;
}

function section(title: string, body: string): string {
  return `<section class="block"><h2>${escapeHtml(title)}</h2>${body}</section>`;
}

function kpi(label: string, value: string): string {
  return `<div class="kpi"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`;
}

function moverRows(items: KeywordMover[], tone: 'up' | 'down'): string {
  if (items.length === 0) {
    return '<tr><td colspan="3" class="muted">None in this comparison.</td></tr>';
  }

  return items.slice(0, 6).map(item => {
    const change = Math.abs(item.positionChange ?? 0).toFixed(1);
    const arrow = tone === 'up' ? '▲' : '▼';
    return `<tr><td>${escapeHtml(item.query)}</td>` +
      `<td class="num">${decimal(item.positionBefore, 1)} → ${decimal(item.positionAfter, 1)}</td>` +
      `<td class="num ${tone}">${arrow} ${change}</td></tr>`;
  }).join('');
}

function performanceBlock(input: SeoReportInput): string {
  const performance = input.performance;
  if (!performance || !performance.hasData) {
    return section('Search performance',
      '<p class="muted">No Search Console performance data was available when this report was created.</p>');
  }

  const days = [...(performance.dailyPerformance ?? [])].sort((a, b) => a.date.localeCompare(b.date));
  const period = performance.reportStartDate && performance.reportEndDate
    ? `${formatDay(performance.reportStartDate)} – ${formatDay(performance.reportEndDate)}`
    : 'Period not recorded';
  return section('Search performance', `
    <p class="muted">${escapeHtml(period)}</p>
    <div class="kpis">
      ${kpi('Impressions', count(performance.impressions))}
      ${kpi('Clicks', count(performance.clicks))}
      ${kpi('Average CTR', `${decimal(performance.ctr, 2)}%`)}
      ${kpi('Average position', decimal(performance.position, 1))}
    </div>
    <div class="charts">
      <figure><figcaption>Daily impressions</figcaption>${lineChart(days.map(day => day.impressions), '#ff7927', 'Daily impressions')}</figure>
      <figure><figcaption>Daily clicks</figcaption>${lineChart(days.map(day => day.clicks), '#4f6bed', 'Daily clicks')}</figure>
    </div>`);
}

function healthBlock(input: SeoReportInput): string {
  const health = input.health;
  if (!health || !health.hasData) {
    return section('Site health',
      '<p class="muted">No completed website crawl was available when this report was created.</p>');
  }

  const counts = health.issueCounts;
  const change = input.healthHistory?.scoreChange ?? null;
  const issues = health.issues.slice(0, 6).map(issue =>
    `<tr><td>${escapeHtml(issue.title)}</td><td>${escapeHtml(issue.severity)}</td>` +
    `<td class="num">${count(issue.pagesAffected)}</td></tr>`).join('');
  return section('Site health', `
    <div class="health">
      ${health.healthScore !== null ? scoreRing(health.healthScore, health.grade ?? '') : ''}
      <div>
        <p><strong>${count(counts?.errors)}</strong> errors · <strong>${count(counts?.warnings)}</strong> warnings · <strong>${count(counts?.notices)}</strong> notices</p>
        <p class="muted">Checked ${count(health.pagesChecked)} of ${count(health.pagesDiscovered)} discovered pages${health.crawledAt ? ` · crawled ${escapeHtml(formatDay(health.crawledAt))}` : ''}</p>
        ${change !== null ? `<p class="muted">${change > 0 ? '+' : ''}${change} points since the previous crawl</p>` : ''}
      </div>
    </div>
    ${issues ? `<table><thead><tr><th>Top open issues</th><th>Severity</th><th class="num">Pages</th></tr></thead><tbody>${issues}</tbody></table>` : '<p class="muted">No open issues in the latest crawl.</p>'}`);
}

function moversBlock(input: SeoReportInput): string {
  const movers = input.movers;
  if (!movers || !movers.summary) {
    return section('Keyword position changes',
      `<p class="muted">${escapeHtml(movers?.note ?? 'Two comparable Search Console query reports are needed to show position changes.')}</p>`);
  }

  const summary = movers.summary;
  return section('Keyword position changes', `
    <div class="kpis">
      ${kpi('Improved', count(summary.improved))}
      ${kpi('Declined', count(summary.declined))}
      ${kpi('New', count(summary.newKeywords))}
      ${kpi('Lost', count(summary.lostKeywords))}
    </div>
    <div class="two">
      <table><thead><tr><th>Biggest winners</th><th class="num">Position</th><th class="num">Change</th></tr></thead><tbody>${moverRows(movers.winners, 'up')}</tbody></table>
      <table><thead><tr><th>Biggest losers</th><th class="num">Position</th><th class="num">Change</th></tr></thead><tbody>${moverRows(movers.losers, 'down')}</tbody></table>
    </div>`);
}

function topicsBlock(input: SeoReportInput): string {
  const clusters = (input.topics?.clusters ?? [])
    .filter(cluster => !cluster.isOther && cluster.impressions > 0)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 6);
  if (clusters.length === 0) {
    return section('Top topics',
      '<p class="muted">Not enough query data was available to group queries into topics.</p>');
  }

  const max = clusters[0].impressions;
  const rows = clusters.map(cluster =>
    `<tr><td>${escapeHtml(cluster.topic)}${cluster.isBrand ? ' <span class="tag">Brand</span>' : ''}</td>` +
    `<td class="barcell">${barSvg((cluster.impressions / max) * 100, '#ff7927')}</td>` +
    `<td class="num">${count(cluster.impressions)}</td>` +
    `<td class="num">${decimal(cluster.position, 1)}</td></tr>`).join('');
  return section('Top topics', `
    <table><thead><tr><th>Topic</th><th></th><th class="num">Impressions</th><th class="num">Avg. position</th></tr></thead><tbody>${rows}</tbody></table>`);
}

function opportunitiesBlock(input: SeoReportInput): string {
  const items = [...input.opportunities]
    .filter(item => (item.query ?? '').trim() !== '')
    .sort((a, b) => (b.impressions ?? 0) - (a.impressions ?? 0))
    .slice(0, 8);
  if (items.length === 0) {
    return '';
  }

  const rows = items.map(item =>
    `<tr><td>${escapeHtml(item.query)}</td><td class="num">${count(item.impressions)}</td>` +
    `<td class="num">${decimal(item.position, 1)}</td><td class="num">${decimal(item.ctr, 2)}%</td></tr>`).join('');
  return section('Highest-impression queries to review', `
    <table><thead><tr><th>Query</th><th class="num">Impressions</th><th class="num">Avg. position</th><th class="num">CTR</th></tr></thead><tbody>${rows}</tbody></table>`);
}

const STYLES = `
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; background: #f4f6fb; color: #172033; font: 13px/1.55 -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
  .toolbar { position: sticky; top: 0; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 24px; background: #111827; color: #fff; }
  .toolbar button { border: 0; border-radius: 10px; padding: 9px 16px; font: inherit; font-weight: 700; cursor: pointer; }
  .toolbar .print { background: #ff7927; color: #fff; }
  .toolbar .close { background: #273248; color: #fff; margin-left: 8px; }
  .sheet { max-width: 820px; margin: 24px auto; padding: 36px 40px; background: #fff; border-radius: 14px; box-shadow: 0 10px 40px rgba(23, 32, 51, 0.08); }
  .cover { border-bottom: 3px solid #ff7927; padding-bottom: 18px; margin-bottom: 8px; }
  .brand { font-size: 11px; font-weight: 800; letter-spacing: 1.4px; color: #e9671d; text-transform: uppercase; }
  h1 { margin: 6px 0 4px; font-size: 28px; letter-spacing: -0.8px; }
  h2 { margin: 0 0 10px; font-size: 16px; letter-spacing: -0.3px; }
  .meta { color: #748095; font-size: 12px; }
  .block { margin-top: 26px; break-inside: avoid; }
  .muted { color: #748095; margin: 4px 0 10px; font-size: 12px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 10px 0 14px; }
  .kpi { border: 1px solid #e6e9f0; border-radius: 12px; padding: 12px 14px; background: #fafbfe; }
  .kpi span { display: block; font-size: 10px; letter-spacing: 0.8px; text-transform: uppercase; color: #788397; }
  .kpi strong { display: block; margin-top: 2px; font-size: 22px; letter-spacing: -0.6px; }
  .charts { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  figure { margin: 0; }
  figcaption { font-size: 11px; color: #748095; margin-bottom: 4px; }
  .chart { width: 100%; height: auto; display: block; }
  .health { display: flex; gap: 20px; align-items: center; margin-bottom: 8px; }
  .ring { width: 120px; height: 120px; flex: none; }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { text-align: left; font-size: 10px; letter-spacing: 0.6px; text-transform: uppercase; color: #788397; border-bottom: 1px solid #e6e9f0; padding: 6px 8px; }
  td { padding: 7px 8px; border-bottom: 1px solid #f0f2f7; vertical-align: middle; }
  .num { text-align: right; white-space: nowrap; }
  .up { color: #14946d; font-weight: 700; }
  .down { color: #c23d2e; font-weight: 700; }
  .barcell { width: 32%; }
  .bar { width: 100%; height: 8px; display: block; }
  .tag { font-size: 9px; font-weight: 800; padding: 1px 6px; border-radius: 999px; background: #eef0f6; color: #5b6880; }
  .notes { margin-top: 30px; padding-top: 14px; border-top: 1px solid #e6e9f0; font-size: 11px; color: #8490a4; }
  .notes li { margin-bottom: 4px; }
  @media print {
    body { background: #fff; }
    .toolbar { display: none; }
    .sheet { margin: 0; padding: 0; max-width: none; box-shadow: none; border-radius: 0; }
  }
`;

/** Builds a self-contained, print-ready HTML document. It contains no scripts. */
export function buildSeoReportHtml(input: SeoReportInput): string {
  const generated = input.generatedAt.toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric'
  });
  const title = `SEO performance report – ${input.siteName}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${STYLES}</style>
</head>
<body>
<div class="toolbar">
  <span>Report preview. Use Print and choose “Save as PDF”.</span>
  <span><button class="print" id="print-report" type="button">Print / Save as PDF</button><button class="close" id="close-report" type="button">Close</button></span>
</div>
<main class="sheet">
  <header class="cover">
    <div class="brand">IgKnight Search Intelligence</div>
    <h1>SEO performance report</h1>
    <div class="meta">${escapeHtml(input.siteName)}${input.siteHost ? ` · ${escapeHtml(input.siteHost)}` : ''} · Generated ${escapeHtml(generated)}</div>
  </header>
  ${performanceBlock(input)}
  ${healthBlock(input)}
  ${moversBlock(input)}
  ${topicsBlock(input)}
  ${opportunitiesBlock(input)}
  <footer class="notes">
    <ul>
      <li>Performance figures come from Google Search Console and reflect the reporting period shown.</li>
      <li>The site health score is IgKnight's own measure from the latest crawl and is not comparable with other tools' scores.</li>
      <li>Position changes compare two Search Console reports and are review cues, not proof of cause.</li>
      <li>Topics group queries that share key words and are not a semantic analysis.</li>
    </ul>
  </footer>
</main>
</body>
</html>`;
}
