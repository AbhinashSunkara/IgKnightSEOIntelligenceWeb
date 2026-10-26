import { Component, inject } from '@angular/core';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { PageSeoMetadata, PageSeoService } from '../page-seo.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterLink, RouterOutlet],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly pageSeo = inject(PageSeoService);

  constructor() {
    this.updatePageMetadata(this.router.routerState.snapshot.root);
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => this.updatePageMetadata(this.router.routerState.snapshot.root));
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