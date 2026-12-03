import { Routes } from '@angular/router';
import { authGuard } from './auth.guard';
import { HomeComponent } from './home/home.component';
import { LoginComponent } from './auth/login.component';
import { PublicInfoComponent } from './public-info/public-info.component';
import { WorkspaceComponent } from './workspace/workspace.component';

export const routes: Routes = [
  {
    path: '',
    component: HomeComponent,
    data: {
      seo: {
        title: 'SEO Software for Search Console & Site Audits | IgKnight',
        description: 'Analyze Google Search Console performance, research reported queries, run technical SEO audits, and review AI search visibility with IgKnight.',
        robots: 'index, follow'
      }
    }
  },
  {
    path: 'login',
    component: LoginComponent,
    data: {
      seo: {
        title: 'Sign In | IgKnight SEO + GEO Intelligence',
        description: 'Sign in to your IgKnight workspace for SEO insights, technical audits, and search optimization workflows.',
        robots: 'noindex, nofollow'
      }
    }
  },
  {
    path: 'register',
    loadComponent: () => import('./auth/account.component').then(module => module.AccountComponent),
    data: {
      mode: 'register',
      seo: {
        title: 'Create an Account | IgKnight',
        description: 'Create your IgKnight account to organize Search Console insights, website SEO audits, and optimization workflows.',
        robots: 'noindex, nofollow'
      }
    }
  },
  {
    path: 'forgot-password',
    loadComponent: () => import('./auth/account.component').then(module => module.AccountComponent),
    data: {
      mode: 'forgot-password',
      seo: {
        title: 'Reset Your Password | IgKnight',
        description: 'Reset your IgKnight account password using email verification.',
        robots: 'noindex, nofollow'
      }
    }
  },
  {
    path: 'guide',
    component: PublicInfoComponent,
    data: {
      page: 'guide',
      seo: {
        title: 'IgKnight Product Guide: Search Console, SEO Audits & GEO',
        description: 'Learn to connect Search Console, use technical audits, explore keyword and topic groups, compare pages, and review AI search visibility with IgKnight.',
        robots: 'index, follow'
      }
    }
  },
  {
    path: 'about',
    component: PublicInfoComponent,
    data: {
      page: 'about',
      seo: {
        title: 'About IgKnight Search Intelligence | IgKnight',
        description: 'Learn about IgKnight Search Intelligence, its evidence-led SEO and GEO workflows, and how it relates to The IgKnight technology-learning platform.',
        robots: 'index, follow'
      }
    }
  },
  {
    path: 'terms',
    component: PublicInfoComponent,
    data: {
      page: 'terms',
      seo: {
        title: 'Terms of Service | IgKnight',
        description: 'Read the terms governing access to and use of the IgKnight SEO and GEO Intelligence service.',
        robots: 'noindex, follow'
      }
    }
  },
  {
    path: 'privacy',
    component: PublicInfoComponent,
    data: {
      page: 'privacy',
      seo: {
        title: 'Privacy Notice | IgKnight',
        description: 'Review how information is handled when you use the IgKnight SEO and GEO Intelligence service.',
        robots: 'noindex, follow'
      }
    }
  },
  {
    path: 'dashboard',
    component: WorkspaceComponent,
    canActivate: [authGuard],
    data: {
      view: 'dashboard',
      seo: {
        title: 'SEO Dashboard & Search Console Analytics | IgKnight',
        description: 'Review your Google Search Console clicks, impressions, CTR, and website search performance in the IgKnight SEO dashboard.',
        robots: 'noindex, nofollow'
      }
    }
  },
  {
    path: 'account-settings',
    component: WorkspaceComponent,
    canActivate: [authGuard],
    data: {
      view: 'account-settings',
      seo: {
        title: 'Account Settings | IgKnight',
        description: 'Manage your IgKnight account and workspace preferences.',
        robots: 'noindex, nofollow'
      }
    }
  },
  {
    path: 'billing',
    component: WorkspaceComponent,
    canActivate: [authGuard],
    data: {
      view: 'billing',
      seo: {
        title: 'Subscription and Billing | IgKnight',
        description: 'Review your IgKnight subscription and billing details.',
        robots: 'noindex, nofollow'
      }
    }
  },
  {
    path: 'setup',
    component: WorkspaceComponent,
    canActivate: [authGuard],
    data: {
      view: 'setup',
      seo: {
        title: 'Website SEO Setup & Search Console Connection | IgKnight',
        description: 'Set up a website, sitemap, and authorized Google Search Console connection for your IgKnight SEO workspace.',
        robots: 'noindex, nofollow'
      }
    }
  },
  {
    path: 'technical-audit',
    component: WorkspaceComponent,
    canActivate: [authGuard],
    data: {
      view: 'technical-audit',
      seo: {
        title: 'Technical SEO Audit & Website Checker | IgKnight',
        description: 'Crawl website routes and review status codes, page metadata, canonicals, sitemap coverage, robots directives, and links.',
        robots: 'noindex, nofollow'
      }
    }
  },
  {
    path: 'cannibalization',
    component: WorkspaceComponent,
    canActivate: [authGuard],
    data: {
      view: 'cannibalization',
      seo: {
        title: 'Keyword Cannibalization Analysis | IgKnight',
        description: 'Review Search Console queries that may have multiple competing pages and assess opportunities to clarify page targeting.',
        robots: 'noindex, nofollow'
      }
    }
  },
  {
    path: 'opportunities',
    component: WorkspaceComponent,
    canActivate: [authGuard],
    data: {
      view: 'opportunities',
      seo: {
        title: 'Google Search Console SEO Opportunities | IgKnight',
        description: 'Find page and query opportunities using your observed Search Console impressions, clicks, CTR, and position.',
        robots: 'noindex, nofollow'
      }
    }
  },
  {
    path: 'keyword-research',
    component: WorkspaceComponent,
    canActivate: [authGuard],
    data: {
      view: 'keyword-research',
      seo: {
        title: 'Keyword Research & Search Intent | IgKnight',
        description: 'Organize keyword ideas, query intent, and page targets alongside first-party Google Search Console evidence.',
        robots: 'noindex, nofollow'
      }
    }
  },
  {
    path: 'backlinks',
    component: WorkspaceComponent,
    canActivate: [authGuard],
    data: {
      view: 'backlinks',
      seo: {
        title: 'Backlink Analysis Workspace | IgKnight',
        description: 'Review backlink and referring-domain data available to your IgKnight workspace, with provider coverage made clear.',
        robots: 'noindex, nofollow'
      }
    }
  },
  {
    path: 'geo-studio',
    component: WorkspaceComponent,
    canActivate: [authGuard],
    data: {
      view: 'geo-studio',
      seo: {
        title: 'Generative Engine Optimization (GEO) Workspace | IgKnight',
        description: 'Assess content structure, factual clarity, and GEO readiness for AI search without implying guaranteed citations.',
        robots: 'noindex, nofollow'
      }
    }
  },
  {
    path: 'ai-visibility',
    component: WorkspaceComponent,
    canActivate: [authGuard],
    data: {
      view: 'ai-visibility',
      seo: {
        title: 'AI Search Visibility | IgKnight',
        description: 'Review observed brand mentions, citations, and AI referral visits from configured prompt runs.',
        robots: 'noindex, nofollow'
      }
    }
  },
  {
    path: 'search-measurements',
    component: WorkspaceComponent,
    canActivate: [authGuard],
    data: {
      view: 'search-measurements',
      seo: {
        title: 'Google Search Console Performance Reports | IgKnight',
        description: 'Explore Search Console clicks, impressions, CTR, position, and page or query performance over time.',
        robots: 'noindex, nofollow'
      }
    }
  },
  {
    path: 'optimization-queue',
    component: WorkspaceComponent,
    canActivate: [authGuard],
    data: {
      view: 'optimization-queue',
      seo: {
        title: 'SEO Optimization Workflow & Recommendations | IgKnight',
        description: 'Prioritize route-level SEO recommendations, review proposed page improvements, and track approved work.',
        robots: 'noindex, nofollow'
      }
    }
  },
  {
    path: 'outreach',
    component: WorkspaceComponent,
    canActivate: [authGuard],
    data: {
      view: 'outreach',
      seo: {
        title: 'SEO Outreach Pipeline | IgKnight',
        description: 'Organize and review your SEO outreach prospects and follow-up workflow in IgKnight.',
        robots: 'noindex, nofollow'
      }
    }
  },
  { path: '**', redirectTo: '' }
];
