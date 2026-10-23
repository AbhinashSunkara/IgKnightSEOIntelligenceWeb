import { Injectable, signal } from '@angular/core';
import {
  DatasetType,
  ImportedDataset,
  Opportunity,
  QueryRow,
  SourceKind
} from './models';

type DataOrigin =
  | 'No data'
  | 'Seeded demonstration data'
  | 'Imported CSV data'
  | 'Live Search Console data';

@Injectable({
  providedIn: 'root'
})
export class SeoService {
  private readonly queriesStorageKey = 'igknight-seo-queries';
  private readonly datasetsStorageKey = 'igknight-seo-datasets';

  // =====================================================
  // CLIENT-SIDE STATE
  // =====================================================

  readonly queries = signal<QueryRow[]>(this.loadQueries());

  readonly datasets = signal<
    Partial<Record<DatasetType, ImportedDataset>>
  >(this.loadDatasets());

  readonly dataOrigin = signal<DataOrigin>(this.resolveDataOrigin());

  readonly targetDailyImpressions = signal<number>(10_000);

  // =====================================================
  // DATA ACCESS
  // =====================================================

  /**
   * Returns whether the currently loaded query data
   * contains genuine imported or live measurements.
   */
  hasRealData(): boolean {
    return this.queries().some(row =>
      row.source === 'CSV' || row.source === 'LIVE'
    );
  }

  /**
   * Demo data is intentionally excluded from actual
   * performance reporting and growth calculations.
   */
  realQueries(): QueryRow[] {
    return this.queries().filter(row =>
      row.source === 'CSV' || row.source === 'LIVE'
    );
  }

  getDataOrigin(): DataOrigin {
    return this.dataOrigin();
  }

  // =====================================================
  // SEO OPPORTUNITY ANALYSIS
  // =====================================================

  opportunities(): Opportunity[] {
    return this.realQueries()
      .filter(row =>
        row.impressions >= 20 &&
        row.position > 0
      )
      .map(row => {
        const category = this.getOpportunityCategory(row);
        const score = this.calculateOpportunityScore(row);

        return {
          ...row,
          score,
          category,
          action: this.getRecommendedAction(row, category),
          confidence: this.getConfidence(row)
        };
      })
      .sort((a, b) => b.score - a.score);
  }

  private getOpportunityCategory(row: QueryRow): string {
    if (row.position >= 8 && row.position <= 20) {
      return 'Striking Distance';
    }

    if (row.position < 10 && row.ctr < 2) {
      return 'Potential CTR Improvement';
    }

    if (row.position > 20) {
      return 'Content Improvement';
    }

    return 'SEO Performance Review';
  }

  private calculateOpportunityScore(row: QueryRow): number {
    const position = Math.max(row.position, 1);
    const visibilityFactor = Math.log10(row.impressions + 1);
    const rankingFactor = 1 / position;
    const ctrFactor = row.ctr < 2 ? 1.5 : 1;

    return Number(
      (row.impressions * rankingFactor * visibilityFactor * ctrFactor)
        .toFixed(2)
    );
  }

  private getRecommendedAction(row: QueryRow, category: string): string {
    if (!row.page) {
      return 'Identify the ranking URL using query-and-page Search Console data before recommending page-specific changes.';
    }

    switch (category) {
      case 'Striking Distance':
        return 'Review search intent, content coverage, internal links, and competing pages for this query.';

      case 'Potential CTR Improvement':
        return 'Inspect the actual search results and evaluate whether the title and meta description accurately match search intent.';

      case 'Content Improvement':
        return 'Compare the page with the search intent and identify missing or outdated information before updating content.';

      default:
        return 'Inspect the page and its Search Console performance before selecting an optimization.';
    }
  }

  private getConfidence(
    row: QueryRow
  ): 'High' | 'Medium' | 'Low' {
    if (row.impressions >= 500) {
      return 'High';
    }

    if (row.impressions >= 100) {
      return 'Medium';
    }

    return 'Low';
  }

  // =====================================================
  // CSV IMPORT PARSING
  // =====================================================

  importCsv(text: string): {
    rows: QueryRow[];
    errors: string[];
  } {
    const records = this.parseCsvRecords(text);

    if (records.length < 2) {
      return {
        rows: [],
        errors: ['The CSV must contain a header and at least one data row.']
      };
    }

    const normalize = (value: string): string =>
      value
        .replace(/^\uFEFF/, '')
        .trim()
        .toLowerCase()
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/%/g, '');

