import { CommonModule } from '@angular/common';
import { Component, Input, ViewEncapsulation, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import type { WorkspaceComponent } from '../../workspace.component';
import { SectionHelpComponent } from '../dashboard/section-help.component';

export type TechnicalAuditSection = 'health' | 'deep' | 'crawl' | 'findings' | 'routes' | 'coverage';

@Component({
  selector: 'app-workspace-technical-audit-details',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LucideAngularModule, SectionHelpComponent],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './workspace-technical-audit.component.html'
})
export class WorkspaceTechnicalAuditDetailsComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;
  @Input() activeSection: TechnicalAuditSection = 'health';

  readonly findingPageSize = 10;
  readonly findingPage = signal(0);
  readonly routePageSize = 10;
  readonly routePage = signal(0);
  readonly historyLimit = signal(5);
  readonly comparisonLimit = signal(8);
  readonly findingPageCount = computed(() =>
    Math.max(1, Math.ceil(this.vm.visibleAuditFindings().length / this.findingPageSize))
  );
  readonly activeFindingPage = computed(() =>
    Math.min(this.findingPage(), this.findingPageCount() - 1)
  );
  readonly findingRangeStart = computed(() =>
    this.vm.visibleAuditFindings().length ? this.activeFindingPage() * this.findingPageSize + 1 : 0
  );
  readonly findingRangeEnd = computed(() =>
    Math.min((this.activeFindingPage() + 1) * this.findingPageSize, this.vm.visibleAuditFindings().length)
  );
  readonly displayedFindings = computed(() => {
    const start = this.activeFindingPage() * this.findingPageSize;
    return this.vm.visibleAuditFindings().slice(start, start + this.findingPageSize);
  });
  readonly routePageCount = computed(() =>
    Math.max(1, Math.ceil(this.vm.checkedCrawlRoutes().length / this.routePageSize))
  );
  readonly activeRoutePage = computed(() =>
    Math.min(this.routePage(), this.routePageCount() - 1)
  );
  readonly routeRangeStart = computed(() =>
    this.vm.checkedCrawlRoutes().length ? this.activeRoutePage() * this.routePageSize + 1 : 0
  );
  readonly routeRangeEnd = computed(() =>
    Math.min((this.activeRoutePage() + 1) * this.routePageSize, this.vm.checkedCrawlRoutes().length)
  );
  readonly displayedRoutes = computed(() => {
    const start = this.activeRoutePage() * this.routePageSize;
    return this.vm.checkedCrawlRoutes().slice(start, start + this.routePageSize);
  });
  readonly displayedHistory = computed(() =>
    this.vm.crawlHistory().slice(0, this.historyLimit())
  );

  setFindingPage(page: number): void {
    this.findingPage.set(Math.max(0, Math.min(page, this.findingPageCount() - 1)));
  }

  setFindingSeverity(severity: 'All' | 'Critical' | 'High' | 'Medium' | 'Low'): void {
    this.vm.auditFindingSeverity.set(severity);
    this.findingPage.set(0);
  }

  setFindingStatus(status: 'Open' | 'Resolved' | 'All'): void {
    this.vm.auditFindingStatus.set(status);
    this.findingPage.set(0);
  }

  setRoutePage(page: number): void {
    this.routePage.set(Math.max(0, Math.min(page, this.routePageCount() - 1)));
  }

  showMoreHistory(): void {
    this.historyLimit.update(limit => limit + 5);
  }

  displayedHttpChanges<T>(changes: readonly T[]): T[] {
    return changes.slice(0, this.comparisonLimit());
  }

  showMoreHttpChanges(): void {
    this.comparisonLimit.update(limit => limit + 8);
  }
}
