import { Component, Input, ViewEncapsulation } from '@angular/core';
import type { WorkspaceComponent } from '../../workspace.component';
import { ReportExportComponent } from './report-export.component';
import { WorkspaceDashboardDetailsComponent } from './workspace-dashboard-details.component';

@Component({
  selector: 'app-workspace-dashboard',
  standalone: true,
  imports: [ReportExportComponent, WorkspaceDashboardDetailsComponent],
  encapsulation: ViewEncapsulation.None,
  // The workspace keeps feature components mounted after their first visit, so the report strip is
  // tied to the active view here, the same way the details template gates itself.
  template: `
    @if (vm.view() === 'dashboard' && vm.backendDashboard()?.hasData) {
      <app-report-export></app-report-export>
    }
    <app-workspace-dashboard-details [vm]="vm"></app-workspace-dashboard-details>
  `
})
export class WorkspaceDashboardComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;
}
