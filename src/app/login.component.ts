import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthSessionService, CaptchaResponse } from './auth-session.service';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="login-shell">
      <div class="login-layout">
      <aside class="login-story" aria-label="IgKnight platform">
        <span class="story-kicker"><i></i> SEARCH INTELLIGENCE, WITH CONTEXT</span>
        <h2>Make every search signal <em>count.</em></h2>
        <p>Bring your search data and site checks into one clear workflow—from discovery to reviewed next steps.</p>
        <div class="story-chart" aria-hidden="true">
          <div class="story-chart-heading"><span>FROM SIGNAL TO ACTION</span><span>01 — 03</span></div>
          <div class="story-chart-bars"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
          <div class="story-chart-baseline"></div>
          <div class="story-chart-steps"><span>Discover</span><span>Diagnose</span><span>Improve</span></div>
        </div>
        <div class="story-points">
          <div><span>01</span><p><b>Grounded in evidence</b><small>See where metrics and recommendations come from.</small></p></div>
          <div><span>02</span><p><b>Designed for review</b><small>Keep your team in control of proposed changes.</small></p></div>
        </div>
        <span class="story-foot">SEO + GEO WORKSPACE <i></i> BUILT FOR CLEARER DECISIONS</span>
      </aside>
      <section class="login-card" aria-labelledby="login-title">
        <a class="back-link" routerLink="/">← Back to IgKnight</a>
        <p class="eyebrow">IGKNIGHT SEARCH INTELLIGENCE</p>
        <h1 id="login-title">Sign in</h1>
        <p class="description">Use your existing IgKnight account.</p>

        <div class="error" *ngIf="errorMessage" role="alert">{{ errorMessage }}</div>

        <div class="error" *ngIf="!session.authConfigured" role="alert">
          The login API is not configured for this build. Configure
          <code>loginApiBaseUrl</code> in the environment file.
        </div>

        <form (ngSubmit)="signIn()" *ngIf="session.authConfigured">
          <label for="email">Email</label>
          <input id="email" name="email" type="email" autocomplete="username"
            [(ngModel)]="email" required maxlength="320">

          <label for="password">Password</label>
          <input id="password" name="password" type="password" autocomplete="current-password"
            [(ngModel)]="password" required>

          <div class="captcha-row">
            <img *ngIf="captcha?.imageBase64" [src]="captcha?.imageBase64" alt="Sign-in verification CAPTCHA">
            <button class="secondary" type="button" (click)="loadCaptcha()" [disabled]="busy">
              Refresh CAPTCHA
            </button>
          </div>
          <label for="captcha">CAPTCHA</label>
          <input id="captcha" name="captcha" autocomplete="off"
            [(ngModel)]="captchaAnswer" required maxlength="12">

          <button class="primary" type="submit" [disabled]="busy || !captcha">
            {{ busy ? 'Signing in…' : 'Sign in' }}
          </button>
          <div class="form-links">
            <a routerLink="/forgot-password">Forgot password?</a>
            <span>New to IgKnight? <a routerLink="/register">Create account</a></span>
          </div>
        </form>
      </section>
      </div>
    </main>
  `,
  styles: [`
    :host{position:relative;display:block;min-height:100vh;overflow:hidden;background:radial-gradient(ellipse at 10% 7%,#fff1e7 0,transparent 31%),radial-gradient(ellipse at 93% 88%,#e5edf6 0,transparent 30%),#f7f8fa;color:#17263b;font-family:Manrope,Arial,sans-serif}
    :host:before,:host:after{position:absolute;z-index:0;content:"";pointer-events:none}
    :host:before{top:-245px;right:-165px;width:570px;height:570px;border:1px solid #ead9cc;border-radius:50%;box-shadow:0 0 0 35px #fff8f21c,0 0 0 75px #e8ddd21b}
    :host:after{bottom:-34px;left:-15px;width:260px;height:190px;background-image:radial-gradient(#d0d8e2 1px,transparent 1px);background-size:17px 17px;mask-image:linear-gradient(90deg,#000 10%,transparent 92%);opacity:.55}
    .login-shell{position:relative;z-index:1;min-height:100vh;display:grid;place-items:center;padding:26px 30px}
    .login-layout{display:grid;width:min(100%,1000px);grid-template-columns:minmax(0,1fr) 430px;align-items:stretch;gap:22px}
    .login-story{position:relative;display:flex;min-height:550px;flex-direction:column;justify-content:center;overflow:hidden;padding:39px;border:1px solid #263b54;border-radius:15px;background:radial-gradient(ellipse at 91% 9%,#375675 0,transparent 38%),linear-gradient(145deg,#14243a,#1b3049 60%,#223c59);color:#fff;box-shadow:0 20px 55px #1a2c4519}
    .login-story:before{position:absolute;right:-118px;top:54px;width:310px;height:310px;border:1px solid #ffffff18;border-radius:50%;box-shadow:0 0 0 28px #ffffff08,0 0 0 58px #ffffff06;content:""}
    .story-kicker{position:relative;display:flex;align-items:center;gap:8px;color:#c6d2e0;font-size:8px;font-weight:800;letter-spacing:1.15px}
    .story-kicker i{width:7px;height:7px;border-radius:50%;background:#ff9b63;box-shadow:0 0 0 4px #ff9b631e}
    .login-story h2{position:relative;max-width:430px;margin:23px 0 11px;color:#fff;font-size:39px;line-height:1.12;letter-spacing:-1.6px}
    .login-story h2 em{color:#ffad79;font-style:normal}
    .login-story>p{position:relative;max-width:395px;color:#c1cedd;font-size:11px;line-height:1.8}
    .story-chart{position:relative;margin-top:31px;padding:15px 15px 11px;border:1px solid #ffffff20;border-radius:9px;background:#ffffff0b}
    .story-chart-heading,.story-chart-steps{display:flex;justify-content:space-between;gap:8px;color:#b4c2d2;font-family:'DM Mono',monospace;font-size:7px;font-weight:700;letter-spacing:.6px}
    .story-chart-heading span:last-child{color:#ffb17f}
    .story-chart-bars{display:flex;height:85px;align-items:flex-end;justify-content:space-between;gap:6px;padding-top:12px}
    .story-chart-bars i{width:7%;height:38%;border-radius:3px 3px 0 0;background:linear-gradient(180deg,#ffb17f,#f27e48);opacity:.82}
    .story-chart-bars i:nth-child(2){height:54%}.story-chart-bars i:nth-child(3){height:43%}.story-chart-bars i:nth-child(4){height:63%}.story-chart-bars i:nth-child(5){height:57%}.story-chart-bars i:nth-child(6){height:76%}.story-chart-bars i:nth-child(7){height:61%}.story-chart-bars i:nth-child(8){height:85%}.story-chart-bars i:nth-child(9){height:73%}.story-chart-bars i:nth-child(10){height:92%}.story-chart-bars i:nth-child(11){height:82%}.story-chart-bars i:nth-child(12){height:100%}
    .story-chart-baseline{border-top:1px solid #ffffff28}
    .story-chart-steps{margin-top:8px;color:#9fadc0;font-family:Manrope,Arial,sans-serif;font-size:7px;font-weight:600;letter-spacing:0}
    .story-points{position:relative;display:grid;gap:12px;margin-top:24px}
    .story-points>div{display:flex;align-items:center;gap:11px}
    .story-points>div>span{display:grid;width:26px;height:26px;flex:none;place-items:center;border:1px solid #ffffff25;border-radius:7px;color:#ffad79;font-family:'DM Mono',monospace;font-size:8px}
    .story-points p{display:grid;gap:3px;margin:0}.story-points b{color:#f3f6f9;font-size:9px}.story-points small{color:#adbbcc;font-size:8px;line-height:1.4}
    .story-foot{position:relative;display:flex;align-items:center;gap:8px;margin-top:26px;color:#8fa0b4;font-family:'DM Mono',monospace;font-size:6px;font-weight:700;letter-spacing:.8px}
    .story-foot i{width:3px;height:3px;border-radius:50%;background:#f6a16e}
    .login-card{width:100%;align-self:center;padding:30px;border:1px solid #e3e7ed;border-radius:14px;background:#ffffffed;box-shadow:0 18px 55px #1a2c4510;backdrop-filter:blur(8px)}
    .back-link{display:inline-block;margin-bottom:19px;color:#748297;font-size:10px;font-weight:700;text-decoration:none}
    .eyebrow{color:#c16a3c;font-size:9px;font-weight:800;letter-spacing:.12em}
    h1{margin:8px 0;font-size:27px;letter-spacing:-.8px}
    .description{margin:0 0 22px;color:#748297;font-size:11px}
    label{display:block;margin:15px 0 6px;color:#475870;font-size:10px;font-weight:700}
    input{box-sizing:border-box;width:100%;min-height:41px;padding:10px 11px;border:1px solid #dfe5ec;border-radius:7px;font:inherit;font-size:11px}
    button{border:0;border-radius:7px;padding:11px 14px;font:inherit;font-size:10px;font-weight:700;cursor:pointer}
    button:disabled{opacity:.55;cursor:wait}
    .primary{width:100%;margin-top:19px;color:#fff;background:#17283f}
    .secondary{color:#334155;background:#edf1f7}
    .captcha-row{display:flex;align-items:center;gap:12px;margin-top:16px}
    .captcha-row img{max-width:180px;height:50px;object-fit:contain;border:1px solid #e2e8f0;border-radius:5px}
    .error{margin:14px 0;padding:11px 12px;border-radius:8px;color:#8b1e1e;background:#fff1f1;font-size:11px;line-height:1.5}
    .form-links{display:grid;gap:13px;margin-top:16px;text-align:center}
    .form-links a{color:#bd642d;font-size:9px;font-weight:700;text-decoration:none}
    .form-links span{color:#788498;font-size:9px}
    code{font-size:11px}
    @media(max-width:760px){.login-shell{padding:20px 15px}.login-layout{width:min(100%,520px);grid-template-columns:1fr;gap:13px}.login-story{min-height:0;padding:19px 21px;border-radius:12px}.login-story:before{right:-135px;top:-155px;width:260px;height:260px}.login-story h2{max-width:430px;margin:12px 0 6px;font-size:25px;letter-spacing:-.8px}.login-story>p{max-width:470px;font-size:9px;line-height:1.55}.story-chart{display:none}.story-points{grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.story-points>div{align-items:flex-start;gap:7px}.story-points>div>span{width:22px;height:22px}.story-points b{font-size:8px}.story-points small{font-size:7px}.story-foot{margin-top:12px;font-size:6px}.login-card{padding:22px 24px}}
    @media(max-width:480px){:host:before{top:-205px;right:-275px;width:440px;height:440px}:host:after{width:150px;height:115px}.login-shell{padding:13px 14px max(14px,env(safe-area-inset-bottom))}.login-layout{gap:10px}.login-story{padding:14px 16px}.story-kicker{font-size:7px}.login-story h2{font-size:21px}.login-story>p{font-size:8px}.story-points{margin-top:9px}.story-points small{font-size:6px}.story-foot{margin-top:9px;font-size:5px}.login-card{padding:19px 18px}.login-card .back-link{margin-bottom:13px}}
    .story-kicker{font-size:9px}
    .login-story>p{font-size:13px;line-height:1.65}
    .story-chart-heading,.story-chart-steps{font-size:9px}
    .story-points b{font-size:11px}
    .story-points small{font-size:10px}
    .story-foot{font-size:8px}
    .back-link{font-size:12px}
    .eyebrow{font-size:10px}
    .description{font-size:13px;line-height:1.65}
    label{font-size:12px}
    input{font-size:13px}
    button{font-size:12px}
    .error{font-size:12px}
    .form-links a,.form-links span{font-size:11px}
    @media(max-width:760px){.login-story>p{font-size:12px}.story-points small{font-size:9px}.story-foot{font-size:8px}}
    @media(max-width:480px){.story-kicker{font-size:8px}.login-story>p,.description{font-size:12px}.story-points b{font-size:10px}.story-points small{font-size:9px}}
  `]
})
export class LoginComponent implements OnInit {
  readonly session = inject(AuthSessionService);
  private readonly router = inject(Router);

  email = '';
  password = '';
  captchaAnswer = '';
  captcha: CaptchaResponse | null = null;
  busy = false;
  errorMessage = '';

  ngOnInit(): void {
    if (this.session.isAuthenticated()) {
      void this.router.navigate(['/dashboard']);
      return;
    }
    if (environment.loginApiBaseUrl) {
      this.loadCaptcha();
    }
  }

  loadCaptcha(): void {
    this.errorMessage = '';
    this.session.loadCaptcha().subscribe({
      next: captcha => {
        this.captcha = captcha;
        this.captchaAnswer = '';
      },
      error: () => {
        this.captcha = null;
        this.errorMessage = 'Could not load the IgKnight sign-in CAPTCHA. Check the login API configuration and try again.';
      }
    });
  }

  signIn(): void {
    if (!this.captcha) {
      this.errorMessage = 'Load a CAPTCHA before signing in.';
      return;
    }

    this.busy = true;
    this.errorMessage = '';
    this.session.login(this.email.trim(), this.password, this.captcha.captchaId, this.captchaAnswer.trim())
      .subscribe({
        next: () => void this.router.navigate(['/dashboard']),
        error: error => {
          this.busy = false;
          this.errorMessage = error?.error?.message ??
            error?.error?.detail ??
            error?.message ??
            'Sign-in failed. Check your credentials and CAPTCHA.';
          this.loadCaptchaAfterFailure();
        },
        complete: () => {
          this.busy = false;
        }
      });
  }

  private loadCaptchaAfterFailure(): void {
    this.session.loadCaptcha().subscribe({
      next: captcha => {
        this.captcha = captcha;
        this.captchaAnswer = '';
      },
      error: () => {
        this.captcha = null;
        this.errorMessage += ' A new CAPTCHA could not be loaded.';
      }
    });
  }
}
