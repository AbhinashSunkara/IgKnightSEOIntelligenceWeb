import { Component, Input, ViewEncapsulation } from '@angular/core';
import type { WorkspaceComponent } from '../../workspace.component';
import { OpportunityStudioComponent } from './opportunity-studio.component';
import { WorkspaceOpportunitiesDetailsComponent } from './workspace-opportunities-details.component';

@Component({
  selector: 'app-workspace-opportunities',
  standalone: true,
  imports: [OpportunityStudioComponent, WorkspaceOpportunitiesDetailsComponent],
  encapsulation: ViewEncapsulation.None,
  // The workspace keeps feature components mounted after their first visit, so the studio is tied
  // to the active view here, the same way the details template gates itself.
  template: `
    @if (vm.view() === 'opportunities') {
      <app-opportunity-studio [vm]="vm" [accountKey]="accountKey()"></app-opportunity-studio>
    }
    <app-workspace-opportunities-details [vm]="vm"></app-workspace-opportunities-details>
  `
})
export class WorkspaceOpportunitiesComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;

  accountKey(): string {
    return String(this.vm.accountProfile?.userId ?? this.vm.accountProfile?.email ?? 'default');
  }
}
