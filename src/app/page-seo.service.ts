import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

export interface PageSeoMetadata {
  title: string;
  description: string;
  robots: 'index, follow' | 'noindex, nofollow' | 'noindex, follow';
}

@Injectable({ providedIn: 'root' })
export class PageSeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  setPage(metadata: PageSeoMetadata): void {
    const canonicalUrl = new URL(this.document.location?.pathname ?? '/', 'https://seo.theigknight.com').href;
    const canonicalLink = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
      ?? this.document.createElement('link');
    canonicalLink.rel = 'canonical';
    canonicalLink.href = canonicalUrl;
    if (!canonicalLink.isConnected) {
      this.document.head.append(canonicalLink);
    }

    this.title.setTitle(metadata.title);
    this.meta.updateTag({ name: 'description', content: metadata.description });
    this.meta.updateTag({ name: 'robots', content: metadata.robots });
    this.meta.updateTag({ property: 'og:title', content: metadata.title });
    this.meta.updateTag({ property: 'og:description', content: metadata.description });
    this.meta.updateTag({ property: 'og:url', content: canonicalUrl });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:image', content: 'https://seo.theigknight.com/igknight-social-preview.png' });
    this.meta.updateTag({ property: 'og:image:alt', content: 'IgKnight Search Intelligence, the SEO platform from The IgKnight technology-learning platform.' });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: metadata.title });
    this.meta.updateTag({ name: 'twitter:description', content: metadata.description });
    this.meta.updateTag({ name: 'twitter:image', content: 'https://seo.theigknight.com/igknight-social-preview.png' });
    this.meta.updateTag({ name: 'twitter:image:alt', content: 'IgKnight Search Intelligence, the SEO platform from The IgKnight technology-learning platform.' });
  }
}
