import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, ViewEncapsulation, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import type { WorkspaceComponent } from '../../workspace.component';
import { SectionHelpComponent } from './section-help.component';
import { SearchAnalyticsComponent } from './search-analytics.component';

@Component({
  selector: 'app-workspace-dashboard-details',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LucideAngularModule, SectionHelpComponent, SearchAnalyticsComponent],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './workspace-dashboard.component.html'
})
export class WorkspaceDashboardDetailsComponent implements OnInit {
  @Input({ required: true }) vm!: WorkspaceComponent;

  readonly goalTargetInput = signal('10000');
  readonly goalTargetMessage = signal('');
  readonly dashboardSection = signal<'overview' | 'recommendations'>('overview');
  readonly routeAnalysisTab = signal<'recommendations' | 'inventory'>('recommendations');
  readonly recommendationsPageSize = 5;
  readonly inventoryPageSize = 10;
  readonly recommendationsPage = signal(0);
  readonly inventoryPage = signal(0);
  readonly recommendationCount = computed(() => this.vm.seoAnalysis()?.recommendations.length ?? 0);
  readonly inventoryCount = computed(() => this.vm.seoAnalysis()?.routes.length ?? 0);
  readonly recommendationsPageCount = computed(() =>
    Math.ceil(this.recommendationCount() / this.recommendationsPageSize)
  );
  readonly inventoryPageCount = computed(() =>
    Math.ceil(this.inventoryCount() / this.inventoryPageSize)
  );
  readonly recommendationsPageIndex = computed(() =>
    Math.min(this.recommendationsPage(), Math.max(0, this.recommendationsPageCount() - 1))
  );
  readonly inventoryPageIndex = computed(() =>
    Math.min(this.inventoryPage(), Math.max(0, this.inventoryPageCount() - 1))
  );
  readonly visibleRecommendations = computed(() => {
    const recommendations = this.vm.seoAnalysis()?.recommendations ?? [];
    const start = this.recommendationsPageIndex() * this.recommendationsPageSize;
    return recommendations.slice(start, start + this.recommendationsPageSize);
  });
  readonly visibleRoutes = computed(() => {
    const routes = this.vm.seoAnalysis()?.routes ?? [];
    const start = this.inventoryPageIndex() * this.inventoryPageSize;
    return routes.slice(start, start + this.inventoryPageSize);
  });
  readonly recommendationsRangeStart = computed(() =>
    this.recommendationCount() === 0 ? 0 : this.recommendationsPageIndex() * this.recommendationsPageSize + 1
  );
  readonly recommendationsRangeEnd = computed(() =>
    Math.min(this.recommendationCount(), (this.recommendationsPageIndex() + 1) * this.recommendationsPageSize)
  );
  readonly inventoryRangeStart = computed(() =>
    this.inventoryCount() === 0 ? 0 : this.inventoryPageIndex() * this.inventoryPageSize + 1
  );
  readonly inventoryRangeEnd = computed(() =>
    Math.min(this.inventoryCount(), (this.inventoryPageIndex() + 1) * this.inventoryPageSize)
  );
  readonly selectedTrendDate = signal<string | null>(null);
  readonly selectedTrendDay = computed(() => {
    const days = this.vm.dashboardTrend();
    const selectedDate = this.selectedTrendDate();
    return days.find(day => day.date === selectedDate) ?? days.at(-1) ?? null;
  });

  selectTrendDay(date: string): void {
    this.selectedTrendDate.set(date);
  }

  setRecommendationsPage(page: number): void {
    this.recommendationsPage.set(
      Math.max(0, Math.min(page, Math.max(0, this.recommendationsPageCount() - 1)))
    );
  }

  setInventoryPage(page: number): void {
    this.inventoryPage.set(
      Math.max(0, Math.min(page, Math.max(0, this.inventoryPageCount() - 1)))
    );
  }

  dailyCtr(clicks: number, impressions: number): number | null {
    return impressions > 0 ? clicks / impressions * 100 : null;
  }

  ngOnInit(): void {
    let savedTarget: string | null;
    try {
      savedTarget = localStorage.getItem(this.goalTargetStorageKey());
    } catch {
      this.goalTargetMessage.set('Browser storage is unavailable. Your target will remain at its default for this session.');
      this.goalTargetInput.set(String(this.vm.seo.targetDailyImpressions()));
      return;
    }

    if (savedTarget === null) {
      this.goalTargetInput.set(String(this.vm.seo.targetDailyImpressions()));
      return;
    }

    const target = Number(savedTarget);
    if (!Number.isSafeInteger(target) || target < 1 || target > 1_000_000_000) {
      this.goalTargetMessage.set('The saved target is invalid. Enter a new daily target to replace it.');
      this.goalTargetInput.set(String(this.vm.seo.targetDailyImpressions()));
      return;
    }

    this.goalTargetInput.set(String(target));
    this.vm.seo.targetDailyImpressions.set(target);
  }

  saveGoalTarget(): void {
    const input = this.goalTargetInput().trim();
    if (!/^\d+$/.test(input)) {
      this.goalTargetMessage.set('Enter a whole-number target between 1 and 1,000,000,000.');
      return;
    }

    const target = Number(input);
    if (!Number.isSafeInteger(target) || target < 1 || target > 1_000_000_000) {
      this.goalTargetMessage.set('Enter a whole-number target between 1 and 1,000,000,000.');
      return;
    }

    this.goalTargetInput.set(String(target));
    try {
      localStorage.setItem(this.goalTargetStorageKey(), String(target));
      this.vm.seo.targetDailyImpressions.set(target);
      this.goalTargetMessage.set('Daily target saved for this account.');
    } catch {
      this.goalTargetMessage.set('Target updated for this session, but browser storage is unavailable so it could not be saved.');
      this.vm.seo.targetDailyImpressions.set(target);
    }
  }

  targetGaugeOffset(): number {
    return 100 - (this.vm.impressionGrowth().progressPercentage ?? 0);
  }

  private goalTargetStorageKey(): string {
    const accountKey = this.vm.accountProfile?.userId ??
      this.vm.accountProfile?.email ??
      'default';
    return `igknight-daily-impression-target:${accountKey}`;
  }
}
