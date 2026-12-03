import { CommonModule } from '@angular/common';
import { Component, Input, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import type { WorkspaceComponent } from '../../workspace.component';

@Component({
  selector: 'app-workspace-setup',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../../styles/workspace.setup.css'],
  templateUrl: './workspace-setup.component.html'
})
export class WorkspaceSetupComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;
}
