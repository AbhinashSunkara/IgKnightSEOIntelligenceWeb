import { CommonModule } from '@angular/common';
import { Component, Input, ViewEncapsulation, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import type { KeywordResearchCluster, PageHeading } from '../../../api.service';
import type { WorkspaceComponent } from '../../workspace.component';

type KeywordQuerySortField = 'query' | 'impressions' | 'clicks' | 'ctr' | 'position';
type KeywordQueryMappingFilter = 'all' | 'mapped' | 'unmapped';
type KeywordResearchView = 'queries' | 'groups';

type KeywordExplorerRow = KeywordResearchCluster['topQueries'][number] & {
  group: string;
  topicTerms: string[];
  mappingStatus: string;
};

@Component({
  selector: 'app-workspace-keyword-research-details',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LucideAngularModule],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './workspace-keyword-research.component.html',
  styleUrls: ['./workspace-keyword-research.component.css']
})
export class WorkspaceKeywordResearchDetailsComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;

  readonly keywordResearchView = signal<KeywordResearchView>('queries');
  readonly keywordQuerySort = signal<KeywordQuerySortField>('impressions');
  readonly keywordQuerySortDirection = signal<'asc' | 'desc'>('desc');
  readonly keywordQueryMappingFilter = signal<KeywordQueryMappingFilter>('all');
  readonly keywordQueryPage = signal(0);
  readonly keywordQueryPageSize = 10;
  readonly visibleKeywordQueries = computed(() => {
    const clusters = this.vm.seoAnalysis()?.keywordClusters ?? [];
    const term = this.vm.keywordClusterSearch().trim().toLowerCase();
    const mappingFilter = this.keywordQueryMappingFilter();
    const sortField = this.keywordQuerySort();
    const sortDirection = this.keywordQuerySortDirection();
    const rows: KeywordExplorerRow[] = clusters.flatMap(cluster =>
      cluster.topQueries.map(query => ({
        ...query,
        group: cluster.label,
        topicTerms: cluster.topicTerms,
        mappingStatus: cluster.mappingStatus
      }))
    );

    return rows
      .filter(row => {
        const matchesSearch = !term ||
          row.query.toLowerCase().includes(term) ||
          row.group.toLowerCase().includes(term) ||
          row.topicTerms.some(topic => topic.toLowerCase().includes(term));
        const isMapped = row.mappingStatus === 'Mapped to latest crawl' ||
          row.mappingStatus === 'Partially mapped to latest crawl';
        const matchesMapping = mappingFilter === 'all' ||
          (mappingFilter === 'mapped' ? isMapped : !isMapped);
        return matchesSearch && matchesMapping;
      })
      .sort((first, second) => {
        const firstValue = sortField === 'query'
          ? first.query.toLocaleLowerCase()
          : sortField === 'ctr'
            ? (first.impressions ? first.clicks / first.impressions : 0)
            : first[sortField];
        const secondValue = sortField === 'query'
          ? second.query.toLocaleLowerCase()
          : sortField === 'ctr'
            ? (second.impressions ? second.clicks / second.impressions : 0)
            : second[sortField];
        const comparison = typeof firstValue === 'string' && typeof secondValue === 'string'
          ? firstValue.localeCompare(secondValue)
          : Number(firstValue) - Number(secondValue);
        return (sortDirection === 'asc' ? comparison : -comparison) ||
          first.query.localeCompare(second.query);
      });
  });
  readonly keywordQueryPageCount = computed(() =>
    Math.max(1, Math.ceil(this.visibleKeywordQueries().length / this.keywordQueryPageSize))
  );
  readonly currentKeywordQueryPage = computed(() =>
    Math.min(this.keywordQueryPage(), this.keywordQueryPageCount() - 1)
  );
  readonly paginatedKeywordQueries = computed(() => {
    const start = this.currentKeywordQueryPage() * this.keywordQueryPageSize;
    return this.visibleKeywordQueries().slice(start, start + this.keywordQueryPageSize);
  });
  readonly keywordQueryRangeStart = computed(() =>
    this.visibleKeywordQueries().length
      ? this.currentKeywordQueryPage() * this.keywordQueryPageSize + 1
      : 0
  );
  readonly keywordQueryRangeEnd = computed(() =>
    Math.min(
      (this.currentKeywordQueryPage() + 1) * this.keywordQueryPageSize,
      this.visibleKeywordQueries().length
    )
  );

  setKeywordQuerySearch(value: string): void {
    this.vm.keywordClusterSearch.set(value);
    this.keywordQueryPage.set(0);
  }

  setKeywordQueryMappingFilter(filter: KeywordQueryMappingFilter): void {
    this.keywordQueryMappingFilter.set(filter);
    this.keywordQueryPage.set(0);
  }

  setKeywordQueryPage(page: number): void {
    this.keywordQueryPage.set(Math.max(0, Math.min(page, this.keywordQueryPageCount() - 1)));
  }

  setKeywordQuerySort(field: KeywordQuerySortField): void {
    this.keywordQueryPage.set(0);
    if (this.keywordQuerySort() === field) {
      this.keywordQuerySortDirection.update(direction => direction === 'asc' ? 'desc' : 'asc');
      return;
    }

    this.keywordQuerySort.set(field);
    this.keywordQuerySortDirection.set(field === 'position' ? 'asc' : 'desc');
  }

  keywordQuerySortIndicator(field: KeywordQuerySortField): string {
    if (this.keywordQuerySort() !== field) {
      return '';
    }

    return this.keywordQuerySortDirection() === 'asc' ? '↑' : '↓';
  }

  keywordQueryAriaSort(field: KeywordQuerySortField): 'ascending' | 'descending' | 'none' {
    return this.keywordQuerySort() === field
      ? this.keywordQuerySortDirection() === 'asc' ? 'ascending' : 'descending'
      : 'none';
  }

  competitorSelectedOwnRoute() {
    return this.vm.competitorCompareRoutes().find(route => route.url === this.vm.competitorOwnPageUrl) ?? null;
  }

  competitorHeadingRows() {
    const competitor = this.vm.competitorPage();
    const ownPage = this.vm.competitorOwnPage();
    if (!competitor || !ownPage) {
      return [];
    }

    const normalizeHeading = (text: string) =>
      text.trim().toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const unmatchedOwnHeadings = [...ownPage.headingOutline];
    const rows: Array<{
      competitor: PageHeading | null;
      own: PageHeading | null;
      matched: boolean;
    }> = competitor.headingOutline.map(competitorHeading => {
      const key = normalizeHeading(competitorHeading.text);
      const ownIndex = unmatchedOwnHeadings.findIndex(heading => normalizeHeading(heading.text) === key);
      const ownHeading = ownIndex < 0 ? null : unmatchedOwnHeadings.splice(ownIndex, 1)[0];

      return {
        competitor: competitorHeading,
        own: ownHeading,
        matched: ownHeading !== null
      };
    });

    return rows.concat(unmatchedOwnHeadings.map(own => ({
      competitor: null,
      own,
      matched: false
    })));
  }
}
