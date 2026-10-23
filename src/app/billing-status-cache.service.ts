import { Injectable } from '@angular/core';
import { BillingStatus } from './api.service';

@Injectable({ providedIn: 'root' })
export class BillingStatusCacheService {
  private ownerUserId: string | null = null;
  private status: BillingStatus | null = null;

  get(ownerUserId: string | null): BillingStatus | null {
    if (!ownerUserId || this.ownerUserId !== ownerUserId) {
      this.clear();
      this.ownerUserId = ownerUserId;
      return null;
    }

    return this.status;
  }

  set(ownerUserId: string | null, status: BillingStatus): void {
    if (!ownerUserId) {
      return;
    }

    this.ownerUserId = ownerUserId;
    this.status = status;
  }

  clear(ownerUserId?: string | null): void {
    if (ownerUserId && this.ownerUserId !== ownerUserId) {
      return;
    }

    this.ownerUserId = null;
    this.status = null;
  }
}
