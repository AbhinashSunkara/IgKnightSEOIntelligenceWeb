import { CommonModule } from '@angular/common';
import { Component, Input, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import type { WorkspaceComponent } from '../../workspace.component';

@Component({
  selector: 'app-workspace-outreach',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './workspace-outreach.component.html'
})
export class WorkspaceOutreachComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;
}
