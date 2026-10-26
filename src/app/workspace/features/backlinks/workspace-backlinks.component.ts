import { CommonModule } from '@angular/common';
import { Component, Input, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import type { WorkspaceComponent } from '../../workspace.component';

@Component({
  selector: 'app-workspace-backlinks',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LucideAngularModule],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './workspace-backlinks.component.html'
})
export class WorkspaceBacklinksComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;
}
