import { Component, Input, ViewEncapsulation, signal } from '@angular/core';
import type { WorkspaceComponent } from '../../workspace.component';
import { AdvancedAuditComponent } from './advanced-audit.component';
import { SiteHealthComponent } from './site-health.component';
import { WorkspaceTechnicalAuditDetailsComponent } from './workspace-technical-audit-details.component';
import type { TechnicalAuditSection } from './workspace-technical-audit-details.component';

@Component({
  selector: 'app-workspace-technical-audit',
  standalone: true,
  imports: [SiteHealthComponent, AdvancedAuditComponent, WorkspaceTechnicalAuditDetailsComponent],
  encapsulation: ViewEncapsulation.None,
  // The workspace keeps feature components mounted after their first visit, so the health and deep
  // check panels are tied to the active view here, the same way the details template gates itself.
  template: `
    @if (vm.view() === 'technical-audit') {
      <nav class="technical-audit-section-nav" aria-label="Technical audit sections">
        <button id="tab-audit-health" type="button" [class.active]="activeSection() === 'health'"
          [attr.aria-pressed]="activeSection() === 'health'" aria-controls="audit-health"
          (click)="selectSection('health')">Site health</button>
        <button id="tab-audit-deep" type="button" [class.active]="activeSection() === 'deep'"
          [attr.aria-pressed]="activeSection() === 'deep'" aria-controls="audit-deep-checks"
          (click)="selectSection('deep')">Deep checks</button>
        <button id="tab-audit-crawl" type="button" [class.active]="activeSection() === 'crawl'"
          [attr.aria-pressed]="activeSection() === 'crawl'" aria-controls="audit-crawl"
          (click)="selectSection('crawl')">Quick crawl</button>
        @if (vm.crawlSnapshot()) {
          <button id="tab-audit-findings" type="button" [class.active]="activeSection() === 'findings'"
            [attr.aria-pressed]="activeSection() === 'findings'" aria-controls="audit-findings"
            (click)="selectSection('findings')">Issues to review</button>
          <button id="tab-audit-routes" type="button" [class.active]="activeSection() === 'routes'"
            [attr.aria-pressed]="activeSection() === 'routes'" aria-controls="audit-routes"
            (click)="selectSection('routes')">Route inventory</button>
        }
        @if (vm.indexCoverage()) {
          <button id="tab-audit-coverage" type="button" [class.active]="activeSection() === 'coverage'"
            [attr.aria-pressed]="activeSection() === 'coverage'" aria-controls="audit-coverage"
            (click)="selectSection('coverage')">Google coverage</button>
        }
      </nav>
      <app-site-health id="audit-health" role="region" aria-labelledby="tab-audit-health"
        [hidden]="activeSection() !== 'health'"></app-site-health>
      <app-advanced-audit id="audit-deep-checks" role="region" aria-labelledby="tab-audit-deep"
        [hidden]="activeSection() !== 'deep'"></app-advanced-audit>
    }
    <app-workspace-technical-audit-details
      [vm]="vm"
      [activeSection]="activeSection()"
      [hidden]="activeSection() === 'health' || activeSection() === 'deep'">
    </app-workspace-technical-audit-details>
  `
})
export class WorkspaceTechnicalAuditComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;

  readonly activeSection = signal<TechnicalAuditSection>('health');

  selectSection(section: TechnicalAuditSection): void {
    this.activeSection.set(section);
  }
}
