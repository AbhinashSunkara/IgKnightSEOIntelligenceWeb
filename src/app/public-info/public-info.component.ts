import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

type PublicInfoPage = 'about' | 'guide' | 'terms' | 'privacy';

interface GuideSection {
  id: string;
  number: string;
  title: string;
  purpose: string;
  steps: string[];
  note: string;
}

interface PolicySection {
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

@Component({
  selector: 'app-public-info',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './public-info.component.html',
  styleUrls: ['./public-info.component.css']
})
export class PublicInfoComponent {
  private readonly route = inject(ActivatedRoute);
  readonly page = signal<PublicInfoPage>('guide');

  readonly guideSections: GuideSection[] = [
    {
      id: 'overview',
      number: '01',
      title: 'Overview & reporting dates',
      purpose: 'Get oriented with your search performance, reporting window, data source, and internal impression goal.',
      steps: [
        'Read the reporting-period dates before comparing totals. Imported and live Search Console sources are labeled separately.',
        'Use the daily trend where available to understand movement within the selected period.',
        'Treat the 10,000-impressions-per-day goal as an internal target, not a forecast or a promise of ranking.'
      ],
      note: 'Google Search Console can delay recent data. Daily aggregate reports and detailed query/page reports have different coverage and should not be expected to sum identically.'
    },
    {
      id: 'setup',
      number: '02',
      title: 'Setup & data',
      purpose: 'Configure your website and connect its Google Search Console property for first-party search data.',
      steps: [
        'Save your brand name, public website URL, and same-host XML sitemap URL.',
        'Connect an authorized Google account, refresh its properties, and select the one matching your website.',
        'Set a date range and sync that property; confirm the dates before using the report.',
        'Optionally enable daily sync and check its status and last successful refresh.'
      ],
      note: 'Google may delay recent data. Daily sync covers the latest 30 complete days, ending three days ago. Only connect properties you are authorized to access.'
    },
    {
      id: 'technical-audit',
      number: '03',
      title: 'Technical audit & index coverage',
      purpose: 'Review crawl-time checks on public routes, then inspect selected URLs separately with Google URL Inspection.',
      steps: [
        'Run a quick crawl for up to 50 routes or queue one for 250 or 500. Review discovered and checked counts, warnings, and findings.',
        'Filter by status and severity, inspect the evidence, and verify important issues on the live page.',
        'Use Index coverage to inspect selected URLs with the connected Search Console property; this separate check uses Google API quota.',
        'Add a supported recommendation to the Optimization Queue for human review.'
      ],
      note: 'Up to 500 routes are discovered; a quick crawl checks 50, while queued crawls support 250 or 500. URL Inspection allows 25 URLs per batch and 100 per property per UTC day. It does not submit URLs for indexing, and crawl observations do not prove indexing.'
    },
    {
      id: 'cannibalization',
      number: '04',
      title: 'Cannibalization',
      purpose: 'Review queries where multiple pages appear, with verdicts and evidence to assess whether the overlap matters.',
      steps: [
        'Check the report source and dates, then review the summary. A no-overlap status means no competing queries were found in this report.',
        'Filter by verdict and expand a query to compare its pages, evidence, and suggested next step.',
        'Check each page’s purpose before deciding to differentiate, link, consolidate, or leave it unchanged.'
      ],
      note: 'Multiple URLs are a review signal, not proof of harmful cannibalization. Click headroom is illustrative, not a forecast. Do not merge or redirect pages based on overlap alone.'
    },
    {
      id: 'opportunities',
      number: '05',
      title: 'Opportunities',
      purpose: 'Review the Search Opportunity Digest, query/page opportunities, brand-query split, and observed content declines.',
      steps: [
        'Read each digest item’s source and evidence; Search Console and crawl observations are labeled separately.',
        'Use the branded/non-branded split as a name-matching heuristic and inspect the query samples for ambiguous terms.',
        'Review decline candidates only when the displayed Search Console periods are comparable, then inspect the affected page.',
        'Use the score as a sorting aid, then inspect the page and search intent. The opportunities table shows 10 records per page.',
        'Create a reviewable action only when the recommendation fits your site.'
      ],
      note: 'Opportunity scores are heuristics based on reported data. Brand matching may miss aliases or classify ambiguous terms incorrectly. A decline is an observed difference, not proof of cause. None of these metrics are search volume, keyword difficulty, traffic forecasts, or guaranteed ranking gains.'
    },
    {
      id: 'keyword-research',
      number: '06',
      title: 'Keyword research, topic clusters & competitors',
      purpose: 'Explore first-party Search Console queries, topic groups, and a visibility map, then inspect one competitor page alongside your checked page.',
      steps: [
        'Confirm the Search Console source and dates. Run a crawl to match report URLs with checked pages.',
        'In Keyword explorer, search, sort, and filter query rows by crawl mapping. Queries shows 10 rows per page; Topic groups are word-overlap clusters.',
        'Use “Where your search visibility concentrates” to explore the treemap: tile area represents impressions and color shows position or estimated click upside. Hide brand topics, select a tile for its metrics and top queries, or export CSV.',
        'Open Compare a competitor page, enter a full public page URL, and inspect one page at a time. Optionally select a checked IgKnight page.',
        'Review observed competitor metadata and headings alongside your own page details and first-party query evidence. Treat differences as ideas to validate, not instructions to copy.'
      ],
      note: 'Groups use shared words, not inferred intent; click upside is an estimate. Search Console metrics belong to your property. Competitor inspection observes one public page, respects robots.txt, and provides no rankings, traffic, search volume, or keyword difficulty.'
    },
    {
      id: 'search-measurements',
      number: '07',
      title: 'Search measurement',
      purpose: 'Compare two recorded Search Console measurement windows to observe how clicks, impressions, and page-level performance changed.',
      steps: [
        'Sync a query/page report for the period before a published change.',
        'After publishing, wait at least 3–7 days, then sync a separate, non-overlapping period after the change.',
        'Compare periods with query/page data and note publishing dates or other changes.',
        'Review the metrics and page changes across the selected windows.'
      ],
      note: 'A before/after difference is an observed association, not proof an edit caused the change. Search Console may delay recent data; use comparable windows and report coverage.'
    },
    {
      id: 'backlinks',
      number: '08',
      title: 'Backlinks',
      purpose: 'View the limited domain-level authority and referring-domain aggregate available from the configured Open Page Rank provider.',
      steps: [
        'Configure your website first and refresh provider data when the provider is available.',
        'Read the provider, retrieval date, data date, and coverage note alongside each returned metric.',
        'Use the result as a high-level signal and obtain a suitable authorized backlink dataset for link-level research.'
      ],
      note: 'Open Page Rank’s aggregate is not a complete backlink list or Google metric. Search Console does not supply a complete competitor backlink database. Provider availability, limits, and freshness apply.'
    },
    {
      id: 'geo-studio',
      number: '09',
      title: 'GEO Studio',
      purpose: 'Review page content and prepare people-first improvements that make answers, entities, evidence, and structure clearer.',
      steps: [
        'Fetch a page on your configured site and review its visible text, title, headings, metadata, and supported readiness observations.',
        'Use the brief and proposal fields as drafting support; substantiate claims and cite trustworthy sources where appropriate.',
        'Copy or transfer reviewed content through your normal publishing process, then inspect the published page.'
      ],
      note: 'Readiness checks do not measure AI citations or guarantee that a search or answer system will crawl, select, or cite your content.'
    },
    {
      id: 'ai-visibility',
      number: '10',
      title: 'AI Search Visibility',
      purpose: 'Run localized, reviewable prompt observations with configured AI providers and record first-party AI referral visits.',
      steps: [
        'Switch to AI Search in the workspace and save your business name, website, category, location, aliases, and competitors.',
        'Generate prompts or add your own, then remove irrelevant prompts and review the wording. Each prompt, provider, and repeat execution counts separately toward five new runs per account each UTC day; cached hourly results do not use the allowance.',
        'Interpret mention share and citations as observations from completed runs. Rank and sentiment are not currently inferred. Citation-gap signals mean source co-occurrence with mentions, not endorsement.',
        'Use the GSC-backed snippet workshop to edit and preview title/description drafts, then copy or export a Markdown handoff; it does not publish changes. Print report creates a browser print/PDF snapshot.',
        'The public visibility check makes up to three provider calls when configured, uses shared provider quota, and is rate-limited and cached. GA4 source sync is not included.'
      ],
      note: 'AI responses vary by provider, model, time, location, and prompt. Samples are not representative rankings, guaranteed citations, or forecasts. Provider access, pricing, caching, response coverage, and freshness affect the results; no metrics are fabricated when data is unavailable.'
    },
    {
      id: 'optimization-queue',
      number: '11',
      title: 'Optimization queue',
      purpose: 'Keep supported route recommendations and proposed content work in a human-reviewed workflow.',
      steps: [
        'Create a queue action from an evidence-backed recommendation and inspect its route, rationale, and sources.',
        'Edit and submit a draft for review; approve only after checking the actual change and any high-risk confirmation.',
        'Export approved work or generate a supported review-only patch, then apply it using your own approved publishing workflow.'
      ],
      note: 'Approval and export do not edit, deploy, or verify your website. Re-crawl or re-measure after you publish to observe the result.'
    },
    {
      id: 'outreach',
      number: '12',
      title: 'Outreach',
      purpose: 'Organize publications you personally researched, the evidence for relevance, and a draft you can adapt.',
      steps: [
        'Add the organization, its website, a relevant evidence page, and your specific reason for contacting it.',
        'Add contact details only when you have a legitimate source and reason to use them; generate or edit the draft.',
        'Review and personalize every message, send it yourself using your usual email client, and manually update the pipeline stage.'
      ],
      note: 'IgKnight does not discover or verify contacts, scrape email addresses, or send messages. Drafts are templates, not researched claims or guaranteed outreach outcomes.'
    },
    {
      id: 'billing',
      number: '13',
      title: 'Billing & subscriptions',
      purpose: 'Review the monthly plan, payment status, and renewal controls for your account.',
      steps: [
        'Open Account settings from the bottom of the workspace sidebar, then choose Manage subscription. The single global plan is ₹2,000 INR per month.',
        'Select Continue to secure checkout to open Razorpay Checkout. The plan is charged in INR; applicable taxes, bank/provider conversion, and fees may apply. Confirm the final amount and recurring-payment authorization in checkout. International recurring-payment availability depends on Razorpay and your payment method.',
        'After checkout, return to Billing and refresh the status. The backend records the plan against your signed-in user ID and enables access only after a verified Razorpay activation event; checkout authorization alone does not unlock features.',
        'Billing shows your current plan, included feature areas, provider subscription reference, payment confirmation state, and billing period. For an active subscription, select Cancel at period end to stop the next renewal; access remains through the displayed period end. Profile and sign-out options are also in Account settings.'
      ],
      note: 'Subscriptions renew monthly until cancelled. Workspace API requests are checked server-side against the authenticated user’s active subscription and entitlement snapshot; hiding or disabling a screen is not the access control. The current catalog has one full-access plan. Refund requests are handled manually by the operator and remain subject to applicable law and the operator’s published policy. Payment processing is provided by Razorpay; do not send card details to IgKnight support.'
    }
  ];

