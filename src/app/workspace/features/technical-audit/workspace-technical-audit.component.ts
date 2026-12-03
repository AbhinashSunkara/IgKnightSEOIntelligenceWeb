import { Component, Input, ViewEncapsulation } from '@angular/core';
import type { WorkspaceComponent } from '../../workspace.component';
import { AdvancedAuditComponent } from './advanced-audit.component';
import { SiteHealthComponent } from './site-health.component';
import { WorkspaceTechnicalAuditDetailsComponent } from './workspace-technical-audit-details.component';

@Component({
  selector: 'app-workspace-technical-audit',
  standalone: true,
  imports: [SiteHealthComponent, AdvancedAuditComponent, WorkspaceTechnicalAuditDetailsComponent],
  encapsulation: ViewEncapsulation.None,
  // The workspace keeps feature components mounted after their first visit, so the health and deep
  // check panels are tied to the active view here, the same way the details template gates itself.
  template: `
    @if (vm.view() === 'technical-audit') {
      <app-site-health></app-site-health>
      <app-advanced-audit></app-advanced-audit>
    }
    <app-workspace-technical-audit-details [vm]="vm"></app-workspace-technical-audit-details>
  `
})
export class WorkspaceTechnicalAuditComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;
}
