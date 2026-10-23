import { Opportunity } from './models';
import { PageContentResponse } from './api.service';

export type PageReviewPriority = 'High' | 'Medium' | 'Low';

export interface PageReviewFinding {
  id: string;
  category: 'Search relevance' | 'Search snippet' | 'Page structure' | 'Technical SEO' | 'GEO readiness';
  priority: PageReviewPriority;
  confidence: 'High' | 'Medium';
  title: string;
  evidence: string;
  recommendation: string;
  proposedValue?: string;
}

export interface PageReview {
  queryCoverage: {
    presentTerms: string[];
    missingTerms: string[];
  };
  findings: PageReviewFinding[];
  geoBoundary: string;
}

const ignoredQueryTerms = new Set([
  'about', 'and', 'for', 'from', 'how', 'into', 'the', 'this', 'what',
  'when', 'where', 'with', 'your'
]);

function normalizedWords(value: string): string[] {
  return value.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

function relevantQueryTerms(query: string): string[] {
  return [...new Set(normalizedWords(query)
    .filter(term => term.length > 2 && !ignoredQueryTerms.has(term)))];
}

function containsTerm(value: string, term: string): boolean {
  return normalizedWords(value).includes(term);
}

function buildMetaDescription(page: PageContentResponse): string | undefined {
  const parts = [page.title, ...page.headings]
    .map(value => value?.trim())
    .filter((value): value is string => Boolean(value));
  const uniqueParts = [...new Set(parts)];
  if (!uniqueParts.length) {
    return undefined;
  }

  const proposal = uniqueParts.join('. ');
  if (proposal.length <= 160) {
    return proposal;
  }
  const cutoff = proposal.lastIndexOf(' ', 157);
  return cutoff >= 80 ? `${proposal.slice(0, cutoff).trimEnd()}...` : undefined;
}

function shortenMetaDescription(description: string): string | undefined {
  const trimmed = description.trim();
  if (trimmed.length <= 160) {
    return undefined;
  }

  const sentenceEnd = trimmed.slice(0, 160).search(/[.!?](?:\s|$)/);
  if (sentenceEnd >= 80) {
    return trimmed.slice(0, sentenceEnd + 1);
  }

  const cutoff = trimmed.lastIndexOf(' ', 157);
  return cutoff >= 80 ? `${trimmed.slice(0, cutoff).trimEnd()}…` : undefined;
}

function normalizePageUrl(value: string): string {
  try {
    const url = new URL(value);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    return `${url.protocol}//${url.host.toLocaleLowerCase()}${path}${url.search}`;
  } catch {
    return value;
  }
}

export function reviewPage(
  page: PageContentResponse,
  opportunity: Opportunity | null,
  query: string
): PageReview {
  const findings: PageReviewFinding[] = [];
  const terms = relevantQueryTerms(query);
  const title = page.title ?? '';
  const description = page.metaDescription ?? '';
  const headings = page.headings.join(' ');
  const body = page.text;
  const missingTerms = terms.filter(term =>
    !containsTerm(`${title} ${description} ${headings} ${body}`, term));
  const presentTerms = terms.filter(term => !missingTerms.includes(term));

  if (!title.trim()) {
    findings.push({
      id: 'missing-title',
      category: 'Search snippet',
      priority: 'High',
      confidence: 'High',
      title: 'No page title was observed',
      evidence: 'The fetched HTML did not contain a title element.',
      recommendation: 'Write a unique title that accurately describes this page and its intended search topic.',
      proposedValue: query.trim() || undefined
    });
  }
  if (title.trim().length > 60) {
    findings.push({
      id: 'long-title',
      category: 'Search snippet',
      priority: 'Low',
      confidence: 'High',
      title: 'The page title is longer than 60 characters',
      evidence: `Observed title length: ${title.trim().length} characters. Search engines may display a different or truncated title; this threshold is a review heuristic, not a Google limit.`,
      recommendation: 'Review whether the page topic and distinguishing words can be stated more concisely. Do not remove useful context just to hit a character count.'
    });
  }
  const missingTitleTerms = terms.filter(term => !containsTerm(title, term));
  if (title.trim() && missingTitleTerms.length) {
    const proposedValue = `${query.trim()} | ${title}`.slice(0, 70);
    findings.push({
      id: 'title-query-alignment',
      category: 'Search snippet',
      priority: opportunity && opportunity.impressions >= 100 ? 'High' : 'Medium',
      confidence: 'Medium',
      title: 'The title does not contain all selected query terms',
      evidence: `Terms not found in the observed title: ${missingTitleTerms.join(', ')}. Selected query: "${query}". This is a text match check, not a judgment of search intent.`,
      recommendation: 'Review whether the title clearly describes the page for this query. Consider the proposed wording only if it remains accurate and readable.',
      proposedValue
    });
  }

  if (!description.trim()) {
    const proposedValue = buildMetaDescription(page);
    findings.push({
      id: 'missing-meta-description',
      category: 'Search snippet',
      priority: 'Medium',
      confidence: 'High',
      title: 'No meta description was observed',
      evidence: 'The fetched HTML did not contain a meta description.',
      recommendation: proposedValue
        ? 'Review and edit this factual draft using only details that accurately describe the page.'
        : 'Write a concise, page-specific description after confirming the page content.',
      proposedValue
    });
  }
  if (description.trim().length > 160) {
    const proposedValue = shortenMetaDescription(description);
    findings.push({
      id: 'long-meta-description',
      category: 'Search snippet',
      priority: 'Low',
      confidence: 'High',
      title: 'The meta description is longer than 160 characters',
      evidence: `Observed description length: ${description.trim().length} characters. Search engines may rewrite or truncate snippets; this is a review heuristic, not a fixed display limit.`,
      recommendation: proposedValue
        ? 'An editable shorter draft is provided from the existing description. Check that it still conveys the most useful page information and ends naturally.'
        : 'Consider making the most useful, accurate page-specific information clear near the beginning.',
      proposedValue
    });
  }
  if (/(?:\.{3}|…)$/.test(description.trim())) {
    const completeSource = description.trim()
      .replace(/(?:\.{3}|…)$/, '')
      .replace(/[,\s]+$/, '');
    const conjunctionIndex = completeSource.lastIndexOf(', and ');
    const lastClauseIndex = completeSource.lastIndexOf(',');
    const cutoff = conjunctionIndex >= 50 ? conjunctionIndex : lastClauseIndex;
    const withoutTrailingClause = cutoff >= 50
      ? completeSource.slice(0, cutoff).trim()
      : '';
    const proposedValue = withoutTrailingClause.length >= 50
      ? `${withoutTrailingClause.replace(/[,.!?]+$/, '')}.`
      : undefined;
    findings.push({
      id: 'incomplete-meta-description',
      category: 'Search snippet',
      priority: 'Medium',
      confidence: 'High',
      title: 'The meta description ends with an ellipsis',
      evidence: `Observed description ends: "${description.trim().slice(-45)}".`,
      recommendation: proposedValue
        ? 'A complete shorter draft has been assembled from the existing description. Review it for meaning before use.'
        : 'Rewrite the description so it ends with a complete, accurate thought.',
      proposedValue
    });
  }
  if (
    opportunity &&
    opportunity.impressions >= 100 &&
    opportunity.position <= 10 &&
    opportunity.ctr < 1
  ) {
    findings.push({
      id: 'snippet-ctr-review',
      category: 'Search snippet',
      priority: 'High',
      confidence: 'Medium',
      title: 'Review the search snippet for this visible query',
      evidence: `${opportunity.impressions.toLocaleString()} impressions, ${opportunity.ctr.toFixed(2)}% CTR, and average position ${opportunity.position.toFixed(1)} were observed for "${query}". CTR varies by query, device, SERP features, and date range; this is a review signal, not proof the snippet is the cause.`,
      recommendation: 'Compare the title and description with the actual query intent and competing result formats before proposing a test.'
    });
  }

  if (!page.headings.length) {
    findings.push({
      id: 'missing-h1',
      category: 'Page structure',
      priority: 'Medium',
      confidence: 'High',
      title: 'No H1 heading was observed',
      evidence: 'The fetched HTML did not contain an H1 heading.',
      recommendation: 'Add one clear page heading that describes the page topic; avoid adding a heading solely to repeat keywords.'
    });
  } else if (terms.length && terms.some(term => !containsTerm(headings, term))) {
    findings.push({
      id: 'heading-query-alignment',
      category: 'Page structure',
      priority: 'Low',
      confidence: 'Medium',
      title: 'The observed H1 does not mention the selected query terms',
      evidence: `Observed H1 heading(s): "${page.headings.join(' | ')}". Selected query: "${query}".`,
      recommendation: 'Check whether the H1 makes the page topic clear to a visitor arriving from this query. Do not force exact-match wording if it would be unnatural.'
    });
  }

  if (page.robotsDirectives?.toLocaleLowerCase().includes('noindex')) {
    findings.push({
      id: 'noindex-directive',
      category: 'Technical SEO',
      priority: 'High',
      confidence: 'High',
      title: 'The fetched page has a noindex directive',
      evidence: `Observed robots directive: "${page.robotsDirectives}".`,
      recommendation: 'Confirm the page is intentionally excluded from search. Remove or change the directive only if the page should be eligible for indexing.'
    });
  }

  if (
    page.canonicalUrl &&
    normalizePageUrl(page.canonicalUrl) !== normalizePageUrl(page.finalUrl)
  ) {
    findings.push({
      id: 'canonical-differs',
      category: 'Technical SEO',
      priority: 'Medium',
      confidence: 'High',
      title: 'The page declares a different canonical URL',
      evidence: `Fetched URL: ${page.finalUrl}. Declared canonical: ${page.canonicalUrl}.`,
      recommendation: 'Verify that the canonical target is the intended representative page and is accessible. Do not change it based only on this difference.'
    });
  }

  if (missingTerms.length) {
    findings.push({
      id: 'query-topic-coverage',
      category: 'Search relevance',
      priority: presentTerms.length === 0 ? 'High' : 'Medium',
      confidence: 'Medium',
      title: 'Some selected query terms were not found in the fetched page text',
      evidence: `Found ${presentTerms.length} of ${terms.length} meaningful query terms in the title, description, H1, and extracted text. Not found: ${missingTerms.join(', ')}.`,
      recommendation: 'Check the query’s actual intent and decide whether the page should answer it. Add useful, accurate coverage only where it helps the reader; this simple word check does not assess meaning.'
    });
  } else if (terms.length) {
    findings.push({
      id: 'query-topic-coverage-ok',
      category: 'Search relevance',
      priority: 'Low',
      confidence: 'High',
      title: 'Selected query terms appear in the fetched page',
      evidence: `Found all ${terms.length} meaningful query terms across the title, description, H1, or extracted text. This does not prove full intent match or content quality.`,
      recommendation: 'No keyword insertion is indicated by this check. Review whether the page gives a clear, useful answer to the visitor’s likely question.'
    });
  }

  if (opportunity?.impressions && opportunity.impressions >= 100) {
    findings.push({
      id: 'search-performance-context',
      category: 'Search relevance',
      priority: opportunity.position <= 10 && opportunity.ctr < 1 ? 'High' : 'Low',
      confidence: 'High',
      title: 'Search Console performance context',
      evidence: `"${query}" recorded ${opportunity.clicks.toLocaleString()} clicks, ${opportunity.impressions.toLocaleString()} impressions, ${opportunity.ctr.toFixed(2)}% CTR, and average position ${opportunity.position.toFixed(1)} (${opportunity.source}).`,
      recommendation: opportunity.position <= 10 && opportunity.ctr < 1
        ? 'Prioritize reviewing the title and search snippet, then compare performance over a suitable follow-up period.'
        : 'Use this as a baseline when reviewing the page; the measurements alone do not establish which page change will improve performance.'
    });
  }

  findings.push({
    id: 'geo-answer-readiness',
    category: 'GEO readiness',
    priority: page.headings.length ? 'Low' : 'Medium',
    confidence: 'Medium',
    title: 'Review answer clarity and source attribution',
    evidence: page.headings.length
      ? `The fetched page exposes ${page.headings.length} H1 heading(s). This fetch does not measure AI citations or answer-engine visibility.`
      : 'No H1 heading was observed, and this fetch does not measure AI citations or answer-engine visibility.',
    recommendation: 'A human should check that important claims have visible supporting sources, terminology is consistent, and the page gives a clear, self-contained answer where appropriate. Structured data or wording cannot guarantee AI citations.'
  });
  findings.push({
    id: 'geo-structured-data-observation',
    category: 'GEO readiness',
    priority: 'Low',
    confidence: 'High',
    title: page.hasStructuredData
      ? 'JSON-LD structured data was observed'
      : 'No JSON-LD structured data was observed',
    evidence: page.hasStructuredData
      ? 'The fetched HTML contains an application/ld+json script. Its schema validity and factual accuracy were not validated.'
      : 'The fetched HTML contains no application/ld+json script. This check does not inspect every structured-data format.',
    recommendation: page.hasStructuredData
      ? 'Validate that any markup accurately reflects visible page content and passes the appropriate schema validation.'
      : 'Add structured data only when a suitable schema genuinely describes the visible page. Markup does not guarantee rankings or AI citations.'
  });
  for (const crawler of (page.aiCrawlerRobots ?? []).filter(item =>
    item.status === 'Blocked by robots.txt' &&
    item.purpose === 'Search discovery')) {
    findings.push({
      id: `geo-crawler-${crawler.userAgent.toLowerCase()}`,
      category: 'GEO readiness',
      priority: 'Medium',
      confidence: 'High',
      title: `${crawler.name} is blocked for this page by robots.txt`,
      evidence: `${crawler.userAgent}: ${crawler.evidence} This is a robots.txt observation, not a measurement of citations or visibility.`,
      recommendation: `If you want ${crawler.name} to discover this content, review the matching robots.txt rule with your site administrator. Do not change access rules without considering your content and privacy policy.`
    });
  }

  const priorityOrder: Record<PageReviewPriority, number> = {
    High: 0,
    Medium: 1,
    Low: 2
  };
  findings.sort((left, right) =>
    priorityOrder[left.priority] - priorityOrder[right.priority]);

  return {
    queryCoverage: { presentTerms, missingTerms },
    findings,
    geoBoundary: 'These checks are deterministic text and metadata observations, not an AI judgment of expertise, factual accuracy, search intent, rankings, or citation likelihood.'
  };
}
