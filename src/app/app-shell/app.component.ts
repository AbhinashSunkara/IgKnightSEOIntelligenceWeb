import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
  RouterLink,
  RouterOutlet
} from '@angular/router';
import { PageSeoMetadata, PageSeoService } from '../page-seo.service';
import { AppLoadingService } from './app-loading.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterOutlet],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css', './app-loading.css']
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly pageSeo = inject(PageSeoService);
  readonly loading = inject(AppLoadingService);

  constructor() {
    this.loading.setNavigating(Boolean(this.router.getCurrentNavigation()));
    this.updatePageMetadata(this.router.routerState.snapshot.root);
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        this.loading.setNavigating(true);
      } else if (event instanceof NavigationEnd) {
        this.loading.setNavigating(false);
        this.updatePageMetadata(this.router.routerState.snapshot.root);
      } else if (event instanceof NavigationCancel || event instanceof NavigationError) {
        this.loading.setNavigating(false);
      }
    });
  }

  private updatePageMetadata(root: ActivatedRouteSnapshot): void {
    let route = root;
    while (route.firstChild) {
      route = route.firstChild;
    }

    const metadata = route.data['seo'] as PageSeoMetadata | undefined;
    if (metadata) {
      this.pageSeo.setPage(metadata);
    }
  }
}