import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthSessionService, CaptchaResponse } from '../auth-session.service';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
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
