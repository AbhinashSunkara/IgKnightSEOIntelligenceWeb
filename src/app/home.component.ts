import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthSessionService } from './auth-session.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <main class="marketing-page">
      <header class="site-header">
        <a class="brand" routerLink="/" aria-label="IgKnight home">
          <span class="brand-mark">I</span>
          <span>IgKnight <small>SEARCH INTELLIGENCE</small></span>
        </a>
        <nav aria-label="Main navigation">
          <a routerLink="/" fragment="platform">Platform</a>
          <a routerLink="/" fragment="how-it-works">How it works</a>
          <a routerLink="/" fragment="pricing">Pricing</a>
        </nav>
        <div class="header-actions">
          <a class="sign-in-link" routerLink="/login">Sign in</a>
          <a class="button button-dark" routerLink="/register">Create account</a>
        </div>
      </header>

      <section class="hero">
        <div class="hero-copy">
          <p class="eyebrow"><span></span> SEO + GEO INTELLIGENCE FOR GROWING TEAMS</p>
          <h1>Turn search data into your <em>next best move.</em></h1>
          <p class="hero-description">
            Find the technical issues, content opportunities, and search trends
            worth your attention—then plan improvements with evidence, not guesswork.
          </p>
          <div class="hero-actions">
            <a class="button button-orange" routerLink="/register">Explore the platform <span>→</span></a>
            <a class="text-action" routerLink="/login">Already have an account? Sign in</a>
          </div>
          <div class="trust-line">
            <span class="trust-check">✓</span> Your Search Console data stays yours
            <span class="trust-divider"></span>
            <span class="trust-check">✓</span> Review changes before they go live
          </div>
        </div>

        <div class="preview-wrap" aria-label="Illustrative preview of the IgKnight search dashboard">
          <div class="preview-glow"></div>
          <div class="stage-caption"><span class="stage-caption-dot"></span> A LOOK INSIDE THE WORKSPACE <span class="caption-line"></span></div>
          <article class="app-window">
            <div class="app-topbar">
              <div class="app-brand-mini"><span class="mini-mark">I</span><span>IgKnight<small>INSIGHTS</small></span></div>
              <div class="app-topbar-right"><span class="demo-pill">SAMPLE DATA</span><span class="avatar-mini">IK</span></div>
            </div>
            <div class="app-layout">
              <aside class="app-sidebar" aria-label="Sample dashboard navigation">
                <span class="sidebar-label">WORKSPACE</span>
                <span class="sidebar-link is-active">
                  <svg class="sidebar-glyph" viewBox="0 0 20 20" aria-hidden="true"><rect x="3.5" y="3.5" width="5" height="5" rx="1"></rect><rect x="11.5" y="3.5" width="5" height="5" rx="1"></rect><rect x="3.5" y="11.5" width="5" height="5" rx="1"></rect><rect x="11.5" y="11.5" width="5" height="5" rx="1"></rect></svg>
                  Overview
                </span>
                <span class="sidebar-link">
                  <svg class="sidebar-glyph" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="4.5"></circle><path d="m12 12 4 4"></path></svg>
                  Search insights
                </span>
                <span class="sidebar-link">
                  <svg class="sidebar-glyph" viewBox="0 0 20 20" aria-hidden="true"><path d="m3 5 5 2 4-2 5 2v9l-5-2-4 2-5-2z"></path><path d="M8 7v9m4-11v9"></path></svg>
                  Site audit
                </span>
                <span class="sidebar-link">
                  <svg class="sidebar-glyph" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2v16M2 10h16M4.3 4.3l11.4 11.4m0-11.4L4.3 15.7"></path></svg>
                  GEO readiness
                </span>
                <span class="sidebar-link">
                  <svg class="sidebar-glyph" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 15 15 4M6 4h9v9"></path></svg>
                  Action plan
                </span>
                <div class="sidebar-bottom"><span class="sidebar-bottom-dot"></span> Workspace preview</div>
              </aside>
              <div class="app-content">
                <div class="app-page-heading">
                  <div>
                    <span class="app-overline">OVERVIEW / SEARCH PERFORMANCE</span>
                    <h2>Your search snapshot</h2>
                    <p>A sample view of connected search data</p>
                  </div>
                  <span class="date-chip">Last 28 days <span aria-hidden="true">⌄</span></span>
                </div>
                <div class="metric-grid">
                  <div class="metric-card metric-primary"><span>Impressions</span><strong>18.4k</strong><small><i></i> Sample metric</small><span class="metric-spark"></span></div>
                  <div class="metric-card"><span>Clicks</span><strong>1,246</strong><small>Search visits</small><span class="metric-spark spark-two"></span></div>
                  <div class="metric-card"><span>Average CTR</span><strong>4.8%</strong><small>Click-through rate</small><span class="metric-spark spark-three"></span></div>
                </div>
                <div class="app-lower-grid">
                  <section class="app-panel trend-panel">
                    <div class="panel-heading"><div><h3>Search visibility</h3><p>Illustrative trend · not live data</p></div><span class="panel-menu" aria-hidden="true">•••</span></div>
                    <div class="chart-legend"><span><i class="legend-impressions"></i> Impressions</span><span><i class="legend-clicks"></i> Clicks</span></div>
                    <div class="trend-chart" role="img" aria-label="Illustrative search impressions and clicks increasing over four weeks">
                      <div class="chart-axis"><span>20k</span><span>15k</span><span>10k</span><span>5k</span></div>
                      <div class="chart-plot">
                        <span class="plot-line line-one"></span><span class="plot-line line-two"></span><span class="plot-line line-three"></span><span class="plot-line line-four"></span>
                        <svg class="chart-svg" viewBox="0 0 360 150" preserveAspectRatio="none" aria-hidden="true">
                          <defs><linearGradient id="impressionsFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f28a53" stop-opacity=".22"></stop><stop offset="1" stop-color="#f28a53" stop-opacity="0"></stop></linearGradient></defs>
                          <path class="impressions-area" d="M0 112 C20 103 30 85 49 93 S82 113 101 82 126 68 143 78 163 51 184 63 211 86 228 57 250 40 268 52 289 35 311 43 342 36 360 23 V150 H0Z"></path>
                          <path class="impressions-line" d="M0 112 C20 103 30 85 49 93 S82 113 101 82 126 68 143 78 163 51 184 63 211 86 228 57 250 40 268 52 289 35 311 43 342 36 360 23"></path>
                          <path class="clicks-line" d="M0 132 C20 128 30 115 49 123 S82 136 101 116 126 105 143 112 163 91 184 103 211 119 228 99 250 86 268 94 289 78 311 85 342 76 360 68"></path>
                        </svg>
                        <div class="chart-x-axis"><span>Wk 1</span><span>Wk 2</span><span>Wk 3</span><span>Wk 4</span></div>
                      </div>
                    </div>
                  </section>
                  <section class="app-panel priority-panel">
                    <div class="panel-heading"><div><h3>Review next</h3><p>Example action queue</p></div><span class="priority-count">03</span></div>
                    <div class="priority-row"><span class="priority-icon priority-orange"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="4.5"></circle><path d="m12 12 4 4"></path></svg></span><div><strong>Search opportunities</strong><small>Queries and pages</small></div><span class="priority-arrow" aria-hidden="true">↗</span></div>
                    <div class="priority-row"><span class="priority-icon priority-blue"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m3 6 5 2 4-2 5 2v8l-5-2-4 2-5-2z"></path><path d="M8 8v8m4-10v8"></path></svg></span><div><strong>Technical checks</strong><small>Crawl findings</small></div><span class="priority-arrow" aria-hidden="true">↗</span></div>
                    <div class="priority-row"><span class="priority-icon priority-green"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2v16M2 10h16M4.3 4.3l11.4 11.4m0-11.4L4.3 15.7"></path></svg></span><div><strong>Content readiness</strong><small>Structure and clarity</small></div><span class="priority-arrow" aria-hidden="true">↗</span></div>
                    <div class="review-note"><span>✓</span> Review before you act</div>
                  </section>
                </div>
              </div>
            </div>
          </article>
          <div class="stage-footnote"><span class="footnote-star">✳</span> Sample metrics are illustrative, not live account data.</div>
        </div>
      </section>

      <section class="proof-strip" aria-label="IgKnight product principles">
        <span>BUILT AROUND YOUR REAL SEARCH DATA</span>
        <i></i><b>Observed metrics</b>
        <i></i><b>Clear limitations</b>
        <i></i><b>Human-reviewed changes</b>
      </section>

      <section id="platform" class="platform-section">
        <div class="section-intro">
          <p class="eyebrow">ONE WORKSPACE. CLEAR NEXT STEPS.</p>
          <h2>Know what’s happening.<br><em>Know what to do next.</em></h2>
          <p>Move from measurements to focused action without hiding where the data comes from—or what it can’t tell you.</p>
        </div>

        <div class="feature-grid">
          <article class="feature-card feature-wide feature-opportunities">
            <div class="feature-topline"><span class="feature-index">01 / DISCOVER</span><span class="feature-symbol symbol-search"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="4.5"></circle><path d="m12 12 4 4"></path></svg></span></div>
            <h3>Find the queries and pages already earning attention.</h3>
            <p>Explore Search Console clicks, impressions, CTR, and position. Prioritize ideas using your observed performance—not invented search volumes.</p>
            <div class="opportunity-visual" aria-hidden="true"><div class="opportunity-head"><span>QUERY</span><span>OBSERVED SIGNAL</span></div><div class="opportunity-row"><i class="query-dot"></i><span class="query-name">technical seo audit</span><span class="change-tag positive">+18.2%</span></div><div class="opportunity-row"><i class="query-dot"></i><span class="query-name">search console insights</span><span class="change-tag attention">Review CTR</span></div><div class="opportunity-row"><i class="query-dot"></i><span class="query-name">website crawl issues</span><span class="change-tag neutral">12 pages</span></div></div>
          </article>
          <article class="feature-card feature-audit">
            <div class="feature-topline"><span class="feature-index">02 / DIAGNOSE</span><span class="feature-symbol symbol-audit"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5 16 5v4.4c0 3.8-2.5 6.5-6 8.1-3.5-1.6-6-4.3-6-8.1V5z"></path><path d="m7.2 10 1.8 1.8 3.8-4"></path></svg></span></div>
            <h3>Catch issues across the pages you crawl.</h3>
            <p>Review status codes, metadata, canonicals, sitemap signals, and internal links—with crawl coverage made visible.</p>
            <div class="audit-visual" aria-hidden="true"><div class="audit-status"><span class="status-ring"></span><div><strong>Technical overview</strong><small>Recent crawl findings</small></div><span class="status-label">REVIEW READY</span></div><div class="audit-checks"><span><i>✓</i> Status codes</span><span><i>✓</i> Metadata</span><span><i>✓</i> Canonicals</span></div></div>
          </article>
          <article class="feature-card feature-workflows">
            <div class="feature-topline"><span class="feature-index">03 / IMPROVE</span><span class="feature-symbol symbol-workflow"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 15 15 4M6 4h9v9"></path></svg></span></div>
            <h3>Keep people in control of every change.</h3>
            <p>Prepare route-level recommendations, review drafts, and track approved work before anything is applied to your website.</p>
            <div class="workflow-visual" aria-hidden="true"><div class="workflow-node"><span class="node-icon"><svg viewBox="0 0 20 20"><path d="M3 5h14M3 10h9M3 15h6"></path><circle cx="15" cy="10" r="2"></circle><circle cx="12" cy="15" r="2"></circle></svg></span><span><strong>Proposed page update</strong><small>Ready for your review</small></span><span class="node-number">01</span></div><div class="node-connector"></div><div class="workflow-node workflow-node-focus"><span class="node-icon"><svg viewBox="0 0 20 20"><path d="m4 10 4 4 8-8"></path></svg></span><span><strong>Approve when ready</strong><small>You stay in control</small></span><span class="node-number">02</span></div></div>
          </article>
          <article class="feature-card feature-dark feature-geo">
            <div class="feature-topline"><span class="feature-index">04 / PREPARE</span><span class="feature-symbol symbol-geo"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2v16M2 10h16M4.3 4.3l11.4 11.4m0-11.4L4.3 15.7"></path></svg></span></div>
            <div class="geo-copy"><h3>Build useful content for people and answer systems.</h3><p>Review page structure and readiness signals. No promises of rankings, traffic, or AI citations—just transparent checks and practical next steps.</p></div>
            <div class="geo-visual" aria-hidden="true"><span class="geo-chip"><i></i> Structure</span><span class="geo-chip"><i></i> Context</span><span class="geo-chip"><i></i> Clarity</span><span class="geo-orbit"></span><span class="geo-center">G</span></div>
          </article>
        </div>
      </section>

      <section id="how-it-works" class="workflow-section">
        <div class="workflow-copy">
          <p class="eyebrow">FROM DATA TO DECISION</p>
          <h2>A clearer way to improve your search presence.</h2>
          <p>IgKnight brings the research and review steps together, while keeping evidence and uncertainty in view.</p>
        </div>
        <div class="workflow-steps">
          <div><span>01</span><p><b>Connect or import</b><small>Bring in Search Console data you’re authorized to use.</small></p></div>
          <div><span>02</span><p><b>Discover and diagnose</b><small>Explore queries, crawl routes, and identify evidence-backed opportunities.</small></p></div>
          <div><span>03</span><p><b>Review and measure</b><small>Prepare changes for review, then compare observed performance over time.</small></p></div>
        </div>
      </section>

      <section id="pricing" class="pricing-section">
        <div class="pricing-intro">
          <p class="eyebrow">ONE PLAN · EVERY CORE WORKSPACE</p>
          <h2>Simple pricing for your SEO workflow.</h2>
          <p>One monthly subscription includes the full IgKnight platform—research, technical audits, GEO readiness, and review workflows.</p>
        </div>
        <article class="pricing-card">
          <div class="pricing-card-heading">
            <div>
              <span class="plan-tag">ALL FEATURES INCLUDED</span>
              <h3>IgKnight Search Intelligence</h3>
              <p>For teams that want their search work in one place.</p>
            </div>
            <span class="global-price-label">GLOBAL PRICE · INR</span>
          </div>
          <div class="price-line">
            <strong>₹2,000</strong>
            <span>/ month</span>
          </div>
          <p class="tax-note">Applicable taxes are additional. Subscription renews monthly until cancelled; cancellation takes effect at the end of the current billing period. Final amount and payment availability are confirmed at checkout.</p>
          <ul class="pricing-includes">
            <li><span>✓</span> Search Console insights and keyword research</li>
            <li><span>✓</span> Technical audits and bounded site crawls</li>
            <li><span>✓</span> Competitor page comparison and GEO readiness</li>
            <li><span>✓</span> Human-reviewed optimization workflows</li>
          </ul>
          <a class="button button-orange pricing-cta" routerLink="/register">Create an account to subscribe <span>→</span></a>
          <small class="pricing-currency-note">The plan is charged in INR. For international payments, your bank or payment provider may convert the charge to your local currency and may add fees. International recurring-payment availability depends on Razorpay and your payment method.</small>
          <small class="pricing-currency-note">Your workspace unlocks after Razorpay confirms the subscription. Manage your plan and billing from Account settings.</small>
        </article>
      </section>

      <section class="closing-cta">
        <div><p class="eyebrow">MAKE YOUR NEXT SEO DECISION A BETTER ONE</p><h2>Start with what your data can prove.</h2></div>
        <a class="button button-orange" routerLink="/register">Create your account <span>→</span></a>
      </section>

    </main>
  `,
  styles: [`
    :host{display:block;min-height:100vh;color:#17263b;font-family:Manrope,Arial,sans-serif}
    .marketing-page{overflow:hidden;background:#fbfaf8}
    .site-header{position:relative;z-index:2;display:flex;width:100%;max-width:none;height:78px;align-items:center;justify-content:space-between;gap:24px;padding:0 max(calc((100vw - 1172px)/2),34px);margin:auto;border-bottom:1px solid #e8e8e5;background:#fff;box-shadow:0 2px 8px #1a2c4505}
    .brand{display:flex;align-items:center;gap:10px;color:#1d2b40;font-size:15px;font-weight:800;text-decoration:none;white-space:nowrap}
    .brand>span:last-child{display:grid;gap:2px}
    .brand small{color:#8290a3;font-size:8px;font-weight:700;letter-spacing:1.4px}
    .brand-mark{display:grid;width:34px;height:34px;place-items:center;border-radius:10px;background:#14243b;color:#ff9a5e;font-size:19px;font-weight:800}
    nav,.header-actions{display:flex;align-items:center;gap:26px}
    nav a,.sign-in-link,.site-footer>a:last-child{color:#65748a;font-size:11px;font-weight:700;text-decoration:none}
    nav a:hover,.sign-in-link:hover,.site-footer>a:last-child:hover{color:#d26731}
    .header-actions{gap:18px}
    .button{display:inline-flex;min-height:42px;align-items:center;justify-content:center;gap:14px;padding:0 16px;border-radius:8px;font-size:10px;font-weight:800;text-decoration:none;transition:transform .16s ease,background .16s ease}
    .button:hover{transform:translateY(-1px)}
    .button-dark{background:#17283f;color:#fff}
    .button-dark:hover{background:#263b58}
    .button-orange{background:#f58345;color:#18283e;box-shadow:0 7px 18px #e8733330}
    .button-orange:hover{background:#ffa16d}
    .hero{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(420px,.94fr);gap:46px;align-items:center;max-width:1240px;min-height:535px;padding:45px 34px 58px;margin:auto}
    .hero:before{position:absolute;top:5px;right:-190px;width:600px;height:600px;border:1px solid #e7e3dc;border-radius:50%;content:"";pointer-events:none}
    .hero-copy{position:relative;z-index:1;max-width:590px}
    .eyebrow{display:flex;align-items:center;gap:8px;color:#c16a3c;font-size:9px;font-weight:800;letter-spacing:1.45px}
    .hero-copy>.eyebrow span,.preview-live i{width:7px;height:7px;border-radius:50%;background:#ec8752;box-shadow:0 0 0 4px #fbe9dd}
    h1{max-width:610px;margin:22px 0 17px;color:#17263b;font-size:clamp(42px,5vw,63px);font-weight:700;line-height:1.04;letter-spacing:-3.4px}
    h1 em,.section-intro h2 em{color:#d97844;font-style:normal}
    .hero-description{max-width:520px;color:#6d7b8e;font-size:13px;line-height:1.85}
    .hero-actions{display:flex;align-items:center;gap:20px;margin-top:26px}
    .hero-actions .button{min-height:47px;padding:0 19px;font-size:11px}
    .text-action{color:#5e6e83;font-size:10px;font-weight:700;text-decoration:none}
    .text-action:hover{color:#ca6836}
    .trust-line{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:28px;color:#768397;font-size:9px;font-weight:600}
    .trust-check{display:grid;width:16px;height:16px;place-items:center;border-radius:50%;background:#e7f2e9;color:#3e875a;font-size:10px}
    .trust-divider{height:14px;margin:0 3px;border-left:1px solid #dce1e6}
    .preview-wrap{position:relative;z-index:1;padding:19px 10px 14px 0}
    .preview-glow{position:absolute;inset:8% 1% 5% 7%;border-radius:45%;background:#f5d9c7;filter:blur(42px);opacity:.68}
    .preview-card{position:relative;padding:17px;border:1px solid #e4e8ed;border-radius:14px;background:#fff;box-shadow:0 24px 65px #1f304517}
    .preview-topbar{display:flex;align-items:center;gap:10px;padding-bottom:14px;border-bottom:1px solid #edf0f4;color:#8692a3;font-family:'DM Mono',monospace;font-size:8px;font-weight:700;letter-spacing:.8px}
    .window-dots{display:flex;gap:4px}
    .window-dots i{width:6px;height:6px;border-radius:50%;background:#f3b28d}
    .window-dots i:nth-child(2){background:#e8d49a}.window-dots i:nth-child(3){background:#a8cfb2}
    .preview-live{display:flex;align-items:center;gap:6px;margin-left:auto;color:#758397;font-size:7px}
    .preview-live i{width:6px;height:6px;background:#83bb94;box-shadow:0 0 0 3px #e9f4ec}
    .preview-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;padding:20px 4px 14px}
    .preview-heading small{color:#8793a4;font-family:'DM Mono',monospace;font-size:7px;font-weight:700;letter-spacing:1px}
    .preview-heading h2{margin:6px 0 0;color:#27374e;font-size:15px;letter-spacing:-.4px}
    .preview-range{padding:6px 8px;border:1px solid #e8edf2;border-radius:6px;color:#8290a2;font-size:7px;white-space:nowrap}
    .preview-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
    .preview-metrics>div{display:grid;gap:5px;padding:10px 9px;border:1px solid #edf0f4;border-radius:7px}
    .preview-metrics small{color:#8b97a7;font-family:'DM Mono',monospace;font-size:6px;font-weight:700;letter-spacing:.45px}
    .preview-metrics strong{color:#283950;font-size:11px}
    .preview-metrics span{color:#8995a5;font-size:7px;line-height:1.4}
    .preview-chart{padding:15px 11px 8px;margin-top:10px;border:1px solid #edf0f4;border-radius:8px}
    .chart-caption,.chart-foot{display:flex;justify-content:space-between;color:#758397;font-size:8px;font-weight:700}
    .chart-caption span:last-child{color:#9aa5b2;font-size:7px;font-weight:500}
    .chart-grid{position:relative;height:116px;margin-top:12px}
    .chart-grid>span{position:relative;display:block;height:25%;border-top:1px dashed #e8edf2}
    .chart-bars{position:absolute;inset:0 5px 0;display:flex;align-items:flex-end;justify-content:space-around;gap:7px}
    .chart-bars i{width:5%;height:var(--bar);border-radius:3px 3px 1px 1px;background:linear-gradient(180deg,#ffb47f,#e9783e)}
    .chart-foot{margin-top:3px;color:#99a4b2;font-size:7px;font-weight:500}
    .preview-footer{display:flex;align-items:center;gap:9px;padding:11px 3px 1px;color:#7e8b9d;font-size:8px}
    .preview-footer b{color:#4e617a}
    .footer-icon{display:grid;width:22px;height:22px;place-items:center;border-radius:6px;background:#fff2e8;color:#c66a38;font-size:13px}
    .floating-note{position:absolute;right:-13px;bottom:0;display:flex;align-items:center;gap:9px;padding:10px 13px;border:1px solid #ece8e1;border-radius:8px;background:#fff;box-shadow:0 8px 24px #20304714;color:#506078;font-size:9px;font-weight:700}
    .floating-note span{color:#d56e38;font-family:'DM Mono',monospace;font-size:8px}
    .proof-strip{display:flex;max-width:1172px;align-items:center;justify-content:space-between;gap:18px;padding:17px 22px;margin:0 auto;border-top:1px solid #eae8e3;border-bottom:1px solid #eae8e3;color:#718095}
    .proof-strip>span{color:#929cac;font-family:'DM Mono',monospace;font-size:7px;font-weight:700;letter-spacing:1px}
    .proof-strip>b{font-size:9px}.proof-strip>i{width:4px;height:4px;border-radius:50%;background:#e78b58}
    .platform-section{max-width:1172px;padding:84px 0 74px;margin:auto}
    .section-intro{max-width:600px}
    .section-intro h2,.workflow-copy h2{margin:14px 0 10px;color:#1b2b42;font-size:35px;line-height:1.15;letter-spacing:-1.25px}
    .section-intro>p:last-child,.workflow-copy>p:last-child{max-width:560px;color:#758297;font-size:11px;line-height:1.75}
    .feature-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px;margin-top:29px}
    .feature-card{position:relative;min-height:206px;overflow:hidden;padding:19px;border:1px solid #e8e9e7;border-radius:10px;background:#fff}
    .feature-wide{grid-column:span 2;background:linear-gradient(115deg,#fff 0%,#fffaf6 100%)}
    .feature-dark{border-color:#263850;background:linear-gradient(125deg,#17273d,#223a56);color:#fff}
    .feature-icon{display:grid;width:31px;height:31px;place-items:center;border-radius:8px;font-size:16px;font-weight:700}
    .icon-search{background:#fff0e7;color:#cf6b37}.icon-audit{background:#edf6ee;color:#45855a}.icon-plan{background:#eef2fb;color:#6179b8}.icon-geo{background:#ffffff18;color:#ffb184}
    .feature-label{margin:14px 0 7px;color:#a77d65;font-family:'DM Mono',monospace;font-size:7px;font-weight:700;letter-spacing:1px}
    .feature-card h3{max-width:420px;margin:0;color:#27374c;font-size:15px;line-height:1.35;letter-spacing:-.3px}
    .feature-card>p:last-of-type{max-width:450px;margin:8px 0 0;color:#7a8799;font-size:9px;line-height:1.7}
    .feature-dark .feature-label{color:#ffb184}.feature-dark h3{color:#fff}.feature-dark>p:last-of-type{color:#c0ccda}
    .bars{position:absolute;right:24px;bottom:16px;display:flex;height:70px;align-items:flex-end;gap:5px;opacity:.58}
    .bars i{width:9px;height:var(--height,35%);border-radius:3px 3px 0 0;background:#edb28f}
    .bars i:nth-child(2){height:53%}.bars i:nth-child(3){height:40%}.bars i:nth-child(4){height:68%}.bars i:nth-child(5){height:56%}.bars i:nth-child(6){height:82%}.bars i:nth-child(7){height:94%}
    .workflow-section{display:grid;grid-template-columns:.9fr 1fr;gap:70px;align-items:center;padding:56px max(calc((100vw - 1172px)/2),34px);background:#f1f3f5}
    .workflow-copy h2{font-size:30px}
    .workflow-steps{display:grid;gap:9px}
    .workflow-steps>div{display:flex;align-items:center;gap:13px;padding:12px;border:1px solid #e4e8ec;border-radius:8px;background:#fff}
    .workflow-steps>div>span{display:grid;width:28px;height:28px;flex:none;place-items:center;border-radius:7px;background:#fff1e7;color:#c86c3c;font-family:'DM Mono',monospace;font-size:8px;font-weight:700}
    .workflow-steps p{display:grid;gap:4px;margin:0}.workflow-steps b{color:#33445b;font-size:10px}.workflow-steps small{color:#8793a3;font-size:8px;line-height:1.5}
    .closing-cta{display:flex;max-width:1172px;align-items:center;justify-content:space-between;gap:24px;padding:32px 36px;margin:66px auto 50px;border-radius:12px;background:#17283f;color:#fff}
    .closing-cta .eyebrow{color:#ffb180}.closing-cta h2{margin:9px 0 0;font-size:22px;letter-spacing:-.5px}
    .closing-cta .button{flex:none}
    .pricing-section{display:grid;grid-template-columns:.82fr 1fr;align-items:center;gap:54px;max-width:1050px;padding:44px;margin:0 auto 64px;border:1px solid #e9e7e1;border-radius:16px;background:linear-gradient(135deg,#fff 0%,#fffaf6 100%)}
    .pricing-intro h2{margin:12px 0;color:#1b2b42;font-size:31px;line-height:1.16;letter-spacing:-1px}
    .pricing-intro>p:last-child{color:#758297;font-size:14px;line-height:1.75}
    .pricing-card{padding:25px;border:1px solid #e5e8ec;border-radius:13px;background:#fff;box-shadow:0 18px 45px #26364b0b}
    .pricing-card-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}
    .plan-tag{color:#a86d4c;font-family:'DM Mono',monospace;font-size:10px;font-weight:700;letter-spacing:.9px}
    .pricing-card h3{margin:9px 0 4px;color:#26364b;font-size:21px;letter-spacing:-.5px}
    .pricing-card-heading p,.tax-note,.pricing-currency-note{color:#7b8798;font-size:12px;line-height:1.6}
    .global-price-label{padding:7px 9px;border:1px solid #e8ebef;border-radius:8px;background:#f7f8fa;color:#758196;font-size:9px;font-weight:800;letter-spacing:.7px;white-space:nowrap}
    .price-line{display:flex;align-items:baseline;gap:8px;margin:22px 0 3px}
    .price-line strong{color:#202f44;font-size:42px;letter-spacing:-1.8px}
    .price-line span{color:#798597;font-size:14px}
    .tax-note{margin:0}
    .pricing-includes{display:grid;gap:11px;padding:18px 0;margin:17px 0;border-top:1px solid #eef0f3;border-bottom:1px solid #eef0f3;list-style:none}
    .pricing-includes li{display:flex;gap:9px;color:#4e5f73;font-size:13px;line-height:1.45}
    .pricing-includes li span{color:#36845f;font-weight:800}
    .pricing-cta{width:100%;min-height:46px;justify-content:center;font-size:13px}
    .pricing-cta span{font-size:17px}
    .pricing-currency-note{display:block;margin-top:12px;font-size:11px}
    @media(max-width:900px){.hero{grid-template-columns:minmax(0,1fr) minmax(350px,.9fr);gap:24px;padding-inline:26px}.site-header{padding-inline:26px}.platform-section{padding:70px 26px}.proof-strip{margin:0 26px}.workflow-section{gap:35px}.closing-cta{margin-inline:26px}.feature-card{min-height:220px}.pricing-section{margin-inline:26px;padding:32px;gap:28px}}
    @media(max-width:680px){.site-header{height:68px;padding-inline:18px}.site-header nav{display:none}.header-actions{gap:12px}.button-dark{min-height:36px;padding:0 10px;font-size:9px}.sign-in-link{font-size:10px}.hero{grid-template-columns:1fr;gap:22px;padding:42px 20px 39px}.hero:before{right:-300px}.hero-copy{max-width:560px}h1{font-size:45px;letter-spacing:-2.4px}.hero-description{font-size:12px}.hero-actions{align-items:flex-start;flex-direction:column;gap:14px}.trust-line{font-size:8px}.preview-wrap{max-width:520px;margin:auto}.preview-card{padding:13px}.floating-note{right:-4px}.proof-strip{flex-wrap:wrap;justify-content:center;gap:10px 14px;padding:14px 9px;margin:0 18px}.proof-strip>span{width:100%;text-align:center}.platform-section{padding:57px 20px}.section-intro h2{font-size:29px}.feature-grid{grid-template-columns:1fr 1fr}.feature-wide{grid-column:span 2}.feature-card{min-height:205px;padding:15px}.feature-card h3{font-size:13px}.feature-card>p:last-of-type{font-size:8px}.workflow-section{grid-template-columns:1fr;gap:23px;padding:42px 20px}.workflow-copy h2{font-size:27px}.pricing-section{grid-template-columns:1fr;gap:21px;padding:20px;margin:0 16px 45px}.pricing-intro h2{font-size:26px}.pricing-card{padding:18px}.pricing-card-heading{flex-direction:column}.global-price-label{align-self:flex-start}.pricing-includes li{font-size:12px}.closing-cta{align-items:flex-start;flex-direction:column;padding:25px 21px;margin:43px 20px 35px}}
    @media(max-width:420px){.brand{font-size:13px}.brand-mark{width:30px;height:30px}.header-actions{gap:9px}.button-dark{padding-inline:8px;font-size:8px}.hero{padding-inline:17px}.hero-copy>.eyebrow{font-size:7px;letter-spacing:1px}h1{font-size:39px}.preview-heading{align-items:flex-start;flex-direction:column}.preview-range{display:none}.preview-metrics{gap:5px}.preview-metrics>div{padding:8px 6px}.preview-metrics strong{font-size:9px}.preview-metrics span{font-size:6px}.feature-grid{grid-template-columns:1fr}.feature-wide{grid-column:auto}.feature-card{min-height:175px}.feature-wide{min-height:194px}.proof-strip>i{display:none}}
    .site-header nav a,.sign-in-link,.text-action{font-size:12px}
    .hero-description{font-size:14px}
    .trust-line{font-size:11px}
    .preview-topbar,.preview-heading small,.preview-range,.preview-metrics small,
    .preview-metrics span,.chart-caption,.chart-caption span:last-child,
    .chart-foot,.preview-footer,.floating-note{font-size:10px}
    .preview-metrics strong{font-size:13px}
    .proof-strip>span{font-size:9px}
    .proof-strip>b{font-size:11px}
    .feature-label{font-size:9px}
    .feature-card>p:last-of-type{font-size:11px;line-height:1.65}
    .workflow-copy>p:last-child,.workflow-steps p small{font-size:12px}
    .workflow-steps>div>span{font-size:10px}
    .footer-links a{font-size:12px}
    @media(max-width:680px){
      .hero-description{font-size:14px}
      .trust-line{font-size:10px}
      .preview-metrics strong{font-size:12px}
      .preview-metrics span,.preview-footer{font-size:10px}
      .feature-card>p:last-of-type{font-size:11px}
    }
    @media(max-width:420px){
      .button-dark,.sign-in-link{font-size:10px}
      .hero-copy>.eyebrow{font-size:8px}
      .preview-metrics strong{font-size:11px}
      .preview-metrics span{font-size:9px}
    }
    .hero{max-width:none;grid-template-columns:minmax(0,.86fr) minmax(0,1.14fr);gap:52px;min-height:650px;padding:58px max(calc((100vw - 1172px)/2),34px) 70px;background:#fbfaf8;color:#17263b}
    .hero:before{top:-130px;right:-160px;border-color:#e7e3dc}
    .hero:after{position:absolute;right:38%;bottom:-130px;width:370px;height:370px;border:1px solid #e7e3dc;border-radius:50%;content:"";pointer-events:none}
    .hero-copy{max-width:525px}
    .hero-copy>.eyebrow{color:#c16a3c}
    .hero-copy>.eyebrow span{background:#ec8752;box-shadow:0 0 0 4px #fbe9dd}
    h1{color:#17263b}
    .hero-description{color:#6d7b8e}
    .hero-actions .text-action{color:#5e6e83}
    .hero-actions .text-action:hover{color:#ca6836}
    .trust-line{color:#768397}
    .trust-check{background:#1e3a3a;color:#80d3a2}
    .trust-divider{border-color:#dce1e6}
    .preview-wrap{padding:0;min-width:0}
    .preview-glow{inset:12% 0 5%;background:#e8905b;opacity:.28;filter:blur(70px)}
    .stage-caption{position:relative;display:flex;align-items:center;gap:9px;margin:0 0 13px 4px;color:#d5deea;font-size:9px;font-weight:800;letter-spacing:1.6px}
    .stage-caption-dot{width:7px;height:7px;border-radius:50%;background:#f39b69;box-shadow:0 0 0 4px #f39b6928}
    .caption-line{height:1px;flex:1;background:linear-gradient(90deg,#ffffff30,transparent)}
    .app-window{position:relative;overflow:hidden;border:1px solid #ffffff20;border-radius:14px;background:#f7f8fa;box-shadow:0 28px 80px #050e1b70;color:#26364b}
    .app-topbar{display:flex;height:48px;align-items:center;justify-content:space-between;padding:0 14px;border-bottom:1px solid #e9edf1;background:#fff}
    .app-brand-mini,.app-topbar-right{display:flex;align-items:center;gap:8px}
    .app-brand-mini{color:#27364a;font-size:10px;font-weight:800}
    .app-brand-mini>span:last-child{display:grid;gap:1px}
    .app-brand-mini small{color:#909bab;font-size:6px;letter-spacing:1px}
    .mini-mark{display:grid;width:23px;height:23px;place-items:center;border-radius:7px;background:#172a43;color:#ffad7b;font-size:13px;font-weight:800}
    .demo-pill{padding:5px 7px;border:1px solid #e9edf2;border-radius:5px;background:#fafbfc;color:#8390a1;font-size:6px;font-weight:800;letter-spacing:.7px}
    .avatar-mini{display:grid;width:22px;height:22px;place-items:center;border-radius:50%;background:#f8e4d7;color:#ad643d;font-size:7px;font-weight:800}
    .app-layout{display:grid;grid-template-columns:116px minmax(0,1fr);min-height:320px}
    .app-sidebar{position:relative;display:flex;flex-direction:column;gap:5px;padding:17px 10px;border-right:1px solid #e9edf1;background:#fff}
    .sidebar-label{padding:0 7px 7px;color:#a2adba;font-size:6px;font-weight:800;letter-spacing:1px}
    .sidebar-link{display:flex;min-height:29px;align-items:center;gap:7px;padding:0 7px;border-radius:6px;color:#7d8998;font-size:7px;font-weight:600;white-space:nowrap}
    .sidebar-link.is-active{background:#fff1e8;color:#c56b3b;font-weight:800}
    .sidebar-glyph{width:13px;height:13px;flex:none;fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.5}
    .sidebar-link:first-of-type .sidebar-glyph rect{fill:currentColor;stroke:none}
    .sidebar-bottom{display:flex;align-items:center;gap:6px;margin-top:auto;padding:9px 4px 0;border-top:1px solid #edf0f4;color:#8e99a8;font-size:6px}
    .sidebar-bottom-dot{width:6px;height:6px;border-radius:50%;background:#83c69a}
    .app-content{min-width:0;padding:17px 17px 15px}
    .app-page-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:8px;margin-bottom:14px}
    .app-overline{color:#9aa5b2;font-size:6px;font-weight:800;letter-spacing:.8px}
    .app-page-heading h2{margin:5px 0 3px;color:#26364b;font-size:15px;font-weight:750;letter-spacing:-.45px}
    .app-page-heading p{margin:0;color:#8793a3;font-size:7px}
    .date-chip{display:flex;align-items:center;gap:10px;padding:6px 7px;border:1px solid #e6ebf0;border-radius:5px;background:#fff;color:#728095;font-size:6px;font-weight:700;white-space:nowrap}
    .date-chip span{color:#9ba5b2}
    .metric-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
    .metric-card{position:relative;display:grid;min-width:0;gap:4px;overflow:hidden;padding:9px 9px 8px;border:1px solid #e8edf1;border-radius:7px;background:#fff}
    .metric-card>span:first-child{color:#7f8b9b;font-size:7px;font-weight:700}
    .metric-card strong{color:#293a50;font-size:17px;letter-spacing:-.5px}
    .metric-card small{display:flex;align-items:center;gap:4px;color:#96a1af;font-size:6px}
    .metric-card small i{width:5px;height:5px;border-radius:50%;background:#e9a276}
    .metric-spark{position:absolute;right:9px;bottom:11px;width:37px;height:15px;border-top:1.5px solid #e98d5c;border-radius:50%;transform:rotate(-18deg)}
    .spark-two{width:33px;border-color:#7ca9d4;transform:rotate(9deg)}
    .spark-three{width:31px;border-color:#83bc9a;transform:rotate(-9deg)}
    .app-lower-grid{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(150px,1fr);gap:8px;margin-top:9px}
    .app-panel{min-width:0;padding:10px;border:1px solid #e8edf1;border-radius:7px;background:#fff}
    .panel-heading{display:flex;align-items:center;justify-content:space-between;gap:6px}
    .panel-heading h3{margin:0;color:#33445a;font-size:8px;font-weight:800}
    .panel-heading p{margin:3px 0 0;color:#9aa4b1;font-size:6px}
    .panel-menu{color:#98a3b1;font-size:9px;letter-spacing:1px}
    .chart-legend{display:flex;gap:10px;margin:10px 0 6px;color:#8490a0;font-size:6px}
    .chart-legend span{display:flex;align-items:center;gap:4px}
    .chart-legend i{width:6px;height:6px;border-radius:2px}
    .legend-impressions{background:#e88855}.legend-clicks{background:#8caed0}
    .trend-chart{display:flex;height:105px;gap:6px}
    .chart-axis{display:flex;flex-direction:column;justify-content:space-between;padding:1px 0 15px;color:#a4adba;font-size:5px}
    .chart-plot{position:relative;flex:1;margin-bottom:14px}
    .plot-line{position:absolute;right:0;left:0;border-top:1px dashed #edf0f3}
    .line-one{top:0}.line-two{top:33.33%}.line-three{top:66.66%}.line-four{top:100%}
    .chart-svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
    .impressions-area{fill:url(#impressionsFill)}
    .impressions-line,.clicks-line{fill:none;stroke:#e88855;stroke-linecap:round;stroke-width:2}
    .clicks-line{stroke:#8caed0;stroke-width:1.7}
    .chart-x-axis{position:absolute;right:0;bottom:-13px;left:0;display:flex;justify-content:space-between;color:#a4adba;font-size:5px}
    .priority-count{display:grid;width:18px;height:18px;place-items:center;border-radius:5px;background:#fff1e8;color:#c76b3a;font-size:7px;font-weight:800}
    .priority-row{display:flex;align-items:center;gap:7px;padding:8px 0;border-bottom:1px solid #f0f2f4}
    .priority-row>div{display:grid;min-width:0;gap:3px}
    .priority-row strong{overflow:hidden;color:#47576b;font-size:6px;text-overflow:ellipsis;white-space:nowrap}
    .priority-row small{color:#99a3b0;font-size:5px}
    .priority-icon{display:grid;width:22px;height:22px;flex:none;place-items:center;border-radius:6px}
    .priority-icon svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.5}
    .priority-orange{background:#fff0e6;color:#d77b4d}.priority-blue{background:#eaf1f8;color:#7499bf}.priority-green{background:#eaf4ed;color:#72a785}
    .priority-arrow{margin-left:auto;color:#aab3bf;font-size:10px}
    .review-note{display:flex;align-items:center;gap:5px;padding-top:8px;color:#748397;font-size:6px;font-weight:700}
    .review-note span{display:grid;width:13px;height:13px;place-items:center;border-radius:50%;background:#eaf4ed;color:#68a07b;font-size:8px}
    .stage-footnote{display:flex;align-items:center;gap:6px;margin:11px 3px 0;color:#aeb9c8;font-size:8px}
    .footnote-star{color:#f4a06e;font-size:11px}
    .feature-grid{grid-template-columns:repeat(12,minmax(0,1fr));gap:16px;margin-top:34px}
    .feature-card{min-height:290px;padding:22px;border:1px solid #e8ebee;border-radius:13px;box-shadow:0 7px 22px #22344b08}
    .feature-card:after{position:absolute;right:-54px;bottom:-80px;width:180px;height:180px;border:1px solid #e8edf0;border-radius:50%;content:"";pointer-events:none}
    .feature-opportunities,.feature-geo{grid-column:span 7}
    .feature-audit,.feature-workflows{grid-column:span 5}
    .feature-topline{display:flex;align-items:center;justify-content:space-between;margin-bottom:19px}
    .feature-index{color:#8995a4;font-size:8px;font-weight:800;letter-spacing:1px}
    .feature-symbol{display:grid;width:38px;height:38px;place-items:center;border:1px solid;border-radius:11px}
    .feature-symbol svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.6}
    .symbol-search{border-color:#f4e2d7;background:#fff5ee;color:#d87747}
    .symbol-audit{border-color:#dbe8f2;background:#f0f6fb;color:#6894bd}
    .symbol-workflow{border-color:#e1e4f0;background:#f4f4fa;color:#787eb3}
    .symbol-geo{border-color:#ffffff29;background:#ffffff10;color:#ffb17f}
    .feature-card h3{position:relative;z-index:1;max-width:440px;margin:0;color:#26364b;font-size:19px;line-height:1.35;letter-spacing:-.5px}
    .feature-card>p{position:relative;z-index:1;max-width:510px;margin:9px 0 0;color:#718095;font-size:11px;line-height:1.7}
    .opportunity-visual{position:relative;z-index:1;margin-top:20px;padding:10px 12px;border:1px solid #edf0f3;border-radius:8px;background:#fafbfc}
    .opportunity-head,.opportunity-row{display:grid;grid-template-columns:12px minmax(0,1fr) auto;align-items:center;gap:8px}
    .opportunity-head{grid-template-columns:20px minmax(0,1fr) auto;padding:0 0 7px;border-bottom:1px solid #e9edf1;color:#a1aab6;font-size:6px;font-weight:800;letter-spacing:.7px}
    .opportunity-head span:last-child{text-align:right}
    .opportunity-row{padding-top:8px;color:#647387;font-size:8px}
    .query-dot{width:6px;height:6px;border:1.5px solid #dc946e;border-radius:50%}
    .query-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .change-tag{padding:4px 6px;border-radius:4px;font-size:6px;font-weight:800;white-space:nowrap}
    .change-tag.positive{background:#eaf4ed;color:#578c69}
    .change-tag.attention{background:#fff4e8;color:#ba7a42}
    .change-tag.neutral{background:#edf3f8;color:#6e8aa7}
    .audit-visual{position:relative;z-index:1;margin-top:21px;padding:12px;border:1px solid #e9edf1;border-radius:9px;background:#fbfcfd}
    .audit-status{display:flex;align-items:center;gap:8px}
    .status-ring{width:24px;height:24px;flex:none;border:3px solid #d9ece0;border-top-color:#69a780;border-radius:50%;transform:rotate(25deg)}
    .audit-status>div,.workflow-node>span:nth-child(2){display:grid;min-width:0;gap:3px}
    .audit-status strong,.workflow-node strong{color:#526175;font-size:8px}
    .audit-status small,.workflow-node small{color:#98a2ae;font-size:6px}
    .status-label{margin-left:auto;padding:4px 5px;border-radius:4px;background:#edf5ef;color:#689476;font-size:5px;font-weight:800;letter-spacing:.4px;white-space:nowrap}
    .audit-checks{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;padding-top:10px;border-top:1px solid #edf0f3}
    .audit-checks span{display:flex;align-items:center;gap:4px;color:#748296;font-size:6px}
    .audit-checks i{display:grid;width:11px;height:11px;place-items:center;border-radius:50%;background:#eaf4ed;color:#68a07b;font-size:7px;font-style:normal}
    .workflow-visual{position:relative;z-index:1;margin-top:19px;padding:11px;border:1px solid #eceef3;border-radius:9px;background:#fbfbfd}
    .workflow-node{display:flex;align-items:center;gap:8px}
    .node-icon{display:grid;width:26px;height:26px;flex:none;place-items:center;border-radius:7px;background:#f1f0f8;color:#8185b7}
    .node-icon svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.5}
    .node-number{margin-left:auto;color:#a2a8b9;font-size:6px;font-weight:800}
    .node-connector{height:14px;margin-left:12px;border-left:1px dashed #d9dbe7}
    .workflow-node-focus .node-icon{background:#eaf4ed;color:#6ca37f}
    .feature-dark{display:grid;grid-template-columns:minmax(0,1fr) 135px;align-items:center;column-gap:16px;border-color:#172940;background:#172940}
    .feature-dark:after{border-color:#ffffff10}
    .feature-dark .feature-topline{grid-column:1/-1}
    .feature-dark .feature-index{color:#a7b5c7}
    .feature-dark h3{color:#fff}
    .feature-dark p{color:#bec8d5}
    .geo-copy{position:relative;z-index:1}
    .geo-visual{position:relative;display:grid;width:125px;height:125px;place-items:center;justify-self:center}
    .geo-orbit{position:absolute;inset:18px;border:1px solid #ffffff2a;border-radius:50%;box-shadow:0 0 0 13px #ffffff08,0 0 0 28px #ffffff05}
    .geo-center{display:grid;width:38px;height:38px;place-items:center;border:1px solid #ffb17f60;border-radius:12px;background:#f2946020;color:#ffb17f;font-size:20px;font-weight:800}
    .geo-chip{position:absolute;z-index:1;display:flex;align-items:center;gap:4px;padding:5px 7px;border:1px solid #ffffff20;border-radius:5px;background:#20364f;color:#e3eaf1;font-size:6px;font-weight:700;white-space:nowrap}
    .geo-chip i{width:5px;height:5px;border-radius:50%;background:#f3a06f}
    .geo-chip:nth-child(1){top:4px;left:15px}.geo-chip:nth-child(2){right:-4px;bottom:32px}.geo-chip:nth-child(3){bottom:4px;left:4px}
    .site-header{gap:clamp(20px,3vw,42px);box-shadow:0 1px 0 #182a4108}
    .site-header nav{gap:clamp(18px,2.5vw,34px)}
    .site-header nav a{position:relative;padding:8px 0;color:#65748a;font-size:11px;font-weight:700;transition:color .16s ease}
    .site-header nav a:after{position:absolute;right:0;bottom:2px;left:0;height:2px;border-radius:2px;background:#e98b5b;content:"";transform:scaleX(0);transform-origin:left;transition:transform .16s ease}
    .site-header nav a:hover{color:#24364d}
    .site-header nav a:hover:after{transform:scaleX(1)}
    .header-actions{gap:5px;padding:4px;border:1px solid #edf0f3;border-radius:11px;background:#f8f9fa}
    .site-header .sign-in-link{padding:9px 12px;border-radius:7px;color:#58677b;font-size:11px;font-weight:750;transition:background .16s ease,color .16s ease}
    .site-header .sign-in-link:hover{background:#fff;color:#26374d}
    .site-header .button-dark{min-height:38px;padding:0 15px;border-radius:7px;background:#182a41;color:#fff;font-size:10px;font-weight:800;box-shadow:0 2px 5px #182a411c;transition:background .16s ease,box-shadow .16s ease}
    .site-header .button-dark:hover{background:#263b55;box-shadow:0 4px 10px #182a4124}
    .site-header .sign-in-link:focus-visible,.site-header .button-dark:focus-visible{outline:3px solid #f2a176;outline-offset:3px}
    @media(max-width:900px){
      .hero{grid-template-columns:minmax(0,1fr);gap:34px;padding:52px 26px 52px}
      .hero-copy{max-width:700px}
      .preview-wrap{width:100%;max-width:700px;margin:auto}
      .app-layout{min-height:300px}
      .platform-section{padding-top:66px}
      .feature-grid{gap:12px}
      .feature-card{min-height:270px;padding:18px}
      .feature-card h3{font-size:17px}
      .feature-dark{grid-template-columns:minmax(0,1fr) 115px}
      .geo-visual{transform:scale(.88)}
    }
    @media(max-width:680px){
      .hero{gap:29px;padding:42px 20px 40px}
      h1{font-size:clamp(39px,10vw,51px);letter-spacing:-2.6px}
      .hero-actions{align-items:flex-start;flex-direction:column;gap:14px}
      .trust-line{font-size:9px}
      .stage-caption{font-size:8px;letter-spacing:1px}
      .app-topbar{height:42px;padding-inline:10px}
      .app-layout{display:block;min-height:0}
      .app-sidebar{display:none}
      .app-content{padding:13px 11px 12px}
      .app-page-heading{align-items:flex-start}
      .app-page-heading h2{font-size:13px}
      .app-page-heading p{font-size:7px}
      .date-chip{margin-top:12px}
      .metric-grid{gap:5px}
      .metric-card{gap:4px;padding:8px 6px}
      .metric-card>span:first-child{font-size:6px}
      .metric-card strong{font-size:14px}
      .metric-card small{font-size:5px}
      .metric-spark{right:4px;bottom:7px;width:21px}
      .app-lower-grid{grid-template-columns:minmax(0,1fr);gap:7px}
      .trend-chart{height:103px}
      .priority-panel{display:grid;grid-template-columns:1fr 1fr;column-gap:10px}
      .priority-panel>.panel-heading,.priority-panel>.review-note{grid-column:1/-1}
      .priority-row{gap:5px}
      .priority-row strong{font-size:6px}
      .priority-row small{font-size:5px}
      .priority-icon{width:20px;height:20px}
      .stage-footnote{font-size:7px}
      .feature-grid{grid-template-columns:minmax(0,1fr);gap:12px}
      .feature-opportunities,.feature-audit,.feature-workflows,.feature-geo{grid-column:1}
      .feature-card{min-height:0;padding:19px}
      .feature-topline{margin-bottom:13px}
      .feature-card h3{font-size:18px}
      .feature-card>p{font-size:11px}
      .feature-dark{grid-template-columns:minmax(0,1fr) 112px}
      .geo-visual{width:110px;height:110px;transform:scale(.85)}
      .header-actions{gap:3px;padding:3px;border-radius:9px}
      .site-header .sign-in-link{padding:8px 9px;font-size:10px}
      .site-header .button-dark{min-height:34px;padding:0 11px;font-size:9px}
      .opportunity-visual,.audit-visual,.workflow-visual{margin-top:16px}
    }
    @media(max-width:380px){
      .hero{padding-inline:16px}
      .app-content{padding-inline:8px}
      .app-page-heading{gap:4px}
      .app-page-heading h2{font-size:12px}
      .date-chip{gap:5px;padding:6px 5px;font-size:5px}
      .metric-card strong{font-size:12px}
      .metric-card>span:first-child{font-size:5px}
      .priority-panel{column-gap:6px}
      .priority-row strong{font-size:5px}
      .feature-dark{grid-template-columns:minmax(0,1fr) 90px;column-gap:5px}
      .geo-visual{transform:scale(.72)}
      .change-tag{padding:4px;font-size:5px}
      .site-header{gap:7px;padding-inline:12px}
      .site-header .sign-in-link{padding-inline:7px;font-size:9px}
      .site-header .button-dark{padding-inline:8px;font-size:8px}
    }
    @media(max-width:420px){
      .site-header{height:64px;gap:8px;padding-inline:12px}
      .site-header .brand{min-width:0;gap:7px;font-size:13px}
      .site-header .brand small{display:none}
      .site-header .header-actions{flex:0 0 auto;gap:3px;padding:3px}
      .site-header .sign-in-link{padding:7px 6px;font-size:9px;white-space:nowrap}
      .site-header .button-dark{min-height:32px;padding:0 8px;font-size:8px;white-space:nowrap}
    }
  `]
})
export class HomeComponent implements OnInit {
  private readonly session = inject(AuthSessionService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    if (this.session.isAuthenticated()) {
      void this.router.navigate(['/dashboard']);
    }
  }
}
