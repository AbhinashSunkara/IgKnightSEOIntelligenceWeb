import { Component, Input, ViewEncapsulation } from '@angular/core';
import type { WorkspaceComponent } from '../../workspace.component';
import { CannibalizationStudioComponent } from './cannibalization-studio.component';
import { WorkspaceCannibalizationDetailsComponent } from './workspace-cannibalization-details.component';

@Component({
  selector: 'app-workspace-cannibalization',
  standalone: true,
  imports: [CannibalizationStudioComponent, WorkspaceCannibalizationDetailsComponent],
  encapsulation: ViewEncapsulation.None,
  // The workspace keeps feature components mounted after their first visit, so the studio is tied
  // to the active view here, the same way the details template gates itself.
  template: `
    @if (vm.view() === 'cannibalization') {
      <app-cannibalization-studio [vm]="vm"></app-cannibalization-studio>
    }
    <app-workspace-cannibalization-details [vm]="vm"></app-workspace-cannibalization-details>
  `
})
export class WorkspaceCannibalizationComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;
}
