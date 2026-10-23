import { Component, inject } from '@angular/core';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { PageSeoMetadata, PageSeoService } from './page-seo.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterLink, RouterOutlet],
  template: `
    <router-outlet />
    <footer class="global-footer">
      <a class="footer-brand" routerLink="/">
        <span class="footer-mark">I</span>
        <span>IgKnight <small>SEARCH INTELLIGENCE</small></span>
      </a>
      <span class="footer-caption">Evidence-led search workflows. Human-reviewed decisions.</span>
      <nav aria-label="Helpful and legal information">
        <a routerLink="/guide">Guide</a>
        <a routerLink="/terms">Terms</a>
        <a routerLink="/privacy">Privacy</a>
      </nav>
    </footer>
  `,
  styles: [`
    :host{display:block}
    .global-footer{display:flex;min-height:72px;align-items:center;justify-content:space-between;gap:18px;padding:13px max(calc((100vw - 1172px)/2),32px);border-top:1px solid #e5e8ed;background:#fff;color:#748095}
    :host:has(.shell) .global-footer{box-sizing:border-box;width:calc(100% - 254px);margin-left:254px;padding-inline:clamp(20px,calc((100% - 1172px)/2),40px)}
    .footer-brand{display:flex;align-items:center;gap:9px;color:#23344c;font-size:12px;font-weight:800;text-decoration:none;white-space:nowrap}
    .footer-brand>span:last-child{display:grid;gap:3px}
    .footer-brand small{color:#8793a4;font-size:7px;letter-spacing:1px}
    .footer-mark{display:grid;width:29px;height:29px;place-items:center;border-radius:8px;background:#14243b;color:#ff9a5e;font-size:16px}
    .footer-caption{font-size:9px}
    .global-footer nav{display:flex;align-items:center;gap:17px}
    .global-footer nav a{color:#66758a;font-size:10px;font-weight:700;text-decoration:none}
    .global-footer nav a:hover{color:#c45415}
    @media(max-width:900px){:host:has(.shell) .global-footer{width:100%;margin-left:0;padding-inline:20px}}
    @media(max-width:700px){.global-footer{flex-wrap:wrap;gap:10px;padding:14px 18px}.footer-caption{order:3;width:100%}.global-footer nav{margin-left:auto;gap:12px}}
  `]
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