import { CommonModule } from '@angular/common';
import { Component, Input, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import type { WorkspaceComponent } from '../../workspace.component';

@Component({
  selector: 'app-workspace-optimization-queue',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LucideAngularModule],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './workspace-optimization-queue.component.html'
})
export class WorkspaceOptimizationQueueComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;
}
