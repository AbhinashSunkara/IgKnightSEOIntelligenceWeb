import { CommonModule } from '@angular/common';
import { Component, Input, ViewEncapsulation } from '@angular/core';
import type { WorkspaceComponent } from '../../workspace.component';

@Component({
  selector: 'app-workspace-cannibalization-details',
  standalone: true,
  imports: [CommonModule],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './workspace-cannibalization.component.html'
})
export class WorkspaceCannibalizationDetailsComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;
}