    const aliases: Record<string, string[]> = {
      query: ['query', 'queries', 'top queries', 'search query'],
      page: ['page', 'pages', 'top pages', 'url', 'landing page'],
      country: ['country', 'countries', 'top countries'],
      device: ['device', 'devices', 'top devices'],
      date: ['date', 'dates', 'day'],
      clicks: ['clicks', 'total clicks'],
      impressions: ['impressions', 'total impressions'],
      ctr: ['ctr', 'click through rate', 'click through rate percent'],
      position: ['position', 'average position', 'avg position']
    };

    const headers = records[0].map(normalize);

    const findColumn = (...names: string[]): number => {
      for (const name of names) {
        const index = headers.findIndex(header =>
          (aliases[name] ?? [name]).includes(header)
        );

        if (index >= 0) {
          return index;
        }
      }

      return -1;
    };

    const queryIndex = findColumn('query');
    const pageIndex = findColumn('page');
    const clicksIndex = findColumn('clicks');
    const impressionsIndex = findColumn('impressions');
    const ctrIndex = findColumn('ctr');
    const positionIndex = findColumn('position');

    if (clicksIndex < 0 && impressionsIndex < 0) {
      return {
        rows: [],
        errors: ['The CSV must contain a Clicks or Impressions column.']
      };
    }

    if (queryIndex < 0 && pageIndex < 0) {
      return {
        rows: [],
        errors: [
          'The CSV must contain a query or page dimension to create SEO opportunities.'
        ]
      };
    }

    const rows: QueryRow[] = [];
    const errors: string[] = [];

    records.slice(1).forEach((cells, index) => {
      if (cells.every(cell => !cell.trim())) {
        return;
      }

      const query = queryIndex >= 0
        ? (cells[queryIndex] ?? '').trim()
        : '';

      const page = pageIndex >= 0
        ? (cells[pageIndex] ?? '').trim()
        : '';

      if (!query && !page) {
        errors.push(`Row ${index + 2}: missing query or page value.`);
        return;
      }

      const clicks = this.parseNumber(cells[clicksIndex]);
      const impressions = this.parseNumber(cells[impressionsIndex]);
      const position = this.parseNumber(cells[positionIndex]);

      const ctr = ctrIndex >= 0
        ? this.parseCtr(cells[ctrIndex])
        : impressions > 0
          ? (clicks / impressions) * 100
          : 0;

      rows.push({
        query: query || '(page-level record)',
        ...(page ? { page } : {}),
        clicks,
        impressions,
        position,
        ctr,
        source: 'CSV'
      });
    });

    if (!rows.length && !errors.length) {
      errors.push('No usable data rows were found in the CSV.');
    }

