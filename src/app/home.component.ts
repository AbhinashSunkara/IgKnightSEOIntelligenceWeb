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
          <a href="#platform">Platform</a>
          <a href="#how-it-works">How it works</a>
          <a href="#pricing">Pricing</a>
        </nav>
        <div class="header-actions">
          <a class="sign-in-link" routerLink="/login">Sign in</a>
          <a class="button button-dark" routerLink="/register">Create account <span>↗</span></a>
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
          <article class="preview-card">
            <div class="preview-topbar">
              <div class="window-dots"><i></i><i></i><i></i></div>
              <span>SEARCH PERFORMANCE</span>
              <span class="preview-live"><i></i> WORKSPACE PREVIEW</span>
            </div>
            <div class="preview-heading">
              <div>
                <small>ORGANIC SEARCH OVERVIEW</small>
                <h2>See the signal in your search data.</h2>
              </div>
              <span class="preview-range">Selected date range</span>
            </div>
            <div class="preview-metrics">
              <div><small>SEARCH VISIBILITY</small><strong>Impressions</strong><span>Track the trend over time</span></div>
              <div><small>SEARCH VISITS</small><strong>Clicks</strong><span>Measure visits from search</span></div>
              <div><small>PAGE QUALITY</small><strong>Site health</strong><span>Review observed crawl issues</span></div>
            </div>
            <div class="preview-chart">
              <div class="chart-caption"><span>Daily search visibility</span><span>Illustrative chart</span></div>
              <div class="chart-grid">
                <span></span><span></span><span></span><span></span>
                <div class="chart-bars" aria-hidden="true">
                  <i style="--bar:29%"></i><i style="--bar:43%"></i><i style="--bar:35%"></i>
                  <i style="--bar:58%"></i><i style="--bar:48%"></i><i style="--bar:68%"></i>
                  <i style="--bar:53%"></i><i style="--bar:77%"></i><i style="--bar:63%"></i>
                  <i style="--bar:88%"></i><i style="--bar:72%"></i><i style="--bar:96%"></i>
                </div>
              </div>
              <div class="chart-foot"><span>Older</span><span>Newer</span></div>
            </div>
            <div class="preview-footer">
              <span class="footer-icon">↗</span>
              <span><b>Evidence first.</b> Recommendations stay reviewable before implementation.</span>
            </div>
          </article>
          <div class="floating-note"><span>01</span> Find what deserves attention</div>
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
          <article class="feature-card feature-wide">
            <span class="feature-icon icon-search">⌕</span>
            <p class="feature-label">01 · SEARCH OPPORTUNITIES</p>
            <h3>Find the queries and pages already earning attention.</h3>
            <p>Explore Search Console clicks, impressions, CTR, and position. Prioritize ideas using your observed performance—not invented search volumes.</p>
            <span class="feature-decoration bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
          </article>
          <article class="feature-card">
            <span class="feature-icon icon-audit">✓</span>
            <p class="feature-label">02 · TECHNICAL AUDIT</p>
            <h3>Catch issues across the pages you crawl.</h3>
            <p>Review status codes, metadata, canonicals, sitemap signals, and internal links—with crawl coverage made visible.</p>
          </article>
          <article class="feature-card">
            <span class="feature-icon icon-plan">↗</span>
            <p class="feature-label">03 · REVIEWABLE WORKFLOWS</p>
            <h3>Keep people in control of every change.</h3>
            <p>Prepare route-level recommendations, review drafts, and track approved work before anything is applied to your website.</p>
          </article>
          <article class="feature-card feature-dark">
            <span class="feature-icon icon-geo">✳</span>
            <p class="feature-label">04 · SEO + GEO READINESS</p>
            <h3>Build useful content for people and answer systems.</h3>
            <p>Review page structure and readiness signals. No promises of rankings, traffic, or AI citations—just transparent checks and practical next steps.</p>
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
