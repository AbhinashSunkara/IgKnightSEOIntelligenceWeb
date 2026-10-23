import { CommonModule } from '@angular/common';
import { Component, Input, ViewEncapsulation, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import type { WorkspaceComponent } from './workspace.component';

@Component({
  selector: 'app-workspace-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LucideAngularModule],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './workspace-dashboard.component.html'
})
export class WorkspaceDashboardComponent {
  @Input({ required: true }) vm!: WorkspaceComponent;

  readonly selectedTrendDate = signal<string | null>(null);
  readonly selectedTrendDay = computed(() => {
    const days = this.vm.dashboardTrend();
    const selectedDate = this.selectedTrendDate();
    return days.find(day => day.date === selectedDate) ?? days.at(-1) ?? null;
  });

  selectTrendDay(date: string): void {
    this.selectedTrendDate.set(date);
  }

  dailyCtr(clicks: number, impressions: number): number | null {
    return impressions > 0 ? clicks / impressions * 100 : null;
  }
}
