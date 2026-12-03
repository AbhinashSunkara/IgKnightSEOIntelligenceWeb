import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, shareReplay, throwError } from 'rxjs';
import { environment } from '../environments/environment';

interface TokenResponse {
  accessToken?: string;
  refreshToken?: string;
  AccessToken?: string;
  RefreshToken?: string;
}

export interface CaptchaResponse {
  captchaId: string;
  imageBase64: string;
}

export interface OtpVerificationResponse {
  otpVerified: boolean;
  verificationId: string;
}

export interface AuthUserProfile {
  userId: string | null;
  displayName: string | null;
  email: string | null;
}

@Injectable({ providedIn: 'root' })
export class AuthSessionService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly accessTokenKey = 'igknight-seo-access-token';
  private readonly refreshTokenKey = 'igknight-seo-refresh-token';
  private refreshRequest: Observable<string> | null = null;

  get isConfigured(): boolean {
    return Boolean(environment.seoApiBaseUrl && environment.loginApiBaseUrl);
  }

  get authConfigured(): boolean {
    return Boolean(environment.loginApiBaseUrl);
  }

  get accessToken(): string | null {
    return sessionStorage.getItem(this.accessTokenKey);
  }

  get userProfile(): AuthUserProfile | null {
    const token = this.accessToken;
    if (!token) {
      return null;
    }

    try {
      const encodedPayload = token.split('.')[1]
        .replace(/-/g, '+')
        .replace(/_/g, '/')
        .padEnd(Math.ceil(token.split('.')[1].length / 4) * 4, '=');
      const payload = JSON.parse(atob(encodedPayload)) as Record<string, unknown>;
      const readClaim = (...names: string[]): string | null => {
        for (const name of names) {
          const value = payload[name];
          if (typeof value === 'string' && value.trim()) {
            return value.trim();
          }
        }

        return null;
      };

      return {
        userId: readClaim('sub'),
        displayName: readClaim('name', 'given_name', 'preferred_username', 'unique_name'),
        email: readClaim('email', 'email_address', 'upn')
      };
    } catch {
      return null;
    }
  }

  private apiUrl(path: string): string {
    const baseUrl = environment.loginApiBaseUrl.replace(/\/+$/, '');
    const normalizedPath = path.replace(/^\/+/, '');
    return baseUrl.endsWith('/login-api')
      ? `${baseUrl}/${normalizedPath}`
      : `${baseUrl}${baseUrl.endsWith('/api') ? '' : '/api'}/${normalizedPath}`;
  }

  isAuthenticated(): boolean {
    const token = this.accessToken;
    if (!token) {
      return false;
    }

    try {
      const encodedPayload = token.split('.')[1]
        .replace(/-/g, '+')
        .replace(/_/g, '/')
        .padEnd(Math.ceil(token.split('.')[1].length / 4) * 4, '=');
      const payload = JSON.parse(atob(encodedPayload)) as { exp?: number };
      return typeof payload.exp === 'number' && payload.exp * 1000 > Date.now();
    } catch {
      this.clear();
      return false;
    }
  }

  loadCaptcha(): Observable<CaptchaResponse> {
    return this.http.get<CaptchaResponse>(this.apiUrl('captcha'));
  }

  login(email: string, password: string, captchaId: string, captchaToken: string): Observable<void> {
    return this.http.post<TokenResponse>(
      this.apiUrl('auth/user/login'),
      {
        email,
        password,
        captchaId,
        captchaToken,
        deviceType: 'web'
      }
    ).pipe(map(response => {
      const accessToken = response.accessToken ?? response.AccessToken;
      const refreshToken = response.refreshToken ?? response.RefreshToken;
      if (!accessToken || !refreshToken) {
        throw new Error('The login service did not return the expected token response.');
      }

      sessionStorage.setItem(this.accessTokenKey, accessToken);
      sessionStorage.setItem(this.refreshTokenKey, refreshToken);
    }));
  }

  sendEmailOtp(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      this.apiUrl('otp/send/email'),
      { email }
    );
  }

  checkEmailExists(email: string): Observable<{ exists: boolean }> {
    const params = new HttpParams().set('email', email);
    return this.http.get<{ exists: boolean }>(
      this.apiUrl('auth/user/email-exists'),
      { params }
    );
  }

  verifyEmailOtp(email: string, otpCode: string): Observable<OtpVerificationResponse> {
    const params = new HttpParams()
      .set('recipient', email)
      .set('recipientType', '1')
      .set('otpCode', otpCode);
    return this.http.post<OtpVerificationResponse>(
      this.apiUrl('otp/verify'),
      null,
      { params }
    );
  }

  register(request: {
    username: string;
    email: string;
    phoneNumber: string | null;
    password: string;
    isExternal: false;
    captchaId: string;
    captchaToken: string;
    otpVerificationId: string;
  }): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      this.apiUrl('auth/user/register'),
      request
    );
  }

  resetPassword(request: {
    email: string;
    newPassword: string;
    confirmPassword: string;
    otpVerificationId: string;
  }): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      this.apiUrl('auth/user/reset-password'),
      request
    );
  }

  refreshAccessToken(): Observable<string> {
    if (this.refreshRequest) {
      return this.refreshRequest;
    }

    const refreshToken = sessionStorage.getItem(this.refreshTokenKey);
    if (!refreshToken) {
      return throwError(() => new Error('The login session has expired.'));
    }

    this.refreshRequest = this.http.post<TokenResponse>(
      this.apiUrl('auth/refresh-token'),
      { refreshToken }
    ).pipe(
      map(response => {
        const accessToken = response.accessToken ?? response.AccessToken;
        const nextRefreshToken = response.refreshToken ?? response.RefreshToken;
        if (!accessToken || !nextRefreshToken) {
          throw new Error('The login service did not return refreshed tokens.');
        }

        sessionStorage.setItem(this.accessTokenKey, accessToken);
        sessionStorage.setItem(this.refreshTokenKey, nextRefreshToken);
        return accessToken;
      }),
      catchError(error => {
        this.clear();
        return throwError(() => error);
      }),
      finalize(() => {
        this.refreshRequest = null;
      }),
      shareReplay({ bufferSize: 1, refCount: false })
    );

    return this.refreshRequest;
  }

  logout(): void {
    this.clear();
    void this.router.navigate(['/login']);
  }

  private clear(): void {
    sessionStorage.removeItem(this.accessTokenKey);
    sessionStorage.removeItem(this.refreshTokenKey);
  }
}

export function isSeoApiRequest(url: string): boolean {
  return Boolean(environment.seoApiBaseUrl && url.startsWith(environment.seoApiBaseUrl));
}
