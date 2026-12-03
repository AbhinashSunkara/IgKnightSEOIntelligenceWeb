import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthSessionService, CaptchaResponse } from '../auth-session.service';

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
  templateUrl: './account.component.html',
  styleUrls: ['./account.component.css']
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
  busyMessage = '';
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
    if (this.mode === 'register' && !this.username.trim()) {
      this.errorMessage = 'Enter your full name first.';
      return;
    }

    this.busy = true;
    this.busyMessage = 'Checking email…';
    this.errorMessage = '';
    this.successMessage = '';
    this.session.checkEmailExists(email).subscribe({
      next: result => {
        if (this.mode === 'register' && result.exists) {
          this.busy = false;
          this.busyMessage = '';
          this.errorMessage = 'An account already uses this email. Sign in or reset your password instead.';
          return;
        }
        if (this.mode === 'forgot-password' && !result.exists) {
          this.busy = false;
          this.busyMessage = '';
          this.errorMessage = 'No account was found for this email. Check the address or create an account.';
          return;
        }

        this.sendCodeTo(email);
      },
      error: error => {
        this.busy = false;
        this.busyMessage = '';
        this.errorMessage = responseMessage(error, 'Could not check this email right now. Please try again.');
      }
    });
  }

  changeEmail(): void {
    this.otpSent = false;
    this.otpVerified = false;
    this.otpVerificationId = '';
    this.otpCode = '';
    this.errorMessage = '';
    this.successMessage = '';
  }

  private sendCodeTo(email: string): void {
    this.busyMessage = 'Sending OTP…';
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
        this.busyMessage = '';
        this.errorMessage = responseMessage(error, 'Could not send a verification code. Check the email and try again.');
      },
      complete: () => {
        this.busy = false;
        this.busyMessage = '';
      }
    });
  }

  verifyCode(): void {
    this.busy = true;
    this.busyMessage = '';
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
    this.busyMessage = '';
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
    this.busyMessage = '';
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
        this.busyMessage = '';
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
    this.busyMessage = '';
    this.errorMessage = '';
    this.successMessage = '';
  }
}
