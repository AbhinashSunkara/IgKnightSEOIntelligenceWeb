import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

type PublicInfoPage = 'guide' | 'terms' | 'privacy';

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
  template: `
    <main class="info-page">
      <header class="info-header">
        <a class="brand" routerLink="/" aria-label="IgKnight home">
          <span class="brand-mark">I</span>
          <span>IgKnight <small>SEARCH INTELLIGENCE</small></span>
        </a>
        <nav>
          <a routerLink="/guide" routerLinkActive="active">Product guide</a>
          <a routerLink="/terms" routerLinkActive="active">Terms</a>
          <a routerLink="/privacy" routerLinkActive="active">Privacy</a>
        </nav>
        <a class="header-action" routerLink="/login">Open workspace <span>↗</span></a>
      </header>

      <ng-container *ngIf="page() === 'guide'; else policyPage">
        <section class="info-hero guide-hero">
          <p class="eyebrow"><i></i> THE IGKNIGHT FIELD GUIDE</p>
          <h1>A practical guide to <em>better search decisions.</em></h1>
          <p>Learn what each workspace does, where its information comes from, and how to use the evidence without mistaking an estimate for a fact.</p>
          <div class="hero-meta"><span>START HERE</span><i></i><span>WORK THROUGH THE STEPS</span><i></i><span>REVIEW BEFORE YOU ACT</span></div>
        </section>

        <section class="guide-start">
          <div>
            <span class="start-icon">01</span>
            <h2>Set up your evidence first</h2>
            <p>The quality of recommendations depends on the data you connect and the pages you have actually checked.</p>
          </div>
          <ol>
            <li><b>Configure your website</b><span>In Setup &amp; data, save the brand, public site URL, and same-site sitemap.</span></li>
            <li><b>Connect Search Console or import a report</b><span>Use a property you are authorized to access. Confirm the property and report dates.</span></li>
            <li><b>Run a technical crawl</b><span>Check the discovered routes and crawl coverage before interpreting audit findings.</span></li>
            <li><b>Choose one improvement and measure it</b><span>Record a baseline, review the proposed work, publish using your normal site process, then compare a later period.</span></li>
          </ol>
        </section>

        <section class="guide-directory" aria-label="Guide contents">
          <a *ngFor="let section of guideSections" [href]="'#' + section.id">
            <span>{{ section.number }}</span><b>{{ section.title }}</b><i>↓</i>
          </a>
        </section>

        <section class="guide-sections">
          <article class="guide-card" *ngFor="let section of guideSections" [id]="section.id">
            <div class="guide-card-index">{{ section.number }}</div>
            <div class="guide-card-content">
              <p class="eyebrow">WORKSPACE MODULE</p>
              <h2>{{ section.title }}</h2>
              <p class="guide-purpose">{{ section.purpose }}</p>
              <div class="guide-card-details">
                <div>
                  <h3>How to use it</h3>
                  <ol>
                    <li *ngFor="let step of section.steps">{{ step }}</li>
                  </ol>
                </div>
                <aside><b>Know the limits</b><p>{{ section.note }}</p></aside>
              </div>
            </div>
          </article>
        </section>

        <section class="guide-principles">
          <p class="eyebrow">A BETTER WAY TO WORK</p>
          <h2>Use the tool as a decision aid, not an oracle.</h2>
          <div>
            <p><b>Check the source.</b> Live Search Console data, imported reports, crawl observations, and provider aggregates are different kinds of evidence.</p>
            <p><b>Keep dates comparable.</b> Search data can be delayed. Compare equivalent date windows and avoid treating a partial report as a complete trend.</p>
            <p><b>Review the actual page.</b> A crawler sees a bounded snapshot. Confirm important findings in your CMS and on the live URL.</p>
            <p><b>Make one change at a time.</b> Record what changed and when, then use Search measurement to evaluate observed results—not to claim causation without evidence.</p>
          </div>
          <a class="primary-action" routerLink="/register">Create a workspace <span>→</span></a>
        </section>
      </ng-container>

      <ng-template #policyPage>
        <section class="info-hero policy-hero">
          <p class="eyebrow"><i></i> IGKNIGHT · {{ page() === 'terms' ? 'SERVICE TERMS' : 'DATA & PRIVACY' }}</p>
          <h1>{{ page() === 'terms' ? 'Terms of service' : 'Privacy, explained clearly.' }}</h1>
          <p>{{ page() === 'terms'
            ? 'The ground rules for using IgKnight SEO + GEO Intelligence.'
            : 'What information the product handles, why it is used, and the controls currently available.' }}</p>
          <div class="hero-meta"><span>LAST UPDATED</span><i></i><span>OCTOBER 23, 2026</span></div>
        </section>

        <section class="policy-review-note">
          <span>ℹ</span>
          <p><b>Important:</b> This is product-facing informational text, not legal advice. The service operator should have these terms and the privacy disclosures reviewed for the actual business, hosting region, providers, and applicable laws before public launch.</p>
        </section>

        <section class="policy-layout">
          <nav class="policy-index" aria-label="On this page">
            <b>ON THIS PAGE</b>
            <a *ngFor="let section of currentPolicySections()" [href]="'#' + policyAnchor(section.title)">{{ section.title }}</a>
          </nav>
          <div class="policy-content">
            <article *ngFor="let section of currentPolicySections()" [id]="policyAnchor(section.title)">
              <h2>{{ section.title }}</h2>
              <p *ngFor="let paragraph of section.paragraphs">{{ paragraph }}</p>
              <ul *ngIf="section.bullets?.length">
                <li *ngFor="let bullet of section.bullets">{{ bullet }}</li>
              </ul>
            </article>
          </div>
        </section>
      </ng-template>

      <section class="info-bottom">
        <div><p class="eyebrow">NEED A QUICK START?</p><h2>Follow the guide from setup to measurement.</h2></div>
        <a class="primary-action" routerLink="/guide">Explore the product guide <span>→</span></a>
      </section>
    </main>
  `,
  styles: [`
    :host{display:block;min-height:100vh;background:#fbfaf8;color:#1b2b42;font-family:Manrope,Arial,sans-serif}
    .info-page{min-height:100vh;overflow:hidden}
    .info-header{position:relative;z-index:2;display:flex;min-height:72px;align-items:center;justify-content:space-between;gap:18px;padding:0 max(calc((100vw - 1120px)/2),32px);border-bottom:1px solid #e6e8e8;background:#fff}
    .brand{display:flex;align-items:center;gap:9px;color:#21324a;font-size:13px;font-weight:800;text-decoration:none;white-space:nowrap}
    .brand>span:last-child{display:grid;gap:3px}.brand small{color:#8491a3;font-size:7px;letter-spacing:1px}
    .brand-mark{display:grid;width:31px;height:31px;place-items:center;border-radius:9px;background:#14243b;color:#ff9a5e;font-size:17px}
    .info-header nav{display:flex;align-items:center;gap:22px}
    .info-header nav a,.header-action{color:#6e7c90;font-size:10px;font-weight:700;text-decoration:none}
    .info-header nav a.active,.info-header nav a:hover,.header-action:hover{color:#c86636}
    .header-action span{margin-left:4px;color:#d97742}
    .info-hero{position:relative;max-width:1120px;padding:65px 32px 53px;margin:auto}
    .info-hero:after{position:absolute;z-index:0;top:-180px;right:35px;width:420px;height:420px;border:1px solid #e9e4dd;border-radius:50%;box-shadow:0 0 0 34px #ece8e222,0 0 0 70px #ece8e21a;content:"";pointer-events:none}
    .eyebrow{display:flex;align-items:center;gap:8px;color:#bd6940;font-family:'DM Mono',monospace;font-size:8px;font-weight:700;letter-spacing:1.2px}
    .eyebrow i{width:6px;height:6px;border-radius:50%;background:#ef8954}
    .info-hero h1{position:relative;z-index:1;max-width:780px;margin:18px 0 12px;color:#182a42;font-size:clamp(36px,5vw,54px);line-height:1.08;letter-spacing:-2.3px}
    .info-hero h1 em{color:#d97948;font-style:normal}
    .info-hero>p:not(.eyebrow){position:relative;z-index:1;max-width:650px;color:#738197;font-size:12px;line-height:1.8}
    .hero-meta{display:flex;align-items:center;gap:10px;margin-top:22px;color:#8792a1;font-family:'DM Mono',monospace;font-size:7px;font-weight:700;letter-spacing:.8px}
    .hero-meta i{width:3px;height:3px;border-radius:50%;background:#dc8352}
    .guide-start{display:grid;grid-template-columns:.8fr 1.2fr;gap:42px;max-width:1056px;padding:23px 25px;margin:0 auto 22px;border:1px solid #e6e7e4;border-radius:12px;background:#fff;box-shadow:0 8px 28px #21304708}
    .start-icon{display:grid;width:35px;height:35px;place-items:center;border-radius:10px;background:#fff0e4;color:#c86b3a;font-family:'DM Mono',monospace;font-size:10px;font-weight:700}
    .guide-start h2{margin:13px 0 7px;font-size:17px;letter-spacing:-.5px}
    .guide-start>div>p{color:#788599;font-size:10px;line-height:1.65}
    .guide-start ol{display:grid;gap:13px;margin:0;padding:0;list-style:none;counter-reset:start}
    .guide-start li{display:grid;gap:3px;padding-left:29px;position:relative;counter-increment:start}
    .guide-start li:before{position:absolute;left:0;top:0;color:#d27746;font-family:'DM Mono',monospace;font-size:9px;font-weight:700;content:"0" counter(start)}
    .guide-start li b{font-size:10px;color:#34445b}
    .guide-start li span{font-size:9px;color:#7e899a;line-height:1.55}
    .guide-directory{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;max-width:1056px;margin:0 auto 34px}
    .guide-directory a{display:grid;grid-template-columns:24px 1fr 12px;align-items:center;gap:7px;min-height:49px;padding:8px 10px;border:1px solid #e8e9e7;border-radius:8px;background:#fff;color:#3c4a5e;text-decoration:none}
    .guide-directory a:hover{border-color:#edc5a9;background:#fffaf5}
    .guide-directory a>span{color:#ce7241;font-family:'DM Mono',monospace;font-size:8px;font-weight:700}
    .guide-directory b{font-size:9px;line-height:1.35}.guide-directory i{color:#a0aaba;font-size:11px;font-style:normal}
    .guide-sections{display:grid;gap:12px;max-width:1056px;margin:0 auto}
    .guide-card{display:grid;grid-template-columns:68px 1fr;gap:18px;padding:22px;border:1px solid #e7e8e6;border-radius:11px;background:#fff;scroll-margin-top:18px}
    .guide-card-index{display:grid;width:46px;height:46px;place-items:center;border:1px solid #f0d8c6;border-radius:12px;background:#fff8f1;color:#c96d3b;font-family:'DM Mono',monospace;font-size:12px;font-weight:700}
    .guide-card-content>.eyebrow{margin:2px 0 7px;font-size:7px}
    .guide-card h2{margin:0;color:#25364e;font-size:17px;letter-spacing:-.4px}
    .guide-purpose{max-width:760px;margin:7px 0 15px;color:#738096;font-size:10px;line-height:1.65}
    .guide-card-details{display:grid;grid-template-columns:1.25fr .75fr;gap:14px}
    .guide-card-details h3{margin:0 0 8px;color:#59677c;font-size:9px;text-transform:uppercase;letter-spacing:.65px}
    .guide-card-details ol{display:grid;gap:6px;margin:0;padding-left:17px;color:#59677c;font-size:9px;line-height:1.55}
    .guide-card-details li::marker{color:#d57947;font-weight:700}
    .guide-card-details aside{align-self:start;padding:12px;border:1px solid #e8edf2;border-radius:8px;background:#f7f9fb}
    .guide-card-details aside b{color:#42536a;font-size:9px}
    .guide-card-details aside p{margin:5px 0 0;color:#738095;font-size:9px;line-height:1.6}
    .guide-principles{max-width:1056px;padding:25px;margin:22px auto 45px;border-radius:12px;background:#172a43;color:#fff}
    .guide-principles>.eyebrow{color:#ffb181}
    .guide-principles h2{max-width:630px;margin:12px 0 17px;font-size:21px;letter-spacing:-.6px}
    .guide-principles>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 20px;margin-bottom:18px}
    .guide-principles>div p{margin:0;color:#bdcada;font-size:9px;line-height:1.65}
    .guide-principles>div b{color:#fff}
    .primary-action{display:inline-flex;min-height:37px;align-items:center;justify-content:center;gap:13px;padding:0 13px;border-radius:7px;background:#f79561;color:#1d3047;font-size:9px;font-weight:800;text-decoration:none}
    .primary-action:hover{background:#ffad7f}
    .policy-hero{padding-bottom:35px}
    .policy-hero h1{font-size:clamp(34px,4.5vw,48px)}
    .policy-review-note{display:flex;gap:10px;max-width:1056px;padding:12px 15px;margin:0 auto 22px;border:1px solid #f0dfc9;border-radius:8px;background:#fff8ef;color:#765d40}
    .policy-review-note>span{color:#c27a3d;font-weight:800}
    .policy-review-note p{margin:0;font-size:9px;line-height:1.65}
    .policy-review-note b{color:#60482f}
    .policy-layout{display:grid;grid-template-columns:205px minmax(0,1fr);gap:35px;max-width:1056px;margin:0 auto 44px}
    .policy-index{position:sticky;top:18px;display:grid;align-content:start;gap:10px;height:max-content;padding:15px;border:1px solid #e7e9e7;border-radius:9px;background:#fff}
    .policy-index b{margin-bottom:3px;color:#8792a1;font-family:'DM Mono',monospace;font-size:7px;letter-spacing:1px}
    .policy-index a{color:#647389;font-size:9px;line-height:1.4;text-decoration:none}
    .policy-index a:hover{color:#c86636}
    .policy-content{display:grid;gap:10px}
    .policy-content article{padding:18px 20px;border:1px solid #e7e9e7;border-radius:9px;background:#fff;scroll-margin-top:18px}
    .policy-content h2{margin:0 0 10px;color:#2a3b53;font-size:14px}
    .policy-content p,.policy-content li{color:#68778c;font-size:9px;line-height:1.75}
    .policy-content p{margin:6px 0}
    .policy-content ul{display:grid;gap:4px;padding-left:18px}
    .info-bottom{display:flex;max-width:1056px;align-items:center;justify-content:space-between;gap:18px;padding:22px 25px;margin:0 auto 34px;border:1px solid #e8e8e4;border-radius:11px;background:#fff}
    .info-bottom h2{margin-top:6px;color:#263750;font-size:17px;letter-spacing:-.4px}
    @media(max-width:900px){.info-header{padding-inline:22px}.info-hero{padding-inline:24px}.guide-start,.guide-directory,.guide-sections,.guide-principles,.policy-review-note,.policy-layout,.info-bottom{margin-left:22px;margin-right:22px}.guide-directory{grid-template-columns:repeat(3,minmax(0,1fr))}}
    @media(max-width:650px){.info-header{min-height:65px;flex-wrap:wrap;gap:9px;padding:11px 16px}.info-header nav{order:3;width:100%;justify-content:center;padding-top:8px;border-top:1px solid #edf0f2}.info-header nav a{font-size:9px}.header-action{font-size:9px}.info-hero{padding:42px 19px 32px}.info-hero h1{font-size:37px;letter-spacing:-1.5px}.info-hero:after{right:-190px;width:340px;height:340px}.guide-start{grid-template-columns:1fr;gap:20px;padding:18px;margin-inline:14px}.guide-directory{grid-template-columns:repeat(2,minmax(0,1fr));margin-inline:14px}.guide-sections,.guide-principles{margin-inline:14px}.guide-card{grid-template-columns:38px 1fr;gap:10px;padding:15px}.guide-card-index{width:34px;height:34px;border-radius:9px;font-size:9px}.guide-card h2{font-size:15px}.guide-card-details{grid-template-columns:1fr}.guide-principles{padding:19px}.guide-principles>div{grid-template-columns:1fr}.policy-review-note,.policy-layout,.info-bottom{margin-inline:14px}.policy-layout{grid-template-columns:1fr;gap:12px}.policy-index{position:static;grid-template-columns:repeat(2,minmax(0,1fr))}.policy-index b{grid-column:1/-1}.policy-content article{padding:15px}.info-bottom{align-items:flex-start;flex-direction:column;padding:19px}.info-bottom h2{font-size:15px}}
    .info-header nav a,.header-action{font-size:12px}
    .hero-meta{font-size:9px}
    .guide-start>div>p,.guide-start li b,.guide-start li span,
    .guide-directory b,.guide-purpose,.guide-card-details h3,
    .guide-card-details ol,.guide-card-details aside b,
    .guide-card-details aside p,.guide-principles>div p{font-size:12px}
    .guide-directory a>span{font-size:10px}
    .guide-card-content>.eyebrow,.guide-principles>.eyebrow{font-size:9px}
    .primary-action{font-size:11px}
    .policy-review-note p,.policy-index a,.policy-content p,
    .policy-content li{font-size:12px}
    .policy-index b{font-size:9px}
    .policy-content h2{font-size:16px}
    @media(max-width:650px){
      .info-header nav a,.header-action{font-size:11px}
      .info-hero>p:not(.eyebrow){font-size:13px}
      .info-bottom .primary-action{font-size:11px}
    }
  `]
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
      purpose: 'Tell IgKnight which public website you manage and choose the first-party search evidence the workspace can analyze.',
      steps: [
        'Enter your brand name, website URL, and same-host XML sitemap URL, then save.',
        'Connect an authorized Google account and select the matching Search Console property, or import a compatible Search Console CSV.',
        'For CSV imports, choose the report dimension type and review the preview, rejected rows, and any measurement-period fields.'
      ],
      note: 'Only connect properties and datasets you are authorized to use. Data imported into the workspace is not automatically verified against Google.'
    },
    {
      id: 'technical-audit',
      number: '03',
      title: 'Technical audit & index coverage',
      purpose: 'Inspect a bounded inventory of public routes for technical signals and review Google URL Inspection evidence when authorized.',
      steps: [
        'Run a crawl for your configured site and review the discovered route count, checked count, warnings, and open findings.',
        'Filter findings by status and severity; open the evidence and verify important issues on the actual page.',
        'Use Index coverage to inspect selected URLs with the authorized Search Console API, respecting the displayed request limits.'
      ],
      note: 'A crawl discovers up to 500 routes and checks up to 50 per run. Unchecked routes are not verified, and a crawl observation alone does not prove Google indexing.'
    },
    {
      id: 'cannibalization',
      number: '04',
      title: 'Cannibalization',
      purpose: 'Surface queries where multiple pages appear in the query/page report so you can decide whether the overlap merits attention.',
      steps: [
        'Import or sync query + page data for the correct property and reporting window.',
        'Review each query alongside the observed URLs and their clicks, impressions, and average positions.',
        'Check each page’s purpose and content before deciding to differentiate, link, consolidate, or leave the pages as they are.'
      ],
      note: 'Multiple URLs for a query are a review signal, not proof of harmful cannibalization. Do not merge pages or redirect URLs based on overlap alone.'
    },
    {
      id: 'opportunities',
      number: '05',
      title: 'Opportunities',
      purpose: 'Prioritize queries and pages already appearing in your first-party performance data.',
      steps: [
        'Review the query, ranking page, impressions, clicks, CTR, and average position where those observations are available.',
        'Use the score as a sorting aid, then inspect the page and search intent yourself.',
        'Open a relevant item in GEO Studio or create a reviewable action when the recommendation fits your site.'
      ],
      note: 'Opportunity scores are heuristics based on reported data. They are not search volume, keyword difficulty, traffic forecasts, or guaranteed ranking gains.'
    },
    {
      id: 'keyword-research',
      number: '06',
      title: 'Keyword & competitor research',
      purpose: 'Explore your first-party Search Console queries and compare one public competitor page with a checked IgKnight page using directly observed page details.',
      steps: [
        'Open Keyword & competitor research. The competitor comparison form is near the top of the page, immediately below the data-source panel and above the query list.',
        'Paste the full public page URL, such as https://example.com/guides/topic, into Competitor page URL and select Inspect page. The tool inspects one URL at a time.',
        'Optionally choose a checked IgKnight URL in Compare with an IgKnight page. Run a technical crawl first if no checked pages are available.',
        'Review the observed title, meta description, H1–H3 outline, related IgKnight query groups, and any Search Console metrics mapped to your selected page. Scroll the query cards in their own list to reach the comparison details below.',
        'Treat shared words and heading differences as ideas for human review; validate intent, accuracy, and usefulness before making content changes.'
      ],
      note: 'Search Console metrics shown are for your own property; they are not attributed to the competitor. The public-page fetch respects the competitor robots.txt and is not persisted. Heading differences and lexical query matches do not prove a content gap or matching search intent. Competitor rankings, organic keywords, traffic estimates, search volume, keyword difficulty, and backlinks are unavailable without a suitable authorized data provider.'
    },
    {
      id: 'search-measurements',
      number: '07',
      title: 'Search measurement',
      purpose: 'Compare two recorded Search Console measurement windows to observe how clicks, impressions, and page-level performance changed.',
      steps: [
        'Create snapshots for the property and date ranges you want to compare, by syncing or importing a report with period metadata.',
        'Choose a before and after snapshot with comparable coverage and review the per-day metrics and page changes.',
        'Keep a note of publishing dates and other changes when interpreting the comparison.'
      ],
      note: 'A before/after difference is an observed association, not proof that a particular edit caused the change. Ensure windows and report types are comparable.'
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
      id: 'optimization-queue',
      number: '10',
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
      number: '11',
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
      number: '12',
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
        requestedPage === 'terms' || requestedPage === 'privacy'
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