  readonly termsSections: PolicySection[] = [
    {
      title: 'About these terms',
      paragraphs: [
        'These terms describe use of IgKnight SEO + GEO Intelligence (the “Service”). By accessing or using the Service, you agree to these terms. If you do not agree, do not use the Service.',
        'The Service operator and any applicable business identity should be identified in the deployment where the Service is offered. The operator is responsible for publishing accurate contact, jurisdiction, and consumer-rights information.'
      ]
    },
    {
      title: 'Eligibility and your account',
      paragraphs: [
        'You must be permitted to use the Service under the laws that apply to you. Keep your sign-in credentials and verification codes private, use an accurate account email, and tell the Service operator if you suspect unauthorized account access.',
        'You are responsible for activity performed through your account and for keeping your account and connected third-party accounts secure.'
      ]
    },
    {
      title: 'Acceptable use and authorization',
      paragraphs: [
        'Use the Service only for lawful purposes and only with websites, Search Console properties, datasets, and third-party accounts that you own or are authorized to access.',
        'Do not attempt to bypass access controls or usage limits, interfere with the Service, submit malicious content, misuse personal information, or use outreach features for unlawful spam or harassment. Respect website terms, robots directives, provider terms, and applicable privacy and marketing laws.'
      ]
    },
    {
      title: 'Data, integrations, and your content',
      paragraphs: [
        'You retain responsibility for the content, URLs, reports, contact information, and other material you submit. You grant the Service the limited permission needed to store and process that material to provide the features you request.',
        'Google Search Console and other integrations are subject to their providers’ own terms, permissions, availability, quotas, and data limitations. Disconnecting an integration stops future access through that connection; it may not itself delete previously stored Service data.',
        'You must have a lawful basis and appropriate permission before storing another person’s contact details or using an outreach draft. You are responsible for checking and personalizing drafts before sending them.'
      ]
    },
    {
      title: 'Subscription billing',
      paragraphs: [
        'Where paid subscriptions are offered, the single global plan is ₹2,000 INR per month. Applicable taxes are additional. For international payments, the customer’s bank or payment provider may convert the INR charge to local currency or add fees. International recurring-payment availability depends on Razorpay and the payment method. Confirm the final amount and payment-method requirements in Razorpay Checkout before authorizing payment.',
        'Subscriptions renew automatically each month until cancelled. You may request cancellation from Account settings > Manage subscription; cancellation is scheduled at the end of the current billing period, and no further renewal should be charged after that period. The current subscription remains in effect through the period end. The configured Razorpay subscription has a maximum of 120 monthly cycles.',
        'A provider-confirmed active subscription is required for workspace access. The service associates the subscription with the authenticated account ID and stores the plan, entitlement snapshot, provider subscription/customer references, status, billing period, and payment reference needed to manage access. IgKnight does not store full card details.',
        'Payment processing is provided by Razorpay under its terms. Refund requests are handled manually by the operator, subject to applicable law and any published refund policy. The operator must publish support and refund-contact details before accepting live payments.'
      ]
    },
    {
      title: 'Research, recommendations, and limitations',
      paragraphs: [
        'The Service provides observations, calculations, drafts, and decision-support tools. These may be incomplete, delayed, limited by crawl coverage, provider coverage, reporting thresholds, or changing third-party behavior. Review sources and dates before relying on results.',
        'Search metrics and provider figures are not guarantees of future results. Recommendations and readiness signals do not guarantee rankings, traffic, indexing, backlinks, or AI citations. You decide whether to implement any suggestion.',
        'Unless a feature explicitly reports a verified integration result, creating, approving, or exporting a suggestion does not mean it was applied to your website. You remain responsible for reviewing, testing, publishing, and monitoring website changes.'
      ]
    },
    {
      title: 'Service availability and changes',
      paragraphs: [
        'Features and integrations may change, be interrupted, or become unavailable, including when a third-party provider changes its service or limits. The operator should provide notice where required by applicable law.',
        'The current product may be operated locally or through a separately configured hosted deployment. Availability, data location, backups, support, and service commitments depend on the actual deployment and should be confirmed with its operator.'
      ]
    },
    {
      title: 'Suspension and termination',
      paragraphs: [
        'The operator may restrict or suspend access when reasonably necessary to protect the Service, users, or third parties, respond to misuse, or comply with law. Any notice or appeal process depends on the actual operator and applicable law.',
        'You may stop using the Service at any time. Account closure and deletion of stored data are subject to the controls and process provided by the operator and applicable legal retention requirements.'
      ]
    },
    {
      title: 'Disclaimers and liability',
      paragraphs: [
        'To the extent permitted by applicable law, the Service is provided on an “as available” basis without a promise that it will be uninterrupted, error-free, or suitable for a particular business decision. Nothing in these terms removes rights that cannot legally be excluded.',
        'To the extent permitted by law, the operator is not responsible for indirect or consequential loss arising from use of the Service or decisions based on its output. This section must be adapted to the operator’s jurisdiction and cannot override mandatory legal protections.'
      ]
    },
    {
      title: 'Changes and contact',
      paragraphs: [
        'The operator may update these terms when the Service or legal requirements change. The published version should show its effective date, and material changes should be communicated where required.',
        'For questions about these terms, use the support or contact channel published by the organization operating your IgKnight deployment. The operator should add its legal name and a monitored contact address before offering the Service publicly.'
      ]
    }
  ];