    return { rows, errors };
  }

  /**
   * Handles quoted CSV values, escaped quotes, and commas
   * inside quoted fields.
   */
  private parseCsvRecords(text: string): string[][] {
    const input = text.replace(/^\uFEFF/, '');
    const records: string[][] = [];

    let row: string[] = [];
    let cell = '';
    let quoted = false;

    for (let i = 0; i < input.length; i++) {
      const char = input[i];

      if (char === '"') {
        if (quoted && input[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = !quoted;
        }

        continue;
      }

      if (char === ',' && !quoted) {
        row.push(cell);
        cell = '';
        continue;
      }

      if ((char === '\n' || char === '\r') && !quoted) {
        if (char === '\r' && input[i + 1] === '\n') {
          i++;
        }

        row.push(cell);

        if (row.some(value => value.trim())) {
          records.push(row);
        }

        row = [];
        cell = '';
        continue;
      }

      cell += char;
    }

    if (cell.length || row.length) {
      row.push(cell);
      records.push(row);
    }

    return records;
  }

  private parseNumber(value?: string): number {
    if (!value) {
      return 0;
    }

    const normalized = value
      .trim()
      .replace(/,/g, '')
      .replace(/%/g, '');

    const parsed = Number(normalized);

    return Number.isFinite(parsed) && parsed >= 0
      ? parsed
      : 0;
  }

  private parseCtr(value?: string): number {
    const ctr = this.parseNumber(value);

    // Search Console exports may represent CTR as either
    // a percentage (e.g. 2.5%) or a decimal (e.g. 0.025).
    if (value?.includes('%')) {
      return ctr;
    }

    return ctr > 0 && ctr <= 1 ? ctr * 100 : ctr;
  }

  // =====================================================
  // DATASET STORAGE
  // =====================================================

  save(
    rows: QueryRow[],
    type: DatasetType = 'queries',
    fileName = 'Imported CSV'
  ): void {
    const labels: Record<DatasetType, string> = {
      queries: 'Queries',
      pages: 'Pages',
      'query-page': 'Query + Page',
      countries: 'Countries',
      devices: 'Devices',
      dates: 'Dates'
    };

    const dataset: ImportedDataset = {
      type,
      label: labels[type],
      fileName,
      rowCount: rows.length,
      importedAt: new Date().toISOString(),
      rows,
      source: rows.some(row => row.source === 'LIVE')
        ? 'LIVE'
        : 'CSV'
    };

    const nextDatasets = {
      ...this.datasets(),
      [type]: dataset
    };

    this.datasets.set(nextDatasets);

    this.persist(this.datasetsStorageKey, nextDatasets);

    if (type === 'queries' || type === 'query-page') {
      this.queries.set(rows);
      this.persist(this.queriesStorageKey, rows);
    }

    this.dataOrigin.set(
      dataset.source === 'LIVE'
        ? 'Live Search Console data'
        : 'Imported CSV data'
    );
  }

  // =====================================================
  // DAILY IMPRESSION TARGET
  // =====================================================

  getImpressionGrowth(): {
    target: number;
    current: number;
    remaining: number;
    progressPercentage: number;
    source: SourceKind | 'NONE';
  } {
    const realRows = this.realQueries();

    const current = realRows.reduce(
      (total, row) => total + row.impressions,
      0
    );

    const target = this.targetDailyImpressions();

    return {
      target,
      current,
      remaining: Math.max(target - current, 0),
      progressPercentage: target > 0
        ? Math.min((current / target) * 100, 100)
        : 0,
      source: realRows.some(row => row.source === 'LIVE')
        ? 'LIVE'
        : realRows.some(row => row.source === 'CSV')
          ? 'CSV'
          : 'NONE'
    };
  }

  // =====================================================
  // RESET
  // =====================================================

  reset(): void {
    this.removeStorage(this.queriesStorageKey);
    this.removeStorage(this.datasetsStorageKey);

    this.datasets.set({});
    this.queries.set([]);
    this.dataOrigin.set('No data');
  }

  // =====================================================
  // PRIVATE STORAGE HELPERS
  // =====================================================

  private loadQueries(): QueryRow[] {
    try {
      const saved = localStorage.getItem(this.queriesStorageKey);

      if (!saved) {
        return [];
      }

      const parsed = JSON.parse(saved);

      return Array.isArray(parsed)
        ? parsed.filter((row): row is QueryRow =>
            row &&
            typeof row.query === 'string' &&
            typeof row.impressions === 'number' &&
            typeof row.position === 'number' &&
            typeof row.clicks === 'number' &&
            typeof row.ctr === 'number' &&
            ['DEMO', 'CSV', 'LIVE'].includes(row.source)
          )
        : [];
    } catch {
      return [];
    }
  }

  private loadDatasets():
    Partial<Record<DatasetType, ImportedDataset>> {
    try {
      const saved = localStorage.getItem(this.datasetsStorageKey);

      if (!saved) {
        return {};
      }

      const parsed = JSON.parse(saved);

      if (!parsed || typeof parsed !== 'object') {
        return {};
      }

      return parsed as Partial<
        Record<DatasetType, ImportedDataset>
      >;
    } catch {
      return {};
    }
  }

  private resolveDataOrigin(): DataOrigin {
    if (this.queries().some(row => row.source === 'LIVE')) {
      return 'Live Search Console data';
    }

    if (this.queries().some(row => row.source === 'CSV')) {
      return 'Imported CSV data';
    }

    if (this.queries().some(row => row.source === 'DEMO')) {
      return 'Seeded demonstration data';
    }

    return 'No data';
  }

  private persist(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage can be unavailable or full. Keep in-memory
      // state usable without claiming persistence succeeded.
    }
  }

  private removeStorage(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      // Storage may be unavailable in restricted contexts.
    }
  }
}