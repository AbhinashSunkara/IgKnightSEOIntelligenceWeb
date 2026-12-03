import { CommonModule } from '@angular/common';
import { Component, DestroyRef, Input, OnInit, ViewEncapsulation, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { WorkspaceComponent } from '../../workspace.component';
import {
  ApiService,
  BrandedQueryClassification,
  ContentDeclineWatchlist,
  SearchOpportunityDigest
} from '../../../api.service';

@Component({
  selector: 'app-workspace-opportunities-details',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LucideAngularModule],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './workspace-opportunities.component.html'
})
export class WorkspaceOpportunitiesDetailsComponent implements OnInit {
  @Input({ required: true }) vm!: WorkspaceComponent;

  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly digest = signal<SearchOpportunityDigest | null>(null);
  readonly brandedQueries = signal<BrandedQueryClassification | null>(null);
  readonly declineWatchlist = signal<ContentDeclineWatchlist | null>(null);
  readonly v2Loading = signal(true);
  readonly v2Error = signal('');

  ngOnInit(): void {
    this.loadV2Insights();
  }

  loadV2Insights(): void {
    this.v2Loading.set(true);
    this.v2Error.set('');
    let remaining = 3;
    const requestDone = () => {
      remaining -= 1;
      if (remaining === 0) {
        this.v2Loading.set(false);
      }
    };

    this.api.searchOpportunityDigest()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: value => this.digest.set(value),
        error: error => this.recordError(error, 'Could not load the Search Opportunity Digest.'),
        complete: requestDone
      });
    this.api.brandedQueryClassification()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: value => this.brandedQueries.set(value),
        error: error => this.recordError(error, 'Could not classify Search Console queries.'),
        complete: requestDone
      });
    this.api.contentDeclineWatchlist()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: value => this.declineWatchlist.set(value),
        error: error => this.recordError(error, 'Could not load the content decline watchlist.'),
        complete: requestDone
      });
  }

  private recordError(error: { error?: { error?: string; detail?: string } }, fallback: string): void {
    this.v2Error.set(error.error?.detail ?? error.error?.error ?? fallback);
    this.v2Loading.set(false);
  }
}
