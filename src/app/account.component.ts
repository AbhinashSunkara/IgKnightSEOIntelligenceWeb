import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthSessionService, CaptchaResponse } from './auth-session.service';

type AccountMode = 'register' | 'forgot-password';

function responseMessage(error: unknown, fallback: string): string {
  if (typeof error !== 'object' || error === null) {
    return fallback;
  }

  const response = error as {
    error?: { message?: unknown; detail?: unknown } | string;
    message?: unknown;
  };
  const body = response.error;
  if (typeof body === 'string' && body.trim()) {
    return body;
  }
  if (body && typeof body === 'object') {
    if (typeof body.message === 'string' && body.message.trim()) {
      return body.message;
    }
    if (typeof body.detail === 'string' && body.detail.trim()) {
      return body.detail;
    }
  }
  return typeof response.message === 'string' && response.message.trim()
    ? response.message
    : fallback;
}

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="account-page">
      <a class="account-brand" routerLink="/">
        <span class="brand-mark">I</span>
        <span>IgKnight <small>SEARCH INTELLIGENCE</small></span>
      </a>

      <div class="account-layout">
        <aside class="account-story" aria-label="IgKnight platform">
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

      <section class="account-card">
        <a class="back-link" routerLink="/">← Back to IgKnight</a>
        <ng-container *ngIf="mode === 'register'; else recoveryTitle">
          <p class="eyebrow">START YOUR WORKSPACE</p>
          <h1>Create your account</h1>
          <p class="description">Create an account to organize your SEO research and improvement workflow.</p>
        </ng-container>
        <ng-template #recoveryTitle>
          <p class="eyebrow">ACCOUNT RECOVERY</p>
          <h1>Reset your password</h1>
          <p class="description">Verify your email with a one-time code, then choose a new password.</p>
        </ng-template>

        <div class="message error" *ngIf="errorMessage" role="alert">{{ errorMessage }}</div>
        <div class="message success" *ngIf="successMessage" role="status">{{ successMessage }}</div>
        <div class="message error" *ngIf="!session.authConfigured" role="alert">
          The login API is not configured for this build. Set the authentication API URL to continue.
        </div>

        <ng-container *ngIf="session.authConfigured && mode === 'register'">
          <form (ngSubmit)="requestCode()" *ngIf="!otpSent && !registrationComplete">
            <label for="register-email">Email address</label>
            <input id="register-email" name="registerEmail" type="email" autocomplete="email"
              [(ngModel)]="email" required maxlength="320">
            <button class="primary" type="submit" [disabled]="busy || !email.trim()">
              {{ busy ? 'Sending code…' : 'Send email verification code' }}
            </button>
            <p class="form-note">We’ll send a one-time code to verify this email before creating your account.</p>
          </form>

          <form (ngSubmit)="verifyCode()" *ngIf="otpSent && !otpVerified && !registrationComplete">
            <div class="verified-email"><span>Verification code sent to</span><b>{{ email }}</b></div>
            <label for="register-otp">Email verification code</label>
            <input id="register-otp" name="registerOtp" [(ngModel)]="otpCode"
              inputmode="numeric" autocomplete="one-time-code" required maxlength="12">
            <button class="primary" type="submit" [disabled]="busy || !otpCode.trim()">
              {{ busy ? 'Verifying…' : 'Verify email' }}
            </button>
            <button class="text-button" type="button" (click)="requestCode()" [disabled]="busy">Send a new code</button>
          </form>

          <form (ngSubmit)="createAccount()" *ngIf="otpVerified && !registrationComplete">
            <div class="verified-email"><span>Email verified</span><b>{{ email }}</b></div>
            <label for="register-username">Name</label>
            <input id="register-username" name="registerUsername" [(ngModel)]="username"
              autocomplete="name" required maxlength="100">
            <label for="register-phone">Phone number <span class="optional">Optional</span></label>
            <input id="register-phone" name="registerPhone" type="tel" [(ngModel)]="phoneNumber"
              autocomplete="tel" maxlength="30">
            <label for="register-password">Password</label>
            <input id="register-password" name="registerPassword" type="password" [(ngModel)]="password"
              autocomplete="new-password" required minlength="6">
            <div class="captcha-row">
              <img *ngIf="captcha?.imageBase64" [src]="captcha?.imageBase64" alt="Account creation CAPTCHA">
              <button class="secondary" type="button" (click)="loadCaptcha()" [disabled]="busy || captchaLoading">
                {{ captchaLoading ? 'Loading…' : 'Refresh CAPTCHA' }}
              </button>
            </div>
            <label for="register-captcha">Enter the CAPTCHA text</label>
            <input id="register-captcha" name="registerCaptcha" [(ngModel)]="captchaAnswer"
              autocomplete="off" required maxlength="12">
            <button class="primary" type="submit" [disabled]="busy || !captcha">
              {{ busy ? 'Creating account…' : 'Create account' }}
            </button>
            <button class="text-button" type="button" (click)="requestCode()" [disabled]="busy">
              Verification expired? Send a new code
            </button>
          </form>

          <div class="completion" *ngIf="registrationComplete">
            <span class="completion-mark">✓</span>
            <b>Your account is ready.</b>
            <span>Sign in to open your IgKnight workspace.</span>
            <a class="primary-link" routerLink="/login">Continue to sign in</a>
          </div>
        </ng-container>

        <ng-container *ngIf="session.authConfigured && mode === 'forgot-password'">
          <form (ngSubmit)="requestCode()" *ngIf="!otpSent && !passwordReset">
            <label for="recovery-email">Email address</label>
            <input id="recovery-email" name="recoveryEmail" type="email" autocomplete="email"
              [(ngModel)]="email" required maxlength="320">
            <button class="primary" type="submit" [disabled]="busy || !email.trim()">
              {{ busy ? 'Sending code…' : 'Send recovery code' }}
            </button>
          </form>

          <form (ngSubmit)="verifyCode()" *ngIf="otpSent && !otpVerified && !passwordReset">
            <div class="verified-email"><span>Recovery code sent to</span><b>{{ email }}</b></div>
            <label for="recovery-otp">Email verification code</label>
            <input id="recovery-otp" name="recoveryOtp" [(ngModel)]="otpCode"
              inputmode="numeric" autocomplete="one-time-code" required maxlength="12">
            <button class="primary" type="submit" [disabled]="busy || !otpCode.trim()">
              {{ busy ? 'Verifying…' : 'Verify code' }}
            </button>
            <button class="text-button" type="button" (click)="requestCode()" [disabled]="busy">Send a new code</button>
          </form>

          <form (ngSubmit)="saveNewPassword()" *ngIf="otpVerified && !passwordReset">
            <div class="verified-email"><span>Email verified</span><b>{{ email }}</b></div>
            <label for="new-password">New password</label>
            <input id="new-password" name="newPassword" type="password" [(ngModel)]="password"
              autocomplete="new-password" required minlength="6">
            <label for="confirm-password">Confirm new password</label>
            <input id="confirm-password" name="confirmPassword" type="password" [(ngModel)]="confirmPassword"
              autocomplete="new-password" required minlength="6">
            <button class="primary" type="submit" [disabled]="busy">
              {{ busy ? 'Updating password…' : 'Set new password' }}
            </button>
            <button class="text-button" type="button" (click)="requestCode()" [disabled]="busy">
              Verification expired? Send a new code
            </button>
          </form>

          <div class="completion" *ngIf="passwordReset">
            <span class="completion-mark">✓</span>
            <b>Password updated</b>
            <span>You can now sign in with your new password.</span>
            <a class="primary-link" routerLink="/login">Back to sign in</a>
          </div>
        </ng-container>

        <p class="switch-link" *ngIf="mode === 'register'">Already have an account? <a routerLink="/login">Sign in</a></p>
        <p class="switch-link" *ngIf="mode === 'forgot-password'">Remembered your password? <a routerLink="/login">Sign in</a></p>
      </section>
      </div>
      <p class="account-footnote">Search intelligence built around observed data and reviewable work.</p>
    </main>
  `,
  styles: [`
    :host{position:relative;display:block;min-height:100vh;overflow:hidden;background:radial-gradient(ellipse at 10% 7%,#fff1e7 0,transparent 31%),radial-gradient(ellipse at 93% 88%,#e5edf6 0,transparent 30%),#f7f8fa;color:#1d2c42;font-family:Manrope,Arial,sans-serif}
    :host:before,:host:after{position:absolute;z-index:0;content:"";pointer-events:none}
    :host:before{top:-245px;right:-165px;width:570px;height:570px;border:1px solid #ead9cc;border-radius:50%;box-shadow:0 0 0 35px #fff8f21c,0 0 0 75px #e8ddd21b}
    :host:after{bottom:-34px;left:-15px;width:260px;height:190px;background-image:radial-gradient(#d0d8e2 1px,transparent 1px);background-size:17px 17px;mask-image:linear-gradient(90deg,#000 10%,transparent 92%);opacity:.55}
    .account-page{position:relative;z-index:1;display:flex;min-height:100vh;flex-direction:column;align-items:center;justify-content:center;padding:25px 30px}
    .account-brand{display:flex;align-items:center;gap:10px;width:min(100%,1000px);margin-bottom:19px;color:#1d2b40;font-size:15px;font-weight:800;text-decoration:none}
    .account-brand>span:last-child{display:grid;gap:2px}.account-brand small{color:#8290a3;font-size:8px;letter-spacing:1.3px}
    .brand-mark{display:grid;width:34px;height:34px;place-items:center;border-radius:10px;background:#17283f;color:#ff9a5e;font-size:19px}
    .account-layout{display:grid;width:min(100%,1000px);grid-template-columns:minmax(0,1fr) 440px;align-items:stretch;gap:22px}
    .account-story{position:relative;display:flex;min-height:590px;flex-direction:column;justify-content:center;overflow:hidden;padding:39px;border:1px solid #263b54;border-radius:15px;background:radial-gradient(ellipse at 91% 9%,#375675 0,transparent 38%),linear-gradient(145deg,#14243a,#1b3049 60%,#223c59);color:#fff;box-shadow:0 20px 55px #1a2c4519}
    .account-story:before{position:absolute;right:-118px;top:54px;width:310px;height:310px;border:1px solid #ffffff18;border-radius:50%;box-shadow:0 0 0 28px #ffffff08,0 0 0 58px #ffffff06;content:""}
    .story-kicker{position:relative;display:flex;align-items:center;gap:8px;color:#c6d2e0;font-size:8px;font-weight:800;letter-spacing:1.15px}
    .story-kicker i{width:7px;height:7px;border-radius:50%;background:#ff9b63;box-shadow:0 0 0 4px #ff9b631e}
    .account-story h2{position:relative;max-width:430px;margin:23px 0 11px;color:#fff;font-size:39px;line-height:1.12;letter-spacing:-1.6px}
    .account-story h2 em{color:#ffad79;font-style:normal}
    .account-story>p{position:relative;max-width:395px;color:#c1cedd;font-size:11px;line-height:1.8}
    .story-chart{position:relative;margin-top:31px;padding:15px 15px 11px;border:1px solid #ffffff20;border-radius:9px;background:#ffffff0b}
    .story-chart-heading,.story-chart-steps{display:flex;justify-content:space-between;gap:8px;color:#b4c2d2;font-family:'DM Mono',monospace;font-size:7px;font-weight:700;letter-spacing:.6px}
    .story-chart-heading span:last-child{color:#ffb17f}
    .story-chart-bars{display:flex;height:85px;align-items:flex-end;justify-content:space-between;gap:6px;padding-top:12px}
    .story-chart-bars i{width:7%;height:var(--bar,38%);border-radius:3px 3px 0 0;background:linear-gradient(180deg,#ffb17f,#f27e48);opacity:.82}
    .story-chart-bars i:nth-child(2){height:54%}.story-chart-bars i:nth-child(3){height:43%}.story-chart-bars i:nth-child(4){height:63%}.story-chart-bars i:nth-child(5){height:57%}.story-chart-bars i:nth-child(6){height:76%}.story-chart-bars i:nth-child(7){height:61%}.story-chart-bars i:nth-child(8){height:85%}.story-chart-bars i:nth-child(9){height:73%}.story-chart-bars i:nth-child(10){height:92%}.story-chart-bars i:nth-child(11){height:82%}.story-chart-bars i:nth-child(12){height:100%}
    .story-chart-baseline{border-top:1px solid #ffffff28}
    .story-chart-steps{margin-top:8px;color:#9fadc0;font-family:Manrope,Arial,sans-serif;font-size:7px;font-weight:600;letter-spacing:0}
    .story-points{position:relative;display:grid;gap:12px;margin-top:24px}
    .story-points>div{display:flex;align-items:center;gap:11px}
    .story-points>div>span{display:grid;width:26px;height:26px;flex:none;place-items:center;border:1px solid #ffffff25;border-radius:7px;color:#ffad79;font-family:'DM Mono',monospace;font-size:8px}
    .story-points p{display:grid;gap:3px;margin:0}
    .story-points b{color:#f3f6f9;font-size:9px}
    .story-points small{color:#adbbcc;font-size:8px;line-height:1.4}
    .story-foot{position:relative;display:flex;align-items:center;gap:8px;margin-top:26px;color:#8fa0b4;font-family:'DM Mono',monospace;font-size:6px;font-weight:700;letter-spacing:.8px}
    .story-foot i{width:3px;height:3px;border-radius:50%;background:#f6a16e}
    .account-card{width:min(100%,440px);padding:29px 31px;border:1px solid #e3e7ed;border-radius:14px;background:#ffffffed;box-shadow:0 18px 55px #1a2c4510;backdrop-filter:blur(8px)}
    .back-link{display:inline-block;margin-bottom:19px;color:#748297;font-size:10px;font-weight:700;text-decoration:none}
    .back-link:hover,.switch-link a,.text-button{color:#c46838}
    .eyebrow{margin:0;color:#c16a3c;font-size:8px;font-weight:800;letter-spacing:1.4px}
    h1{margin:9px 0 7px;color:#1c2b41;font-size:26px;letter-spacing:-.9px}
    .description{margin:0 0 22px;color:#768397;font-size:11px;line-height:1.65}
    label{display:block;margin:15px 0 6px;color:#475870;font-size:10px;font-weight:700}
    input{width:100%;min-height:41px;padding:10px 11px;border:1px solid #dfe5ec;border-radius:7px;background:#fff;color:#26374e;font:inherit;font-size:11px;outline:none}
    input:focus{border-color:#de956c;box-shadow:0 0 0 3px #fdf0e8}
    button{font:inherit;cursor:pointer}.primary,.primary-link{display:flex;width:100%;min-height:42px;align-items:center;justify-content:center;padding:0 13px;margin-top:19px;border:0;border-radius:7px;background:#17283f;color:#fff;font-size:10px;font-weight:800;text-decoration:none}
    .primary:hover,.primary-link:hover{background:#29415f}.primary:disabled,.secondary:disabled,.text-button:disabled{opacity:.58;cursor:wait}
    .secondary{padding:8px 10px;border:1px solid #e2e7ee;border-radius:6px;background:#f8fafc;color:#596980;font-size:9px;font-weight:700}
    .captcha-row{display:flex;align-items:center;gap:11px;margin-top:15px}
    .captcha-row img{width:156px;height:48px;object-fit:contain;border:1px solid #e5e9ef;border-radius:5px}
    .optional{color:#98a3b1;font-size:9px;font-weight:500}
    .form-note{margin:10px 0 0;color:#8894a4;font-size:9px;line-height:1.5}
    .verified-email{display:grid;gap:4px;padding:10px 11px;border:1px solid #e6eee7;border-radius:7px;background:#f7fbf7}
    .verified-email span{color:#718173;font-size:8px}.verified-email b{color:#354b3d;font-size:10px;overflow-wrap:anywhere}
    .text-button{display:block;padding:0;margin:12px auto 0;border:0;background:none;font-size:9px;font-weight:700}
    .message{padding:10px 11px;margin:0 0 13px;border:1px solid transparent;border-radius:7px;font-size:10px;line-height:1.5;overflow-wrap:anywhere}
    .error{border-color:#f0d0cb;background:#fff5f3;color:#9b4436}.success{border-color:#d7eadc;background:#f4fbf5;color:#3b7450}
    .completion{display:grid;justify-items:center;gap:8px;padding:20px 4px 4px;text-align:center}
    .completion-mark{display:grid;width:37px;height:37px;place-items:center;border-radius:50%;background:#e9f5eb;color:#3e8555;font-size:18px}
    .completion>b{color:#2c4055;font-size:13px}.completion>span:not(.completion-mark){color:#7e8a9a;font-size:10px}
    .switch-link{margin:21px 0 0;color:#778498;font-size:10px;text-align:center}
    .switch-link a{font-weight:800;text-decoration:none}.switch-link a:hover{text-decoration:underline}
    .account-footnote{margin:13px 0 0;color:#9aa4b0;font-size:8px;text-align:center}
    @media(max-width:760px){.account-page{padding:20px 15px}.account-brand{width:min(100%,520px);margin-bottom:14px}.account-layout{width:min(100%,520px);grid-template-columns:1fr;gap:13px}.account-story{min-height:0;padding:19px 21px;border-radius:12px}.account-story:before{right:-135px;top:-155px;width:260px;height:260px}.account-story h2{max-width:430px;margin:12px 0 6px;font-size:25px;letter-spacing:-.8px}.account-story>p{max-width:470px;font-size:9px;line-height:1.55}.story-chart{display:none}.story-points{grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.story-points>div{align-items:flex-start;gap:7px}.story-points>div>span{width:22px;height:22px}.story-points b{font-size:8px}.story-points small{font-size:7px}.story-foot{margin-top:12px;font-size:6px}.account-card{width:100%;padding:22px 24px}.account-footnote{margin-top:9px}}
    @media(max-width:480px){:host:before{top:-205px;right:-275px;width:440px;height:440px}:host:after{width:150px;height:115px}.account-page{justify-content:flex-start;padding:13px 14px max(14px,env(safe-area-inset-bottom))}.account-brand{margin-bottom:11px}.account-layout{gap:10px}.account-story{padding:14px 16px}.story-kicker{font-size:7px}.account-story h2{font-size:21px}.account-story>p{font-size:8px}.story-points{margin-top:9px}.story-points small{font-size:6px}.story-foot{margin-top:9px;font-size:5px}.account-card{padding:19px 18px}.account-card .back-link{margin-bottom:13px}h1{font-size:23px}.description{margin-bottom:15px}.account-footnote{font-size:7px}}
    .back-link{font-size:12px}
    .eyebrow{font-size:10px}
    .description,.account-story>p{font-size:13px;line-height:1.65}
    label{font-size:12px}
    input{font-size:13px}
    .primary,.primary-link{font-size:12px}
    .secondary,.text-button,.switch-link{font-size:11px}
    .optional,.form-note,.message,.completion>span:not(.completion-mark){font-size:11px}
    .verified-email span{font-size:10px}
    .verified-email b,.completion>b{font-size:12px}
    .account-footnote{font-size:10px}
    .story-kicker{font-size:9px}
    .story-points b{font-size:11px}
    .story-points small{font-size:10px}
    .story-foot{font-size:8px}
    @media(max-width:760px){.account-story>p{font-size:12px}.story-points small{font-size:9px}.story-foot{font-size:8px}}
    @media(max-width:480px){.description,.account-story>p{font-size:12px}.story-points b{font-size:10px}.story-points small{font-size:9px}.account-footnote{font-size:10px}}
  `]
})
export class AccountComponent implements OnInit {
  readonly session = inject(AuthSessionService);
  private readonly route = inject(ActivatedRoute);

  mode: AccountMode = 'register';
  email = '';
  username = '';
  phoneNumber = '';
  password = '';
  confirmPassword = '';
  otpCode = '';
  otpVerificationId = '';
  captchaAnswer = '';
  captcha: CaptchaResponse | null = null;
  otpSent = false;
  otpVerified = false;
  registrationComplete = false;
  passwordReset = false;
  busy = false;
  captchaLoading = false;
  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    this.route.data.subscribe(data => {
      this.mode = data['mode'] === 'forgot-password' ? 'forgot-password' : 'register';
      this.resetFlow();
    });
  }

  loadCaptcha(): void {
    this.captchaLoading = true;
    this.session.loadCaptcha().subscribe({
      next: captcha => {
        this.captcha = captcha;
        this.captchaAnswer = '';
        this.captchaLoading = false;
      },
      error: error => {
        this.captcha = null;
        this.captchaLoading = false;
        this.errorMessage = responseMessage(error, 'Could not load the account creation CAPTCHA. Please try again.');
      }
    });
  }

  requestCode(): void {
    const email = this.email.trim();
    if (!email) {
      this.errorMessage = 'Enter your email address first.';
      return;
    }

    this.busy = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.session.sendEmailOtp(email).subscribe({
      next: () => {
        this.otpSent = true;
        this.otpVerified = false;
        this.otpVerificationId = '';
        this.otpCode = '';
        this.successMessage = 'A one-time verification code was sent to your email.';
      },
      error: error => {
        this.busy = false;
        this.errorMessage = responseMessage(error, 'Could not send a verification code. Check the email and try again.');
      },
      complete: () => this.busy = false
    });
  }

  verifyCode(): void {
    this.busy = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.session.verifyEmailOtp(this.email.trim(), this.otpCode.trim()).subscribe({
      next: response => {
        if (!response.otpVerified || !response.verificationId) {
          this.errorMessage = 'The verification service did not confirm this code. Request a new one and try again.';
          return;
        }
        this.otpVerified = true;
        this.otpVerificationId = response.verificationId;
        this.successMessage = 'Email verified. Continue to finish securely.';
        if (this.mode === 'register' && !this.captcha) {
          this.loadCaptcha();
        }
      },
      error: error => {
        this.busy = false;
        this.errorMessage = responseMessage(error, 'That code could not be verified. Request a new code and try again.');
      },
      complete: () => this.busy = false
    });
  }

  createAccount(): void {
    if (!this.captcha || !this.otpVerificationId) {
      this.errorMessage = 'Verify your email and complete the CAPTCHA before creating your account.';
      return;
    }

    this.busy = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.session.register({
      username: this.username.trim(),
      email: this.email.trim(),
      phoneNumber: this.phoneNumber.trim() || null,
      password: this.password,
      isExternal: false,
      captchaId: this.captcha.captchaId,
      captchaToken: this.captchaAnswer.trim(),
      otpVerificationId: this.otpVerificationId
    }).subscribe({
      next: () => {
        this.registrationComplete = true;
        this.successMessage = '';
      },
      error: error => {
        this.busy = false;
        this.errorMessage = responseMessage(error, 'Account creation failed. Check your details and try again.');
        this.loadCaptcha();
      },
      complete: () => this.busy = false
    });
  }

  saveNewPassword(): void {
    if (!this.otpVerificationId) {
      this.errorMessage = 'Verify your email code before setting a new password.';
      return;
    }
    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'The passwords do not match.';
      return;
    }
    if (this.password.length < 6) {
      this.errorMessage = 'Your password must be at least 6 characters long.';
      return;
    }

    this.busy = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.session.resetPassword({
      email: this.email.trim(),
      newPassword: this.password,
      confirmPassword: this.confirmPassword,
      otpVerificationId: this.otpVerificationId
    }).subscribe({
      next: () => {
        this.passwordReset = true;
        this.otpVerificationId = '';
      },
      error: error => {
        this.busy = false;
        this.errorMessage = responseMessage(error, 'Password reset failed. The verification may have expired; request a new code and try again.');
      },
      complete: () => this.busy = false
    });
  }

  private resetFlow(): void {
    this.email = '';
    this.username = '';
    this.phoneNumber = '';
    this.password = '';
    this.confirmPassword = '';
    this.otpCode = '';
    this.otpVerificationId = '';
    this.captchaAnswer = '';
    this.captcha = null;
    this.otpSent = false;
    this.otpVerified = false;
    this.registrationComplete = false;
    this.passwordReset = false;
    this.busy = false;
    this.errorMessage = '';
    this.successMessage = '';
    if (this.mode === 'register' && this.session.authConfigured) {
      this.loadCaptcha();
    }
  }
}
