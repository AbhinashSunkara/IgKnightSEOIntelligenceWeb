import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { defer, finalize } from 'rxjs';
import { AppLoadingService } from './app-loading.service';

export const loadingInterceptor: HttpInterceptorFn = (request, next) => {
  const loading = inject(AppLoadingService);
  const finishRequest = loading.beginRequest();

  return defer(() => next(request)).pipe(finalize(finishRequest));
};
