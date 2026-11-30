import { Component, Input, ViewEncapsulation } from '@angular/core';
import type { WorkspaceComponent } from '../../workspace.component';
import { TopicClustersComponent } from './topic-clusters.component';
import { WorkspaceKeywordResearchDetailsComponent } from './workspace-keyword-research-details.component';

@Component({
  selector: 'app-workspace-keyword-research',
  standalone: true,
  imports: [WorkspaceKeywordResearchDetailsComponent, TopicClustersComponent],
  encapsulation: ViewEncapsulation.None,
  // The workspace keeps feature components mounted after their first visit, so the topic map is
  // tied to the active view here, the same way the details template gates itself.
  template: `
    <app-workspace-keyword-research-details [vm]="vm"></app-workspace-keyword-research-details>
    @if (vm.view() === 'keyword-research') {
      <app-topic-clusters></app-topic-clusters>
    }
  `
})
export class WorkspaceKeywordResearchComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;
}
