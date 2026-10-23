import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthSessionService, isSeoApiRequest } from './auth-session.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(AuthSessionService);
  const token = session.accessToken;
  const authenticatedRequest = isSeoApiRequest(request.url) && token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(authenticatedRequest).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        isSeoApiRequest(request.url) &&
        token
      ) {
        return session.refreshAccessToken().pipe(
          switchMap(refreshedToken => next(request.clone({
            setHeaders: { Authorization: `Bearer ${refreshedToken}` }
          }))),
          catchError(refreshError => {
            session.logout();
            return throwError(() => refreshError);
          })
        );
      }

      return throwError(() => error);
    })
  );
};
