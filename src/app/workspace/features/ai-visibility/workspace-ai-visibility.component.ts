import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  OnInit,
  ViewEncapsulation,
  computed,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize, switchMap } from 'rxjs';
import { LucideAngularModule } from 'lucide-angular';
import {
  AiBusinessProfile,
  AiPromptIntent,
  AiVisibilityDashboard,
  AiVisibilityPrompt,
  AiVisibilityPromptRun,
  AiVisibilityProvider,
  AiVisibilityRunDetail,
  ApiService,
  KeywordPageMapping,
  SeoAnalysis
} from '../../../api.service';

@Component({
  selector: 'app-workspace-ai-visibility',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './workspace-ai-visibility.component.html',
  styleUrls: ['./workspace-ai-visibility.component.css']
})
export class WorkspaceAiVisibilityComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(false);
  readonly savingBusiness = signal(false);
  readonly generatingPrompts = signal(false);
  readonly runningPrompts = signal(false);
  readonly dashboard = signal<AiVisibilityDashboard | null>(null);
  readonly prompts = signal<AiVisibilityPrompt[]>([]);
  readonly providers = signal<AiVisibilityProvider[]>([]);
  readonly recentRuns = signal<AiVisibilityPromptRun[]>([]);
  readonly selectedRunDetail = signal<AiVisibilityRunDetail | null>(null);
  readonly queueingReviewRun = signal('');
  readonly gscAnalysis = signal<SeoAnalysis | null>(null);
  readonly selectedPromptIds = signal<string[]>([]);
  readonly error = signal('');
  readonly message = signal('');
  readonly businessName = signal('');
  readonly aliasesText = signal('');
  readonly websiteUrl = signal('');
  readonly industryCategory = signal('');
  readonly city = signal('');
  readonly neighborhood = signal('');
  readonly competitorsText = signal('');
  readonly publicBusinessId = signal('');
  readonly customPromptText = signal('');
  readonly promptIntent = signal<AiPromptIntent>('best');
  readonly generatorIntent = signal<AiPromptIntent | 'all'>('all');
  readonly repeatCount = signal(1);
  readonly selectedSnippetUrl = signal('');
  readonly proposedTitle = signal('');
  readonly proposedDescription = signal('');

  readonly snippetRouteOptions = computed(() => {
    const analysis = this.gscAnalysis();
    if (!analysis?.hasSearchData) {
      return [];
    }

    const pages = new Map<string, {
      page: KeywordPageMapping;
      queries: string[];
    }>();
    for (const cluster of analysis.keywordClusters) {
      for (const page of cluster.pages) {
        const existing = pages.get(page.url);
        const queries = cluster.topQueries.map(query => query.query);
        if (!existing || page.impressions > existing.page.impressions) {
          pages.set(page.url, { page, queries });
        } else {
          existing.queries = [...new Set([...existing.queries, ...queries])];
        }
      }
    }
    return [...pages.values()].sort((first, second) =>
      second.page.impressions - first.page.impressions
    );
  });

  readonly selectedSnippet = computed(() =>
    this.snippetRouteOptions().find(
      item => item.page.url === this.selectedSnippetUrl()
    ) ?? null
  );
  readonly referralDays = computed(() => {
    const days = new Map<string, number>();
    for (const referral of this.dashboard()?.referralTrend ?? []) {
      days.set(referral.date, (days.get(referral.date) ?? 0) + referral.count);
    }
    return [...days.entries()]
      .map(([date, visits]) => ({ date, visits }))
      .sort((first, second) => first.date.localeCompare(second.date));
  });
  readonly referralSnippet = computed(() => {
    const publicId = this.publicBusinessId();
    return publicId ? this.api.aiReferralBeaconSnippet(publicId) : '';
  });
  readonly runnableProviders = computed(() =>
    this.providers().filter(provider =>
      provider.credentialsConfigured &&
      provider.status !== 'adapter_unavailable' &&
      provider.status !== 'not_configured'
    )
  );
  readonly configuredProviderCount = computed(() =>
    this.runnableProviders().length
  );
  readonly referralVisitTotal = computed(() =>
    (this.dashboard()?.referralTrend ?? []).reduce((total, day) => total + day.count, 0)
  );

  readonly promptIntents: { value: AiPromptIntent; label: string }[] = [
    { value: 'best', label: 'Best options' },
    { value: 'near_me', label: 'Near me' },
    { value: 'cheap', label: 'Affordable options' },
    { value: 'open_now', label: 'Open now' },
    { value: 'vs_competitor', label: 'Compare with competitors' },
    { value: 'use_case', label: 'Use-case discovery' }
  ];

  ngOnInit(): void {
    this.loadAll();
    this.api.seoAnalysis()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: analysis => {
          this.gscAnalysis.set(analysis);
          const firstPage = this.snippetRouteOptions()[0];
          if (firstPage && !this.selectedSnippetUrl()) {
            this.selectSnippetRoute(firstPage.page.url);
          }
        }
      });
  }

  loadAll(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.aiVisibilityBusiness()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: business => {
          if (business) {
            this.applyBusiness(business);
          }
          this.loadDashboardAndPrompts();
        },
        error: error => {
          this.error.set(this.errorMessage(error, 'Could not load the AI visibility profile.'));
          this.loadDashboardAndPrompts();
        }
      });
  }

  saveBusiness(): void {
    const businessName = this.businessName().trim();
    const city = this.city().trim();
    const websiteUrl = this.websiteUrl().trim();
    if (!businessName || !city || !websiteUrl) {
      this.error.set('Business name, city, and website URL are required.');
      return;
    }

    this.error.set('');
    this.message.set('');
    this.savingBusiness.set(true);
    const business: AiBusinessProfile = {
      businessName,
      aliases: this.parseList(this.aliasesText()),
      websiteUrl,
      industryCategory: this.industryCategory().trim(),
      city,
      neighborhood: this.neighborhood().trim(),
      competitors: this.parseList(this.competitorsText())
    };
    this.api.saveAiVisibilityBusiness(business)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.savingBusiness.set(false))
      )
      .subscribe({
        next: saved => {
          this.applyBusiness(saved);
          this.message.set('Business profile saved. Future prompt runs will use these location and alias details.');
        },
        error: error => this.error.set(this.errorMessage(error, 'Could not save the business profile.'))
      });
  }

  generatePrompts(): void {
    this.error.set('');
    this.message.set('');
    this.generatingPrompts.set(true);
    const intent = this.generatorIntent();
    this.api.generateAiVisibilityPrompts({
      ...(intent === 'all' ? {} : { intent }),
      count: 12
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.generatingPrompts.set(false))
      )
      .subscribe({
        next: generated => {
          this.mergePrompts(generated);
          this.message.set(`${generated.length} localized prompts added for review.`);
        },
        error: error => this.error.set(this.errorMessage(error, 'Could not generate prompts.'))
      });
  }

  addCustomPrompt(): void {
    const text = this.customPromptText().trim();
    if (!text) {
      this.error.set('Enter a prompt before adding it.');
      return;
    }

    this.error.set('');
    this.message.set('');
    this.api.addAiVisibilityPrompt({
      text,
      intent: this.promptIntent()
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: prompt => {
          this.mergePrompts([prompt]);
          this.customPromptText.set('');
          this.message.set('Custom prompt added.');
        },
        error: error => this.error.set(this.errorMessage(error, 'Could not add the custom prompt.'))
      });
  }

  togglePrompt(promptId: string): void {
    const selected = this.selectedPromptIds();
    this.selectedPromptIds.set(
      selected.includes(promptId)
        ? selected.filter(id => id !== promptId)
        : [...selected, promptId]
    );
  }

  runSelectedPrompts(): void {
    const promptIds = this.selectedPromptIds();
    if (!promptIds.length) {
      this.error.set('Select at least one prompt to run.');
      return;
    }

    const providers = this.runnableProviders().map(provider => provider.provider);
    if (!providers.length) {
      this.error.set('No AI provider has both configured credentials and a registered adapter. Ask the administrator to configure an authorized provider before running prompts.');
      return;
    }

    this.error.set('');
    this.message.set('');
    this.runningPrompts.set(true);
    this.api.runAiVisibilityPrompts({
      promptIds,
      providers,
      repeatCount: this.repeatCount()
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.runningPrompts.set(false))
      )
      .subscribe({
        next: result => {
          const completed = result.runs.filter(run => run.status === 'completed').length;
          const failed = result.runs.filter(run => run.status !== 'completed').length;
          this.recentRuns.set(result.runs);
          this.selectedRunDetail.set(null);
          this.message.set(`${result.note} ${completed} completed; ${failed} failed or unavailable.`);
          this.loadDashboard();
        },
        error: error => this.error.set(this.errorMessage(error, 'The AI prompt run did not complete.'))
      });
  }

  viewRun(run: AiVisibilityPromptRun): void {
    if (run.status !== 'completed') {
      return;
    }

    this.error.set('');
    this.api.aiVisibilityRunDetail(run.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: detail => this.selectedRunDetail.set(detail),
        error: error => this.error.set(this.errorMessage(
          error,
          'Could not load the saved provider response.'
        ))
      });
  }

  queueRunReview(run: AiVisibilityPromptRun, kind: 'visibility' | 'citation'): void {
    if (run.status !== 'completed' || this.queueingReviewRun()) {
      return;
    }

    this.error.set('');
    this.message.set('');
    this.queueingReviewRun.set(run.id);
    this.api.createAiVisibilityReviewActionFromRun(run.id, kind)
      .pipe(
        switchMap(reviewAction =>
          this.api.createOptimizationActionFromAiVisibilityReview(reviewAction.id)
        ),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.queueingReviewRun.set(''))
      )
      .subscribe({
        next: action => this.message.set(
          `"${action.title}" was added as a draft in the Optimization Queue. Submit it there for human review.`
        ),
        error: error => this.error.set(this.errorMessage(
          error,
          'Could not add this observation to the Optimization Queue.'
        ))
      });
  }

  providerStateText(): string {
    const providers = this.providers();
    if (!providers.length) {
      return 'Provider availability is not reported by the backend.';
    }
    if (this.runnableProviders().length) {
      return 'Configured providers can be tested; the first successful response verifies current availability.';
    }
    return providers.some(provider => provider.credentialsConfigured)
      ? 'Credentials are configured, but no provider adapter is currently available.'
      : 'No provider credentials are configured. The dashboard will not invent visibility metrics.';
  }

  providerStatusText(provider: AiVisibilityProvider): string {
    if (provider.available) {
      return 'recently verified';
    }
    if (!provider.credentialsConfigured) {
      return 'not configured';
    }
    return provider.status === 'adapter_unavailable'
      ? 'adapter unavailable'
      : 'configured · run to verify';
  }

  referralBarHeight(visits: number): number {
    const peak = Math.max(...this.referralDays().map(day => day.visits), 1);
    return Math.max((visits / peak) * 100, visits > 0 ? 6 : 0);
  }

  async copyReferralSnippet(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.referralSnippet());
      this.message.set('AI referral tracking snippet copied.');
      this.error.set('');
    } catch {
      this.error.set('The snippet could not be copied. Select and copy the code manually.');
    }
  }

  selectSnippetRoute(url: string): void {
    this.selectedSnippetUrl.set(url);
    const selected = this.snippetRouteOptions().find(item => item.page.url === url);
    this.proposedTitle.set(selected?.page.title ?? '');
    this.proposedDescription.set('');
  }

  printReport(): void {
    window.print();
  }

  private loadDashboardAndPrompts(): void {
    this.loadDashboard();
    this.api.aiVisibilityProviders()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: providers => this.providers.set(providers),
        error: error => {
          this.providers.set([]);
          this.error.set(this.errorMessage(error, 'Could not load AI provider availability.'));
        }
      });
    this.api.aiVisibilityPrompts()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: prompts => {
          this.prompts.set(prompts);
          this.selectedPromptIds.set(
            this.selectedPromptIds().filter(id => prompts.some(prompt => prompt.id === id))
          );
        },
        error: error => this.error.set(this.errorMessage(error, 'Could not load the prompt library.'))
      });
  }

  private loadDashboard(): void {
    this.api.aiVisibilityDashboard()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: dashboard => this.dashboard.set(dashboard),
        error: error => {
          this.dashboard.set(null);
          this.error.set(this.errorMessage(error, 'Could not load AI visibility observations.'));
        }
      });
  }

  private applyBusiness(business: AiBusinessProfile): void {
    this.publicBusinessId.set(business.publicId ?? '');
    this.businessName.set(business.businessName);
    this.aliasesText.set((business.aliases ?? []).join(', '));
    this.websiteUrl.set(business.websiteUrl ?? '');
    this.industryCategory.set(business.industryCategory ?? '');
    this.city.set(business.city ?? '');
    this.neighborhood.set(business.neighborhood ?? '');
    this.competitorsText.set((business.competitors ?? []).join(', '));
  }

  private mergePrompts(incoming: AiVisibilityPrompt[]): void {
    const promptsById = new Map(this.prompts().map(prompt => [prompt.id, prompt]));
    for (const prompt of incoming) {
      promptsById.set(prompt.id, prompt);
    }
    this.prompts.set([...promptsById.values()].sort((first, second) =>
      first.intent.localeCompare(second.intent) || first.id.localeCompare(second.id)
    ));
    this.selectedPromptIds.set([
      ...new Set([...this.selectedPromptIds(), ...incoming.map(prompt => prompt.id)])
    ]);
  }

  private parseList(value: string): string[] {
    return [...new Set(value.split(',').map(item => item.trim()).filter(Boolean))];
  }

  private errorMessage(error: {
    error?: { error?: string; detail?: string };
  }, fallback: string): string {
    return error.error?.detail ?? error.error?.error ?? fallback;
  }
}
