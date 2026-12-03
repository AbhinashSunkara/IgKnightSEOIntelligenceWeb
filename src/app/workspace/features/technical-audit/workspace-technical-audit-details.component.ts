import { CommonModule } from '@angular/common';
import { Component, Input, ViewEncapsulation, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import type { WorkspaceComponent } from '../../workspace.component';
import { SectionHelpComponent } from '../dashboard/section-help.component';

@Component({
  selector: 'app-workspace-technical-audit-details',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LucideAngularModule, SectionHelpComponent],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './workspace-technical-audit.component.html'
})
export class WorkspaceTechnicalAuditDetailsComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;

  readonly findingLimit = signal(8);
  readonly routeLimit = signal(25);
  readonly historyLimit = signal(5);
  readonly comparisonLimit = signal(8);
  readonly displayedFindings = computed(() =>
    this.vm.visibleAuditFindings().slice(0, this.findingLimit())
  );
  readonly displayedRoutes = computed(() =>
    this.vm.checkedCrawlRoutes().slice(0, this.routeLimit())
  );
  readonly displayedHistory = computed(() =>
    this.vm.crawlHistory().slice(0, this.historyLimit())
  );

  showMoreFindings(): void {
    this.findingLimit.update(limit => limit + 8);
  }

  showMoreRoutes(): void {
    this.routeLimit.update(limit => limit + 25);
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
