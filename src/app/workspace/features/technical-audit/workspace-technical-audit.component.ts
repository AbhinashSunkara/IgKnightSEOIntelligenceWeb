import { Component, Input, ViewEncapsulation } from '@angular/core';
import type { WorkspaceComponent } from '../../workspace.component';
import { SiteHealthComponent } from './site-health.component';
import { WorkspaceTechnicalAuditDetailsComponent } from './workspace-technical-audit-details.component';

@Component({
  selector: 'app-workspace-technical-audit',
  standalone: true,
  imports: [SiteHealthComponent, WorkspaceTechnicalAuditDetailsComponent],
  encapsulation: ViewEncapsulation.None,
  template: `
    <app-site-health></app-site-health>
    <app-workspace-technical-audit-details [vm]="vm"></app-workspace-technical-audit-details>
  `
})
export class WorkspaceTechnicalAuditComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;
}
