import { Component, Input, ViewEncapsulation } from '@angular/core';
import type { WorkspaceComponent } from '../../workspace.component';
import { KeywordMoversComponent } from './keyword-movers.component';
import { WorkspaceSearchMeasurementsDetailsComponent } from './workspace-search-measurements-details.component';

@Component({
  selector: 'app-workspace-search-measurements',
  standalone: true,
  imports: [WorkspaceSearchMeasurementsDetailsComponent, KeywordMoversComponent],
  encapsulation: ViewEncapsulation.None,
  // The workspace keeps feature components mounted after their first visit, so the movers view is
  // tied to the active view here, the same way the details template gates itself.
  template: `
    <app-workspace-search-measurements-details [vm]="vm"></app-workspace-search-measurements-details>
    @if (vm.view() === 'search-measurements') {
      <app-keyword-movers></app-keyword-movers>
    }
  `
})
export class WorkspaceSearchMeasurementsComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;
}
