import { CommonModule } from '@angular/common';
import { Component, Input, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import type { WorkspaceComponent } from '../../workspace.component';

@Component({
  selector: 'app-workspace-billing',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './workspace-billing.component.html'
})
export class WorkspaceBillingComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;
}
