import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthSessionService } from '../auth-session.service';
import {
  ApiService,
  PublicAiVisibilityCheckRequest,
  PublicAiVisibilityCheckResponse
} from '../api.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit, OnDestroy {
  private readonly session = inject(AuthSessionService);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly document = inject(DOCUMENT);
  private faqSchemaScript: HTMLScriptElement | null = null;

  readonly homeFaqs = [
    {
      question: 'What is IgKnight Search Intelligence?',
      answer: 'IgKnight Search Intelligence is a web-based SEO platform that brings Google Search Console reporting, bounded website crawl checks, and review-first optimization workflows together.'
    },
    {
      question: 'Can I use IgKnight to review my Google Search Console performance?',
      answer: 'Yes. Connect a Google Search Console property you own or are authorized to manage to review its reported clicks, impressions, click-through rate, average position, queries, and pages. These are reported measurements, not forecasts.'
    },
    {
      question: 'Does IgKnight keyword research include search-volume forecasts?',
      answer: 'No. Keyword Research organizes the Search Console query rows available to your workspace and relates them to observed performance. It does not claim to provide third-party search-volume forecasts or every query people use.'
    },
    {
      question: 'What does the technical SEO audit check?',
      answer: 'A bounded site crawl reviews discovered pages for checks such as HTTP status, page metadata, canonical signals, sitemap and robots signals, and internal links. Coverage depends on which pages the crawl can discover and reach.'
    },
    {
      question: 'Does IgKnight guarantee higher Google rankings or AI citations?',
      answer: 'No. Search rankings and AI-generated answers change. IgKnight presents Search Console measurements, crawl observations, and sampled provider responses to help you decide what to review; it does not guarantee rankings, traffic, or citations.'
    },
    {
      question: 'Does IgKnight publish website changes automatically?',
      answer: 'No. IgKnight prepares recommendations and drafts for human review. Your team decides whether and when to apply changes to your website.'
    }
  ] as const;

  publicAiCheckForm: PublicAiVisibilityCheckRequest = {
    businessName: '',
    websiteUrl: '',
    industryCategory: '',
    city: '',
    neighborhood: ''
  };
  publicAiCheckBusy = false;
  publicAiCheckError = '';
  publicAiCheckResult: PublicAiVisibilityCheckResponse | null = null;

  ngOnInit(): void {
    if (this.session.isAuthenticated()) {
      void this.router.navigate(['/dashboard']);
      return;
    }

    this.addFaqStructuredData();
  }

  ngOnDestroy(): void {
    this.faqSchemaScript?.remove();
  }

  runPublicAiVisibilityCheck(): void {
    this.publicAiCheckError = '';
    this.publicAiCheckResult = null;
    if (!this.publicAiCheckForm.businessName.trim() ||
        !this.publicAiCheckForm.websiteUrl.trim() ||
        !this.publicAiCheckForm.city.trim()) {
      this.publicAiCheckError = 'Business name, website URL, and city are required.';
      return;
    }

    this.publicAiCheckBusy = true;
    this.api.publicAiVisibilityCheck({
      ...this.publicAiCheckForm,
      businessName: this.publicAiCheckForm.businessName.trim(),
      websiteUrl: this.publicAiCheckForm.websiteUrl.trim(),
      industryCategory: this.publicAiCheckForm.industryCategory.trim(),
      city: this.publicAiCheckForm.city.trim(),
      neighborhood: this.publicAiCheckForm.neighborhood.trim()
    }).subscribe({
      next: result => {
        this.publicAiCheckResult = result;
        this.publicAiCheckBusy = false;
      },
      error: error => {
        const unavailable = error?.error as Partial<PublicAiVisibilityCheckResponse> | undefined;
        if (unavailable?.status === 'unavailable') {
          this.publicAiCheckResult = {
            status: 'unavailable',
            message: unavailable.message ?? 'No provider observations are available.',
            observations: Array.isArray(unavailable.observations) ? unavailable.observations : []
          };
          this.publicAiCheckBusy = false;
          return;
        }
        this.publicAiCheckError =
          error?.error?.detail ??
          error?.error?.error ??
          'The free visibility check is unavailable right now. No AI observations were created.';
        this.publicAiCheckBusy = false;
      }
    });
  }

  private addFaqStructuredData(): void {
    this.faqSchemaScript = this.document.createElement('script');
    this.faqSchemaScript.id = 'home-faq-schema';
    this.faqSchemaScript.type = 'application/ld+json';
    this.faqSchemaScript.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: this.homeFaqs.map(faq => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer
        }
      }))
    });
    this.document.head.append(this.faqSchemaScript);
  }
}
