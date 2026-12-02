import { Component, Input, ViewEncapsulation } from '@angular/core';
import type { WorkspaceComponent } from '../../workspace.component';
import { CompetitorBenchmarkComponent } from './competitor-benchmark.component';
import { WorkspaceBacklinksDetailsComponent } from './workspace-backlinks-details.component';

@Component({
  selector: 'app-workspace-backlinks',
  standalone: true,
  imports: [WorkspaceBacklinksDetailsComponent, CompetitorBenchmarkComponent],
  encapsulation: ViewEncapsulation.None,
  // The workspace keeps feature components mounted after their first visit, so the benchmark is
  // tied to the active view here, the same way the details template gates itself.
  template: `
    <app-workspace-backlinks-details [vm]="vm"></app-workspace-backlinks-details>
    @if (vm.view() === 'backlinks') {
      <app-competitor-benchmark [accountKey]="accountKey()"></app-competitor-benchmark>
    }
  `
})
export class WorkspaceBacklinksComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;

  accountKey(): string {
    return String(this.vm.accountProfile?.userId ?? this.vm.accountProfile?.email ?? 'default');
  }
}