  readonly privacySections: PolicySection[] = [
    {
      title: 'Who operates the Service',
      paragraphs: [
        'The organization operating the IgKnight deployment acts as the service provider and determines how account and workspace information is handled. Its legal name, privacy contact, and applicable data-controller or processor roles must be supplied by that operator.',
        'This notice describes product behavior implemented in the current application. Hosting configuration, applicable law, and the operator’s operational practices may add requirements that must be reflected before public launch.'
      ]
    },
    {
      title: 'Information handled',
      paragraphs: [
        'Depending on the features you use, the Service may handle the following categories of information:',
      ],
      bullets: [
        'Account information used by the separate Login API, such as email address, username, password credentials, and verification status. Password credentials are handled by that identity service, not by this SEO workspace API.',
        'Temporary browser sign-in and refresh tokens stored in session storage while you use the application.',
        'Workspace details such as your brand name, website and sitemap URLs, imported reports, Search Console measurements, crawl observations, findings, recommendations, and review workflow records.',
        'If you use AI Search Visibility, its business profile, saved prompts, provider/model run responses and citations, extracted mention observations, and referral-event aggregates.',
        'Google account tokens and selected property information when you authorize the Google integration. The backend protects stored Google tokens using its configured data-protection system.',
        'Outreach records that you create, which may include organization URLs, research notes, optional contact names or email addresses, pipeline stages, and draft messages.',
        'Subscription records such as selected currency, Razorpay subscription and payment references, verification time, subscription status, and billing-period dates. Card and bank credentials are entered with Razorpay and are not stored by this application.',
        'Technical request information needed to operate and secure the configured hosting environment. Exact server logs, analytics, cookies, and monitoring depend on deployment configuration.'
      ]
    },
    {
      title: 'How information is used',
      paragraphs: [
        'Workspace information is used to provide the features you request: authenticate access, store tenant-scoped records, analyze reports, crawl configured public pages within product limits, show source evidence, and maintain review workflows.',
        'Email and verification information is used by the separate Login API for account registration, sign-in, verification, and password recovery. Google data is accessed only after you connect an account and select an authorized property.',
        'Outreach drafts are generated from fields you enter in the workspace. The application does not send those drafts or automatically discover contact details.'
      ]
    },
    {
      title: 'Storage, access, and security',
      paragraphs: [
        'The current product supports a locally operated SQLite setup and a separately configured PostgreSQL hosted setup. Workspace records are scoped to the authenticated account in the API. The actual storage location and administrators with infrastructure access depend on the deployment.',
        'Security measures implemented in the application include authenticated API access, tenant-scoped workspace queries, and backend protection for stored Google tokens. No online service can promise perfect security; operators must also configure secure hosting, secret management, backups, access controls, and monitoring.',
        'Sign-in tokens are kept in browser session storage and removed when you sign out or the session is cleared. Do not use a shared or untrusted device to access sensitive workspace data.'
      ]
    },
    {
      title: 'Providers and sharing',
      paragraphs: [
        'When enabled, the application communicates with the Login API, Google Search Console, and optionally the configured Open Page Rank provider. For subscriptions, Razorpay receives the information necessary to create and process the recurring payment; its checkout, privacy notice, and terms apply to payment processing.',
        'AI prompt text and business/location details are sent to the AI providers configured by the operator when you request a run. Provider terms, data handling, availability, usage limits, and possible charges apply. Do not include personal or confidential information in prompts.',
        'The Service does not describe Search Console data as a competitor backlink database, nor does it represent unconfigured paid SEO providers as active. Public page fetching and crawls send requests to the URLs you ask the Service to inspect.',
        'The operator should document any additional hosting, email, logging, analytics, support, or subprocessors actually enabled in its deployment. This notice does not assert that unconfigured services are used.'
      ]
    },
    {
      title: 'Retention and your choices',
      paragraphs: [
        'Workspace records remain in the configured database until they are removed under the deployment’s supported administrative process or according to applicable retention requirements. The current interface does not provide a complete self-service account and data deletion workflow.',
        'You can disconnect Google from the integration controls; this removes the locally stored Google connection but does not necessarily erase Search Console measurements or other workspace records already saved. Signing out clears browser session tokens but does not delete account or workspace records.',
        'For access, correction, deletion, or other privacy requests, contact the organization operating your deployment through its published support channel. The operator must provide a suitable process and respond as required by applicable law.'
      ]
    },
    {
      title: 'Children and sensitive information',
      paragraphs: [
        'The Service is a business and website-management tool and is not designed for children. Do not submit sensitive personal information or information about other people unless it is necessary, lawful, and supported by the applicable privacy safeguards.'
      ]
    },
    {
      title: 'International use and updates',
      paragraphs: [
        'If the Service is hosted or accessed across borders, information may be processed in the regions used by the operator and its configured providers. The operator must disclose applicable transfer safeguards where required.',
        'This notice may be updated as product behavior or deployment changes. The operator should publish an effective date and provide notice of material changes when required by law.'
      ]
    },
    {
      title: 'Privacy contact',
      paragraphs: [
        'For privacy questions or requests, use the contact channel published by the organization operating your IgKnight deployment. Before public launch, the operator must replace this instruction with a monitored privacy contact and add its legal identity, hosting regions, retention schedules, and any enabled subprocessors.'
      ]
    }
  ];

  constructor() {
    this.route.data.subscribe(data => {
      const requestedPage = data['page'];
      this.page.set(
        requestedPage === 'about' || requestedPage === 'terms' || requestedPage === 'privacy'
          ? requestedPage
          : 'guide'
      );
    });
  }

  currentPolicySections(): PolicySection[] {
    return this.page() === 'terms' ? this.termsSections : this.privacySections;
  }

  policyAnchor(title: string): string {
    return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
}
