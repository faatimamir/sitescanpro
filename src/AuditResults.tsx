import React from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Code2,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Image,
  Info,
  Layout,
  Lock,
  Loader2,
  Monitor,
  Search,
  Share2,
  ShieldCheck,
  Smartphone,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { SiteData, TabType } from './types.ts';
import SponsoredAdBlock from './SponsoredAdBlock.tsx';
import { getAnalyticsHostname, trackProductEvent } from './analytics.ts';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function formatBytes(bytes: number, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

function getHostnameLabel(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function getReadableUrl(url: string) {
  try {
    const parsed = new URL(url);
    return `${parsed.hostname}${parsed.pathname}${parsed.search}` || parsed.hostname;
  } catch {
    return url;
  }
}

function normalizePdfText(value: string | number | boolean | null | undefined) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getSocialStatusMeta(status: number | string) {
  if (typeof status === 'number') {
    if (status >= 200 && status < 300) {
      return {
        label: `${status} OK`,
        tone: 'bg-emerald-100 text-emerald-700',
        icon: CheckCircle2,
        note: 'The profile responded normally to the audit request.',
      };
    }
    if (status >= 300 && status < 400) {
      return {
        label: `${status} Redirect`,
        tone: 'bg-blue-100 text-blue-700',
        icon: ChevronRight,
        note: 'The profile redirects, which is usually normal for social platforms.',
      };
    }
    if ([401, 403, 429, 999].includes(status)) {
      return {
        label: `${status} Restricted`,
        tone: 'bg-amber-100 text-amber-700',
        icon: AlertCircle,
        note: 'This platform likely blocked the automated check or requires a logged-in browser.',
      };
    }
  }

  return {
    label: status === 'Error' ? 'Request Failed' : String(status),
    tone: 'bg-red-100 text-red-700',
    icon: AlertCircle,
    note: 'The audit request could not confirm this profile URL automatically.',
  };
}

type DeviceTab = 'desktop' | 'mobile';
type SocialTab = 'og' | 'twitter';
type PageSpeedReport = NonNullable<SiteData['pageSpeed']['desktop']>;
type FindingsFilter = 'all' | 'issues' | 'critical' | 'good';
type FindingSeverity = 'critical' | 'recommended' | 'good';
type FindingPriority = 'Critical' | 'High' | 'Medium' | 'Low' | 'Healthy';
type OutreachFit = 'high' | 'medium' | 'low';
type GuideLink = {
  id: string;
  title: string;
  href: string;
  description: string;
};
type FindingEntry = {
  id: string;
  severity: FindingSeverity;
  priority: FindingPriority;
  text: string;
  evidence: string;
  whyItMatters: string;
  recommendation: string;
  guides: GuideLink[];
};

type OutreachProfile = {
  score: number;
  fit: OutreachFit;
  label: string;
  angle: string;
  subject: string;
  opener: string;
  issues: string[];
};

type Props = {
  siteData: SiteData;
  scanId: string;
  isLoadingEnrichment: boolean;
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  deviceTab: DeviceTab;
  setDeviceTab: (tab: DeviceTab) => void;
  socialTab: SocialTab;
  setSocialTab: (tab: SocialTab) => void;
  calculateScore: (data: SiteData) => number;
  calculateMobileScore: (data: SiteData) => number;
  getScoreColor: (score: number) => string;
  getScoreLabel: (score: number) => string;
};

type SearchConsoleSnapshot = {
  configured: boolean;
  connected: boolean;
  matched: boolean;
  property: string | null;
  propertyType: 'domain' | 'url-prefix' | null;
  dateRange: {
    startDate: string;
    endDate: string;
  } | null;
  summary: {
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
  } | null;
  topQueries: Array<{
    query: string;
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
  }>;
  pageQueries: Array<{
    query: string;
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
  }>;
  inspection: {
    verdict: 'PASS' | 'FAIL' | 'NEUTRAL' | 'PARTIAL' | 'VERDICT_UNSPECIFIED' | null;
    coverageState: string | null;
    indexingState: string | null;
    robotsTxtState: string | null;
    pageFetchState: string | null;
    lastCrawlTime: string | null;
    googleCanonical: string | null;
    userCanonical: string | null;
    crawledAs: 'DESKTOP' | 'MOBILE' | 'CRAWLING_USER_AGENT_UNSPECIFIED' | null;
    inspectionResultLink: string | null;
  } | null;
  error: string | null;
};

type CruxMetricSnapshot = {
  id: 'lcp' | 'inp' | 'cls' | 'ttfb';
  label: string;
  unit: 'ms' | 'score';
  p75: number | null;
  status: 'good' | 'needs-improvement' | 'poor' | 'unknown';
  goodShare: number | null;
  needsShare: number | null;
  poorShare: number | null;
  trend: 'improving' | 'stable' | 'worsening' | 'unknown';
  history: Array<{
    label: string;
    p75: number | null;
  }>;
};

type CruxSnapshot = {
  configured: boolean;
  found: boolean;
  device: DeviceTab;
  scope: 'url' | 'origin' | null;
  scopeLabel: string | null;
  periodLabel: string | null;
  metrics: {
    lcp: CruxMetricSnapshot | null;
    inp: CruxMetricSnapshot | null;
    cls: CruxMetricSnapshot | null;
    ttfb: CruxMetricSnapshot | null;
  };
  error: string | null;
};

const tabs: { id: TabType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: Layout },
  { id: 'performance', label: 'Performance', icon: Zap },
  { id: 'seo', label: 'SEO & Content', icon: Search },
  { id: 'technical', label: 'Technical', icon: ShieldCheck },
  { id: 'social', label: 'Social & Links', icon: Globe },
];

const socialPlatformLetters: Record<string, { label: string; tone: string }> = {
  Facebook: { label: 'F', tone: 'text-blue-600' },
  Twitter: { label: 'X', tone: 'text-gray-900' },
  Instagram: { label: 'I', tone: 'text-pink-600' },
  LinkedIn: { label: 'L', tone: 'text-blue-700' },
  YouTube: { label: 'Y', tone: 'text-red-600' },
  TikTok: { label: 'T', tone: 'text-black' },
  Pinterest: { label: 'P', tone: 'text-red-700' },
  GitHub: { label: 'G', tone: 'text-gray-800' },
};

const issueGuideLibrary: Record<string, GuideLink> = {
  slowWebsite: {
    id: 'slow-website',
    title: 'How to Fix a Slow Website',
    href: '/resources/how-to-fix-slow-website/',
    description: 'Useful when load time, page weight, or heavy frontend assets are slowing the site down.',
  },
  coreWebVitals: {
    id: 'core-web-vitals',
    title: 'How to Improve Core Web Vitals',
    href: '/resources/improve-core-web-vitals/',
    description: 'A practical guide for LCP, CLS, blocking time, and the fixes that usually help first.',
  },
  brokenLinks: {
    id: 'broken-links',
    title: 'How to Find and Fix Broken Links',
    href: '/resources/fix-broken-links/',
    description: 'Best for internal and external link problems, trust issues, and redirect cleanup.',
  },
  technicalSeoChecklist: {
    id: 'technical-seo-checklist',
    title: 'Technical SEO Checklist for Small Websites',
    href: '/resources/technical-seo-checklist/',
    description: 'Covers metadata, canonicals, robots, sitemap, headings, and structured-data basics.',
  },
  indexedOnGoogle: {
    id: 'indexed-on-google',
    title: 'How to Get a Website Indexed on Google',
    href: '/resources/get-indexed-on-google/',
    description: 'Helpful for noindex, crawlability, canonical, and discovery-related issues.',
  },
  sitemapMatters: {
    id: 'sitemap-matters',
    title: 'Why Sitemap.xml Matters for Small Websites',
    href: '/resources/why-sitemap-matters/',
    description: 'Useful when sitemap discovery or page coverage looks weak.',
  },
  auditChecklist: {
    id: 'audit-checklist',
    title: 'Website Audit Checklist for Small Business Sites',
    href: '/resources/website-audit-checklist-small-business/',
    description: 'A broader checklist for trust, visibility, speed, metadata, and site-health basics.',
  },
};

const issueGuideMatchers: { pattern: RegExp; guideIds: string[] }[] = [
  {
    pattern:
      /performance|slow|page is heavy|heavy|largest contentful paint|lcp|cls|tbt|fcp|speed index|blocking time|unused javascript|unused css|render-blocking|server response|byte weight|network requests|cache|caching|javascript asset|stylesheet|resource|image asset|minified/i,
    guideIds: ['slowWebsite', 'coreWebVitals'],
  },
  {
    pattern: /broken link|links are broken|link health|outbound link/i,
    guideIds: ['brokenLinks', 'technicalSeoChecklist'],
  },
  {
    pattern: /noindex|indexable|canonical|robots\.txt|crawlability|crawl|indexing/i,
    guideIds: ['indexedOnGoogle', 'technicalSeoChecklist'],
  },
  {
    pattern: /sitemap/i,
    guideIds: ['sitemapMatters', 'indexedOnGoogle'],
  },
  {
    pattern: /meta description|title|heading|h1|alt text|structured data|schema|open graph|twitter card|metadata/i,
    guideIds: ['technicalSeoChecklist', 'auditChecklist'],
  },
  {
    pattern: /https|http to https|security|content-security-policy|csp|hsts|x-frame-options|x-content-type-options|host versions|www and non-www/i,
    guideIds: ['auditChecklist', 'technicalSeoChecklist'],
  },
];

function dedupeGuides(guides: GuideLink[]) {
  const seen = new Set<string>();
  return guides.filter((guide) => {
    if (seen.has(guide.id)) return false;
    seen.add(guide.id);
    return true;
  });
}

function getGuidesForIssue(text: string, max = 2) {
  return dedupeGuides(
    issueGuideMatchers.flatMap((matcher) => (matcher.pattern.test(text) ? matcher.guideIds.map((guideId) => issueGuideLibrary[guideId]).filter(Boolean) : []))
  ).slice(0, max);
}

function getGuidesForTexts(texts: Array<string | null | undefined>, max = 3) {
  return dedupeGuides(texts.filter(Boolean).flatMap((text) => getGuidesForIssue(String(text), max))).slice(0, max);
}

function getGuideButtonLabel(guide: GuideLink) {
  switch (guide.id) {
    case 'slow-website':
      return 'Fix slow pages';
    case 'core-web-vitals':
      return 'Improve vitals';
    case 'broken-links':
      return 'Fix broken links';
    case 'indexed-on-google':
      return 'Improve indexing';
    case 'sitemap-matters':
      return 'Fix sitemap setup';
    case 'technical-seo-checklist':
      return 'Open SEO checklist';
    case 'audit-checklist':
      return 'Open audit checklist';
    default:
      return 'Read guide';
  }
}

function getFriendlyPerformanceError(error: string | null | undefined) {
  const message = String(error || '').trim();
  if (!message) return '';

  const normalized = message.toLowerCase();

  if (normalized.includes('timed out')) {
    return 'The deeper speed analysis was not ready for this scan.';
  }

  if (normalized.includes('not returned in time')) {
    return 'The deeper speed analysis was not ready for this scan.';
  }

  if (normalized.includes('quota') || normalized.includes('429')) {
    return 'The deeper speed analysis is temporarily rate-limited right now.';
  }

  if (normalized.includes('accessnotconfigured') || normalized.includes('forbidden') || normalized.includes('permission')) {
    return 'The deeper speed analysis could not be used for this scan right now.';
  }

  if (normalized.includes('invalid url')) {
    return 'This page URL could not be tested by the deeper speed analysis.';
  }

  if (normalized.includes('lighthouse returned error')) {
    return 'The deeper speed analysis could not complete a full test for this page.';
  }

  if (normalized.includes('did not return a detailed lighthouse report')) {
    return 'The deeper speed analysis did not return a usable report for this page.';
  }

  return 'The deeper speed analysis could not analyze this page right now.';
}

function shouldShowPerformanceErrorBanner(error: string | null | undefined) {
  const normalized = String(error || '').trim().toLowerCase();
  if (!normalized) return false;
  if (normalized.includes('timed out') || normalized.includes('not returned in time')) {
    return false;
  }
  return true;
}

function formatTrafficCount(value: number) {
  return new Intl.NumberFormat('en-US').format(Math.round(value));
}

function formatTrafficPercent(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

function formatAveragePosition(value: number) {
  return value > 0 ? value.toFixed(1) : '-';
}

function formatOpenPageRankValue(value: number | null) {
  if (value == null || Number.isNaN(value)) return 'Unavailable';
  return `${value.toFixed(2)}/10`;
}

function formatOpenPageRankRank(value: number | null) {
  if (value == null || Number.isNaN(value)) return 'Unavailable';
  return new Intl.NumberFormat('en-US').format(Math.round(value));
}

function formatCruxMetricValue(metric: CruxMetricSnapshot | null) {
  if (!metric || metric.p75 == null) return 'Unavailable';

  if (metric.id === 'cls') {
    return metric.p75.toFixed(metric.p75 < 0.1 ? 3 : 2);
  }

  if (metric.id === 'lcp' && metric.p75 >= 1000) {
    return `${(metric.p75 / 1000).toFixed(1)}s`;
  }

  return `${Math.round(metric.p75)}ms`;
}

function formatCruxShare(value: number | null) {
  if (value == null) return '-';
  return `${Math.round(value * 100)}%`;
}

function getCruxStatusMeta(status: CruxMetricSnapshot['status']) {
  switch (status) {
    case 'good':
      return {
        label: 'Good',
        tone: 'bg-emerald-100 text-emerald-700',
        valueTone: 'text-emerald-600',
      };
    case 'needs-improvement':
      return {
        label: 'Needs Work',
        tone: 'bg-amber-100 text-amber-700',
        valueTone: 'text-amber-600',
      };
    case 'poor':
      return {
        label: 'Poor',
        tone: 'bg-red-100 text-red-700',
        valueTone: 'text-red-600',
      };
    default:
      return {
        label: 'Unavailable',
        tone: 'bg-gray-100 text-gray-600',
        valueTone: 'text-gray-500',
      };
  }
}

function getCruxTrendMeta(trend: CruxMetricSnapshot['trend']) {
  switch (trend) {
    case 'improving':
      return {
        label: 'Improving',
        tone: 'text-emerald-700',
      };
    case 'worsening':
      return {
        label: 'Worsening',
        tone: 'text-red-700',
      };
    case 'stable':
      return {
        label: 'Stable',
        tone: 'text-blue-700',
      };
    default:
      return {
        label: 'Limited history',
        tone: 'text-gray-500',
      };
  }
}

function formatInspectionDate(value: string | null) {
  if (!value) return 'Unavailable';

  try {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function formatAuthorityDate(value: string | null) {
  return value || 'Recent update unavailable';
}

function humanizeInspectionValue(value: string | null | undefined) {
  if (!value) return 'Unavailable';
  return value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getInspectionVerdictMeta(verdict: NonNullable<SearchConsoleSnapshot['inspection']>['verdict']) {
  switch (verdict) {
    case 'PASS':
      return {
        label: 'Indexed',
        tone: 'bg-emerald-100 text-emerald-700',
      };
    case 'PARTIAL':
      return {
        label: 'Partially Indexed',
        tone: 'bg-blue-100 text-blue-700',
      };
    case 'NEUTRAL':
      return {
        label: 'Neutral',
        tone: 'bg-amber-100 text-amber-700',
      };
    case 'FAIL':
      return {
        label: 'Not Indexed',
        tone: 'bg-red-100 text-red-700',
      };
    default:
      return {
        label: 'Unavailable',
        tone: 'bg-gray-100 text-gray-600',
      };
  }
}

type TooltipInfo = {
  title: string;
  why: string;
  risk: string;
  action?: string;
  impact?: 'Low' | 'Medium' | 'High' | 'Critical';
};

type StatusHelp = {
  why: string;
  failing: string;
  passing?: string;
  action?: string;
  impact?: TooltipInfo['impact'];
};

const statusHelp: Record<string, StatusHelp> = {
  'HTTPS Enabled': {
    why: 'HTTPS encrypts traffic between the visitor and your site.',
    failing: 'Without HTTPS, browsers may show trust warnings and sensitive data can be exposed in transit.',
    passing: 'Traffic is encrypted, which improves user trust and is expected by search engines.',
    action: 'Install a valid SSL certificate and redirect all HTTP traffic to HTTPS.',
    impact: 'Critical',
  },
  'Viewport Tag': {
    why: 'The viewport tag tells mobile browsers how to scale and render the page.',
    failing: 'Without it, layouts often look zoomed out or broken on phones, which hurts usability and mobile performance.',
    passing: 'Mobile browsers can size the page correctly for  er screens.',
    action: 'Add a meta viewport tag such as `width=device-width, initial-scale=1`.',
    impact: 'High',
  },
  'Compression Enabled': {
    why: 'Compression reduces the amount of HTML, CSS, and JavaScript sent over the network.',
    failing: 'Without compression, pages transfer more bytes and usually load slower for real users.',
    passing: 'Compressed responses are lighter and usually faster to download.',
    action: 'Enable Brotli or Gzip on the server or CDN.',
    impact: 'High',
  },
  'Favicon Present': {
    why: 'A favicon helps branding and trust in browser tabs, bookmarks, and mobile shortcuts.',
    failing: 'Missing favicons do not usually break a site, but they make the experience look less polished.',
    passing: 'The site has a visible tab icon, which improves recognition and polish.',
    action: 'Add a favicon link in the document head.',
    impact: 'Low',
  },
  'robots.txt': {
    why: 'robots.txt helps search engines understand what they may or may not crawl.',
    failing: 'Missing robots.txt can make crawling behavior less clear and can hide crawl mistakes until later.',
    passing: 'Search engines have a crawl policy file to reference.',
    action: 'Add a robots.txt file at the site root.',
    impact: 'Medium',
  },
  'sitemap.xml': {
    why: 'A sitemap helps search engines discover important URLs faster and more reliably.',
    failing: 'Missing sitemaps can slow down discovery of new or deep pages.',
    passing: 'Search engines can use the sitemap to find URLs efficiently.',
    action: 'Generate and publish a sitemap.xml file, then reference it in robots.txt.',
    impact: 'Medium',
  },
  'Single H1': {
    why: 'A single H1 usually gives a clear main topic signal for users and search engines.',
    failing: 'Missing or multiple H1s can weaken content structure and make the page harder to interpret.',
    passing: 'The page has one clear primary heading.',
    action: 'Keep one main H1 that matches the core topic of the page.',
    impact: 'Medium',
  },
  'Image Alt Text': {
    why: 'Alt text improves accessibility and helps search engines understand image content.',
    failing: 'Missing alt text hurts screen-reader users and weakens image SEO.',
    passing: 'Images include alternative text, which is good for accessibility and search.',
    action: 'Add concise, descriptive alt text to informative images.',
    impact: 'High',
  },
};

const performanceCategoryHelp: Record<string, TooltipInfo> = {
  Performance: {
    title: 'Performance Score',
    why: 'This estimates how fast and efficient the page feels for users.',
    risk: 'A low score usually means the page takes longer to paint, become interactive, or stay responsive.',
    action: 'Start with the biggest opportunities shown below.',
    impact: 'High',
  },
  Accessibility: {
    title: 'Accessibility Score',
    why: 'This measures how usable the page is for people with disabilities.',
    risk: 'A low score often means contrast, labels, semantics, or keyboard support issues.',
    action: 'Fix missing labels, contrast issues, and semantic markup first.',
    impact: 'High',
  },
  'Best Practices': {
    title: 'Best Practices Score',
    why: 'This reflects modern security and frontend implementation quality.',
    risk: 'A low score often points to unsafe, outdated, or poor implementation patterns.',
    action: 'Review browser warnings, JavaScript usage, and security-related issues.',
    impact: 'Medium',
  },
  SEO: {
    title: 'SEO Score',
    why: 'This checks whether technical SEO basics are in place for search engines.',
    risk: 'A low score can make the page harder to crawl, understand, or rank well.',
    action: 'Fix metadata, crawlability, and mobile-readiness issues first.',
    impact: 'High',
  },
};

const webVitalHelp: Record<string, TooltipInfo> = {
  LCP: {
    title: 'Largest Contentful Paint',
    why: 'LCP measures when the main visible content finishes loading.',
    risk: 'Slow LCP makes pages feel sluggish and is a strong signal that the first impression feels slow.',
    action: 'Optimize images, fonts, render-blocking resources, and server speed.',
    impact: 'Critical',
  },
  CLS: {
    title: 'Cumulative Layout Shift',
    why: 'CLS measures how much the page layout jumps while loading.',
    risk: 'High CLS creates a frustrating experience where buttons and text move unexpectedly.',
    action: 'Reserve image and ad space, and avoid injecting content above existing content.',
    impact: 'High',
  },
  TBT: {
    title: 'Total Blocking Time',
    why: 'TBT shows how long the main thread was blocked by heavy tasks.',
    risk: 'High blocking time makes the page feel laggy or unresponsive.',
    action: 'Reduce heavy JavaScript and split long tasks.',
    impact: 'High',
  },
  FCP: {
    title: 'First Contentful Paint',
    why: 'FCP measures when users first see any content on the screen.',
    risk: 'Slow FCP makes the page feel blank for too long.',
    action: 'Reduce render-blocking resources and improve initial response speed.',
    impact: 'Medium',
  },
  'Speed Index': {
    title: 'Speed Index',
    why: 'Speed Index estimates how quickly visible content appears during load.',
    risk: 'A poor score means the page looks visually incomplete for too long.',
    action: 'Prioritize above-the-fold content and shrink heavy resources.',
    impact: 'Medium',
  },
};

const extraMetricHelp: Record<string, TooltipInfo> = {
  Interactive: {
    title: 'Time to Interactive',
    why: 'This measures when the page becomes reliably usable.',
    risk: 'Slow interactivity means users can see content but still cannot use the page smoothly.',
    action: 'Reduce JavaScript work and long tasks.',
    impact: 'High',
  },
  'Max Potential FID': {
    title: 'Max Potential First Input Delay',
    why: 'This estimates the worst possible delay before the page reacts to a user input.',
    risk: 'High delay makes clicks and taps feel broken.',
    action: 'Reduce heavy scripting during load.',
    impact: 'High',
  },
  'Total Byte Weight': {
    title: 'Total Byte Weight',
    why: 'This is how much data users have to download.',
    risk: 'Large pages are slower on mobile data and lower-end devices.',
    action: 'Compress assets and remove unnecessary code or media.',
    impact: 'High',
  },
  'DOM Size': {
    title: 'DOM Size',
    why: 'This reflects how many elements the browser must manage.',
    risk: 'Large DOMs can slow rendering, scripting, and layout calculations.',
    action: 'Simplify markup and avoid very deep or repeated node trees.',
    impact: 'Medium',
  },
  'Network Requests': {
    title: 'Network Requests',
    why: 'This counts how many files the page asks the browser to fetch.',
    risk: 'Too many requests can increase latency and slow first load.',
    action: 'Combine, defer, or remove unnecessary assets.',
    impact: 'Medium',
  },
  'Server Time': {
    title: 'Server Response Time',
    why: 'This shows how long the backend took to start returning the document.',
    risk: 'Slow server response delays everything else on the page.',
    action: 'Improve hosting, caching, queries, or CDN configuration.',
    impact: 'High',
  },
};

const securityHeaderHelp: Record<string, TooltipInfo> = {
  HSTS: {
    title: 'HSTS',
    why: 'HSTS forces browsers to keep using HTTPS after the first secure visit.',
    risk: 'Without it, users can be exposed to insecure downgrade or man-in-the-middle scenarios.',
    action: 'Add a Strict-Transport-Security response header after HTTPS is fully working.',
    impact: 'High',
  },
  CSP: {
    title: 'Content-Security-Policy',
    why: 'CSP controls which scripts, styles, and other resources are allowed to load.',
    risk: 'Without it, the site has weaker protection against XSS and malicious injected resources.',
    action: 'Start with a report-only CSP, then tighten allowed sources gradually.',
    impact: 'Critical',
  },
  'X-Frame-Options': {
    title: 'X-Frame-Options',
    why: 'This header helps stop other sites from embedding your pages in hidden iframes.',
    risk: 'Without it, attackers can attempt clickjacking attacks.',
    action: 'Set `DENY` or `SAMEORIGIN` if framing is not required.',
    impact: 'Medium',
  },
  'X-Content-Type-Options': {
    title: 'X-Content-Type-Options',
    why: 'This tells browsers not to guess content types.',
    risk: 'Without it, some content can be interpreted in unsafe ways.',
    action: 'Set `X-Content-Type-Options: nosniff` on responses.',
    impact: 'Medium',
  },
};

const opportunityHelp = [
  {
    match: /unused javascript/i,
    why: 'Unused JavaScript still has to be downloaded, parsed, and often executed, which slows down first load and interactivity.',
  },
  {
    match: /unused css/i,
    why: 'Unused CSS increases transfer size and can delay rendering, especially on slower devices.',
  },
  {
    match: /render-blocking/i,
    why: 'Render-blocking files delay when users first see content on the screen.',
  },
  {
    match: /image/i,
    why: 'Heavy or unoptimized images are one of the most common causes of slow pages.',
  },
  {
    match: /server response/i,
    why: 'A slow backend delays every other loading step because the browser must wait for the initial response.',
  },
  {
    match: /cache/i,
    why: 'Poor caching makes repeat visits slower because the browser has to download resources again.',
  },
];

function getOpportunityReason(title: string) {
  return opportunityHelp.find((item) => item.match.test(title))?.why || 'This issue affects speed, responsiveness, or how quickly the page becomes usable.';
}

function cleanRecommendationText(text: string) {
  return text
    .replace(/\s*\[Learn how[^\]]*\]\((https?:\/\/[^\s)]+)\)/gi, '')
    .replace(/\s*\(https?:\/\/[^\s)]+\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getStatusTooltip(label: string, ok: boolean): TooltipInfo | null {
  const help = statusHelp[label];
  if (!help) return null;

  return {
    title: label,
    why: help.why,
    risk: ok ? help.passing || help.why : help.failing,
    action: ok ? undefined : help.action,
    impact: help.impact,
  };
}

function HelpTooltip({ info }: { info?: TooltipInfo | null }) {
  if (!info) return null;

  return (
    <div className="group relative flex-shrink-0">
      <button
        type="button"
        className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-400 transition-colors hover:border-emerald-200 hover:text-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
        aria-label={`More info about ${info.title}`}
      >
        <Info className="w-3 h-3" />
      </button>
      <div className="absolute right-0 top-full z-30 mt-2 hidden w-72 rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-2xl group-hover:block group-focus-within:block">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-bold text-gray-900">{info.title}</p>
          {info.impact && (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              {info.impact}
            </span>
          )}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-gray-600">{info.why}</p>
        <p className="mt-2 text-xs leading-relaxed text-gray-700">{info.risk}</p>
        {info.action && <p className="mt-2 text-xs font-medium leading-relaxed text-emerald-700">Next step: {info.action}</p>}
      </div>
    </div>
  );
}

type MetricAssessment = {
  label: 'Good' | 'Needs Work' | 'Poor' | 'No Data';
  note: string;
  tone: 'good' | 'warn' | 'bad' | 'neutral';
};

function parseNumericValue(value: string | number) {
  if (typeof value === 'number') return value;
  const normalized = value.replace(/,/g, '');
  const match = normalized.match(/-?\d+(\.\d+)?/);
  return match ? parseFloat(match[0]) : null;
}

function parseDurationToMs(value: string | number) {
  if (typeof value === 'number') return value;
  const normalized = value.toLowerCase().replace(/,/g, '');
  const amount = parseNumericValue(normalized);
  if (amount === null) return null;
  if (normalized.includes('ms')) return amount;
  if (normalized.includes(' s') || normalized.endsWith('s')) return amount * 1000;
  return amount;
}

function parseSizeToKiB(value: string | number) {
  if (typeof value === 'number') return value / 1024;
  const normalized = value.toLowerCase().replace(/,/g, '');
  const amount = parseNumericValue(normalized);
  if (amount === null) return null;
  if (normalized.includes('gib') || normalized.includes(' gb')) return amount * 1024 * 1024;
  if (normalized.includes('mib') || normalized.includes(' mb')) return amount * 1024;
  if (normalized.includes('kib') || normalized.includes(' kb')) return amount;
  if (normalized.includes('bytes') || normalized.endsWith('b')) return amount / 1024;
  return amount;
}

function getMetricAssessment(label: string, value: string | number): MetricAssessment {
  const scoreAssessment = (score: number) => {
    if (score >= 90) return { label: 'Good', note: 'Good at 90 or above.', tone: 'good' } as const;
    if (score >= 50) return { label: 'Needs Work', note: 'Needs work between 50 and 89.', tone: 'warn' } as const;
    return { label: 'Poor', note: 'Poor below 50.', tone: 'bad' } as const;
  };

  const rangeAssessment = (current: number | null, goodMax: number, okMax: number, goodNote: string, okNote: string, poorNote: string) => {
    if (current === null || Number.isNaN(current)) {
      return { label: 'No Data', note: 'No threshold available for this value.', tone: 'neutral' } as const;
    }
    if (current <= goodMax) return { label: 'Good', note: goodNote, tone: 'good' } as const;
    if (current <= okMax) return { label: 'Needs Work', note: okNote, tone: 'warn' } as const;
    return { label: 'Poor', note: poorNote, tone: 'bad' } as const;
  };

  switch (label) {
    case 'Performance':
    case 'Accessibility':
    case 'Best Practices':
    case 'SEO': {
      const score = parseNumericValue(value);
      return score === null ? { label: 'No Data', note: 'No score returned.', tone: 'neutral' } : scoreAssessment(score);
    }
    case 'LCP':
      return rangeAssessment(parseDurationToMs(value), 2500, 4000, 'Good under 2.5s.', 'Needs work from 2.5s to 4.0s.', 'Poor above 4.0s.');
    case 'CLS':
      return rangeAssessment(parseNumericValue(value), 0.1, 0.25, 'Good at 0.10 or lower.', 'Needs work from 0.10 to 0.25.', 'Poor above 0.25.');
    case 'TBT':
      return rangeAssessment(parseDurationToMs(value), 200, 600, 'Good under 200ms.', 'Needs work from 200ms to 600ms.', 'Poor above 600ms.');
    case 'FCP':
      return rangeAssessment(parseDurationToMs(value), 1800, 3000, 'Good under 1.8s.', 'Needs work from 1.8s to 3.0s.', 'Poor above 3.0s.');
    case 'Speed Index':
      return rangeAssessment(parseDurationToMs(value), 3400, 5800, 'Good under 3.4s.', 'Needs work from 3.4s to 5.8s.', 'Poor above 5.8s.');
    case 'Interactive':
      return rangeAssessment(parseDurationToMs(value), 3800, 7300, 'Good under 3.8s.', 'Needs work from 3.8s to 7.3s.', 'Poor above 7.3s.');
    case 'Max Potential FID':
      return rangeAssessment(parseDurationToMs(value), 200, 500, 'Good under 200ms.', 'Needs work from 200ms to 500ms.', 'Poor above 500ms.');
    case 'Server Time':
      return rangeAssessment(parseDurationToMs(value), 800, 1800, 'Good under 800ms.', 'Needs work from 800ms to 1.8s.', 'Poor above 1.8s.');
    case 'Total Byte Weight':
      return rangeAssessment(parseSizeToKiB(value), 1600, 3200, 'Good under 1.6 MiB.', 'Needs work from 1.6 MiB to 3.2 MiB.', 'Poor above 3.2 MiB.');
    case 'DOM Size':
      return rangeAssessment(parseNumericValue(value), 800, 1400, 'Good under 800 elements.', 'Needs work from 800 to 1,400 elements.', 'Poor above 1,400 elements.');
    case 'Network Requests':
      return rangeAssessment(parseNumericValue(value), 50, 100, 'Good under 50 requests.', 'Needs work from 50 to 100 requests.', 'Poor above 100 requests.');
    default:
      return { label: 'No Data', note: 'No threshold defined for this metric.', tone: 'neutral' };
  }
}

function getMetricToneClasses(tone: MetricAssessment['tone']) {
  switch (tone) {
    case 'good':
      return {
        value: 'text-emerald-700',
        chip: 'bg-emerald-100 text-emerald-700',
      };
    case 'warn':
      return {
        value: 'text-amber-700',
        chip: 'bg-amber-100 text-amber-700',
      };
    case 'bad':
      return {
        value: 'text-red-700',
        chip: 'bg-red-100 text-red-700',
      };
    default:
      return {
        value: 'text-gray-700',
        chip: 'bg-gray-100 text-gray-600',
      };
  }
}

function MetricTile({
  label,
  value,
  help,
  valueClassName = 'text-lg font-bold text-gray-800',
  hint,
}: {
  label: string;
  value: string | number;
  help?: TooltipInfo | null;
  valueClassName?: string;
  hint?: string;
}) {
  const assessment = getMetricAssessment(label, value);
  const tone = getMetricToneClasses(assessment.tone);

  return (
    <div className="p-4 bg-gray-50 rounded-2xl">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] text-gray-400 uppercase font-bold">{label}</p>
          <span className={cn('mt-2 inline-flex rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide', tone.chip)}>
            {assessment.label}
          </span>
        </div>
        <HelpTooltip info={help} />
      </div>
      <p className={cn(valueClassName, tone.value)}>{value}</p>
      <p className="mt-2 text-xs leading-relaxed text-gray-500">{assessment.note}</p>
      {hint && <p className="mt-1 text-xs leading-relaxed text-gray-500">{hint}</p>}
    </div>
  );
}

function CruxHistoryBars({ metric }: { metric: CruxMetricSnapshot }) {
  const recentHistory = metric.history.filter((item) => item.p75 != null).slice(-8);
  const maxValue = Math.max(...recentHistory.map((item) => item.p75 || 0), 0);

  if (recentHistory.length === 0) {
    return <p className="text-xs text-gray-400">Not enough recent history yet.</p>;
  }

  return (
    <div className="space-y-3">
      <div className="flex h-16 items-end gap-1.5">
        {recentHistory.map((item) => {
          const valueLabel = item.p75 == null ? 'Unavailable' : formatCruxMetricValue({ ...metric, p75: item.p75, history: [] });
          const height = maxValue > 0 && item.p75 != null ? Math.max(16, Math.round((item.p75 / maxValue) * 64)) : 16;

          return (
            <div key={`${metric.id}-${item.label}`} className="flex min-w-0 flex-1 flex-col items-center gap-2">
              <div
                title={`${item.label}: ${valueLabel}`}
                className={cn(
                  'w-full rounded-t-xl',
                  metric.status === 'good'
                    ? 'bg-emerald-400/90'
                    : metric.status === 'needs-improvement'
                    ? 'bg-amber-400/90'
                    : metric.status === 'poor'
                    ? 'bg-red-400/90'
                    : 'bg-gray-300'
                )}
                style={{ height }}
              />
              <span className="text-[10px] font-semibold text-gray-400">{item.label}</span>
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-3 text-[11px]">
        <span className={cn('font-bold uppercase tracking-wide', getCruxTrendMeta(metric.trend).tone)}>{getCruxTrendMeta(metric.trend).label}</span>
        <span className="text-gray-500">Last {recentHistory.length} weeks</span>
      </div>
    </div>
  );
}

function deriveSeoScore(data: SiteData) {
  if (data.pageSpeed.desktop?.seo) return data.pageSpeed.desktop.seo;

  let score = 100;
  if (!data.title) score -= 20;
  if (!data.metaDescription) score -= 20;
  if (!data.seoQuality.hasH1) score -= 15;
  if (data.seoQuality.hasMultipleH1) score -= 10;
  if (!data.checks.hasRobots) score -= 10;
  if (!data.checks.hasSitemap) score -= 10;
  if (data.stats.imagesWithoutAlt > 0) score -= 15;
  if (!data.indexing.isIndexable) score -= 25;
  if (data.indexing.canonicalStatus === 'missing' || data.indexing.canonicalStatus === 'invalid') score -= 10;
  if (data.indexing.schemaCount === 0) score -= 5;
  return Math.max(0, score);
}

function deriveTechnicalScore(data: SiteData) {
  if (data.pageSpeed.desktop?.bestPractices) return data.pageSpeed.desktop.bestPractices;

  let score = 100;
  if (!data.checks.isHttps) score -= 25;
  if (!data.checks.hasViewport) score -= 15;
  if (data.checks.compression === 'None') score -= 10;
  if (!data.checks.securityHeaders.hsts) score -= 10;
  if (!data.checks.securityHeaders.csp) score -= 15;
  if (!data.checks.securityHeaders.xFrameOptions) score -= 10;
  if (!data.checks.securityHeaders.xContentTypeOptions) score -= 5;
  if (!data.checks.hasFavicon) score -= 5;
  if (data.checks.httpToHttpsRedirect === false) score -= 10;
  if (data.checks.hostRedirectAligned === false) score -= 8;
  if (!data.checks.cacheControl && !data.checks.expiresHeader && !data.checks.etag) score -= 8;
  if (data.stats.unminifiedJsAssets > 0) score -= 6;
  if (data.stats.unminifiedCssAssets > 0) score -= 6;
  return Math.max(0, score);
}

function deriveSocialScore(data: SiteData) {
  let score = 100;
  if (!data.social.ogTitle) score -= 15;
  if (!data.social.ogDescription) score -= 15;
  if (!data.social.ogImage) score -= 20;
  if (!data.social.twitterCard) score -= 10;
  if (!data.social.twitterTitle) score -= 10;
  if (!data.social.twitterImage) score -= 15;
  if (data.socialLinks.length === 0) score -= 15;
  return Math.max(0, score);
}

function buildPriorityActions(data: SiteData, activePageSpeed: PageSpeedReport | null) {
  const actions: string[] = [];

  if (activePageSpeed?.opportunities?.length) {
    actions.push(`Performance: ${activePageSpeed.opportunities[0].title}`);
  }
  if (!data.indexing.isIndexable) {
    actions.push('SEO: this page is marked as noindex, so search engines may skip it.');
  }
  if (!data.sitemap.detected) {
    actions.push('SEO: publish a sitemap so important URLs are easier to discover.');
  }
  if (!data.metaDescription) {
    actions.push('SEO: add a meta description so search results have clearer copy.');
  }
  if (data.headings.h1s.length !== 1) {
    actions.push(`SEO: use exactly one H1 heading. The page currently has ${data.headings.h1s.length}.`);
  }
  if (!data.checks.isHttps) {
    actions.push('Technical: enable HTTPS so the site is secure and trusted.');
  }
  if (data.checks.httpToHttpsRedirect === false) {
    actions.push('Technical: redirect HTTP visitors to HTTPS automatically so the secure version is always used.');
  }
  if (data.checks.hostRedirectAligned === false) {
    actions.push('Technical: align the www and non-www versions so they resolve to one preferred host.');
  }
  if (!data.checks.securityHeaders.csp) {
    actions.push('Technical: add a Content-Security-Policy header.');
  }
  if (!data.checks.cacheControl && !data.checks.expiresHeader && !data.checks.etag) {
    actions.push('Technical: add caching headers so browsers can reuse files instead of downloading them again.');
  }
  if (data.stats.unminifiedJsAssets > 0) {
    actions.push(`Performance: review ${data.stats.unminifiedJsAssets} JavaScript asset${data.stats.unminifiedJsAssets === 1 ? '' : 's'} that do not look production-minified.`);
  }
  if (data.stats.unminifiedCssAssets > 0) {
    actions.push(`Performance: review ${data.stats.unminifiedCssAssets} stylesheet${data.stats.unminifiedCssAssets === 1 ? '' : 's'} that do not look production-minified.`);
  }
  if (data.stats.sampledImagesChecked > 0 && data.stats.sampledImagesWithCaching < data.stats.sampledImagesChecked) {
    actions.push('Performance: some sampled images do not appear to use reusable caching headers.');
  }
  if (!data.social.ogImage) {
    actions.push('Social: set an Open Graph image so shared links look complete.');
  }
  if (data.stats.imagesWithoutAlt > 0) {
    actions.push(`SEO: add alt text to ${data.stats.imagesWithoutAlt} image${data.stats.imagesWithoutAlt === 1 ? '' : 's'}.`);
  }
  if (data.linkHealth.internalBroken > 0 || data.linkHealth.externalBroken > 0) {
    const brokenExample = data.linkHealth.samples.find((item) => !(typeof item.status === 'number' && item.status >= 200 && item.status < 400));
    actions.push(
      brokenExample
        ? `Technical: fix ${data.linkHealth.internalBroken + data.linkHealth.externalBroken} broken checked link${data.linkHealth.internalBroken + data.linkHealth.externalBroken === 1 ? '' : 's'}, starting with ${getReadableUrl(brokenExample.url)}.`
        : `Technical: fix ${data.linkHealth.internalBroken + data.linkHealth.externalBroken} broken checked link${data.linkHealth.internalBroken + data.linkHealth.externalBroken === 1 ? '' : 's'}.`
    );
  }

  return actions.slice(0, 5);
}

function buildQuickWins(data: SiteData) {
  const items: string[] = [];
  if (data.pageSpeed.desktop?.performance && data.pageSpeed.desktop.performance >= 90) {
    items.push('Strong desktop performance score.');
  }
  if (data.stats.imagesWithoutAlt === 0) {
    items.push('All images already have alt text.');
  }
  if (data.checks.isHttps) {
    items.push('HTTPS is enabled.');
  }
  if (data.checks.httpToHttpsRedirect === true) {
    items.push('HTTP requests appear to redirect to HTTPS.');
  }
  if (data.checks.hostRedirectAligned === true) {
    items.push('www and non-www hosts appear to resolve to one preferred version.');
  }
  if (data.socialLinks.length > 0) {
    items.push(`Detected ${data.socialLinks.length} live social profile link${data.socialLinks.length === 1 ? '' : 's'}.`);
  }
  if (data.checks.hasRobots) {
    items.push('robots.txt is present.');
  }
  if (data.checks.cacheControl || data.checks.expiresHeader || data.checks.etag) {
    items.push('Caching headers were detected on the page response.');
  }
  if (data.sitemap.detected) {
    items.push(`Sitemap detected (${data.sitemap.type}).`);
  }
  if (data.indexing.schemaCount > 0) {
    items.push(`Structured data found: ${data.indexing.schemaCount} schema block${data.indexing.schemaCount === 1 ? '' : 's'}.`);
  }
  if (data.stats.sampledImagesChecked > 0 && data.stats.sampledImagesChecked === data.stats.sampledImagesWithCaching) {
    items.push('Sampled image assets appear to use browser caching.');
  }
  return items.slice(0, 4);
}

function buildOutreachProfile(data: SiteData, activePageSpeed: PageSpeedReport | null) {
  const hostname = getHostnameLabel(data.url);
  const issues: { label: string; weight: number; angle: string }[] = [];

  if (data.linkHealth.internalBroken + data.linkHealth.externalBroken > 0) {
    issues.push({
      label: `${data.linkHealth.internalBroken + data.linkHealth.externalBroken} checked links are failing`,
      weight: 18,
      angle: 'Lead with broken links and trust issues.',
    });
  }
  if (!data.sitemap.detected) {
    issues.push({
      label: 'Sitemap is missing',
      weight: 12,
      angle: 'Lead with discovery and indexing basics.',
    });
  }
  if (!data.indexing.isIndexable) {
    issues.push({
      label: 'Page looks noindex or not indexable',
      weight: 12,
      angle: 'Lead with indexing and visibility risk.',
    });
  }
  if (!data.metaDescription) {
    issues.push({
      label: 'Meta description is missing',
      weight: 8,
      angle: 'Lead with search snippet quality and click-through improvements.',
    });
  }
  if (data.headings.h1s.length !== 1) {
    issues.push({
      label: `Heading structure is weak (${data.headings.h1s.length} H1 tags)`,
      weight: 7,
      angle: 'Lead with on-page clarity and structure.',
    });
  }
  if (activePageSpeed?.performance !== undefined && activePageSpeed.performance < 90) {
    issues.push({
      label: activePageSpeed.performance < 50 ? 'Performance score is poor' : 'Performance still needs work',
      weight: activePageSpeed.performance < 50 ? 15 : 10,
      angle: 'Lead with speed, mobile UX, and conversion friction.',
    });
  }
  if (!data.social.ogImage) {
    issues.push({
      label: 'Open Graph image is missing',
      weight: 6,
      angle: 'Lead with weak social sharing previews.',
    });
  }
  if (data.indexing.schemaCount === 0) {
    issues.push({
      label: 'No structured data was detected',
      weight: 6,
      angle: 'Lead with weak search context and rich-result readiness.',
    });
  }
  if (!data.checks.cacheControl && !data.checks.expiresHeader && !data.checks.etag) {
    issues.push({
      label: 'Caching headers are missing',
      weight: 6,
      angle: 'Lead with repeat-visit performance and delivery cleanup.',
    });
  }
  if (data.stats.imagesWithoutAlt > 0) {
    issues.push({
      label: `${data.stats.imagesWithoutAlt} images are missing alt text`,
      weight: 5,
      angle: 'Lead with accessibility and image SEO cleanup.',
    });
  }
  if (!data.checks.securityHeaders.csp) {
    issues.push({
      label: 'Content-Security-Policy is missing',
      weight: 4,
      angle: 'Lead with technical trust and security basics.',
    });
  }

  const score = Math.min(100, issues.reduce((sum, item) => sum + item.weight, 20));
  const fit: OutreachFit = score >= 70 ? 'high' : score >= 45 ? 'medium' : 'low';
  const label = fit === 'high' ? 'Strong Outreach Fit' : fit === 'medium' ? 'Moderate Outreach Fit' : 'Low Outreach Fit';
  const topIssue = issues[0]?.label || 'No standout outreach issue';
  const angle = issues[0]?.angle || 'Lead with a broad website health review.';
  const opener = `I checked ${hostname} and noticed ${topIssue.toLowerCase()}. I put together a short website audit that explains the issue in plain English and highlights a few quick wins.`;

  return {
    score,
    fit,
    label,
    angle,
    subject: `Quick website audit note for ${hostname}`,
    opener,
    issues: issues.slice(0, 4).map((item) => item.label),
  };
}

function buildAuditReview(data: SiteData, activePageSpeed: PageSpeedReport | null) {
  const critical: string[] = [];
  const recommended: string[] = [];
  const good: string[] = [];

  if (!data.checks.isHttps) critical.push('HTTPS is not fully enabled.');
  else good.push('HTTPS is enabled.');

  if (data.checks.httpToHttpsRedirect === false) critical.push('HTTP does not appear to redirect cleanly to HTTPS.');
  else if (data.checks.httpToHttpsRedirect === true) good.push('HTTP requests appear to redirect to HTTPS.');

  if (data.checks.hostRedirectAligned === false) recommended.push('www and non-www versions do not appear to resolve to one preferred host.');
  else if (data.checks.hostRedirectAligned === true) good.push('www and non-www host versions appear aligned.');

  if (!data.indexing.isIndexable) critical.push('This page is marked as noindex.');
  else good.push('No noindex signal was detected.');

  if (!data.metaDescription) recommended.push('Meta description is missing.');
  else good.push('Meta description is present.');

  if (!data.checks.hasRobots) recommended.push('robots.txt is missing.');
  else good.push('robots.txt is present.');

  if (!data.checks.hasSitemap) recommended.push('sitemap.xml is missing.');
  else good.push('Sitemap was detected.');

  if (data.indexing.canonicalStatus === 'missing') recommended.push('Canonical URL is missing.');
  else if (data.indexing.canonicalStatus === 'invalid') critical.push('Canonical URL appears invalid.');
  else if (data.indexing.canonicalStatus === 'self') good.push('Canonical points to this page.');

  if (data.headings.h1s.length !== 1) recommended.push('The page should use exactly one H1.');
  else good.push('Single H1 detected.');

  if (data.stats.imagesWithoutAlt > 0) recommended.push(`${data.stats.imagesWithoutAlt} images are missing alt text.`);
  else good.push('All images include alt text.');

  if (data.indexing.schemaCount === 0) recommended.push('No structured data blocks were detected.');
  else good.push(`Structured data detected (${data.indexing.schemaCount}).`);

  if (!data.checks.cacheControl && !data.checks.expiresHeader && !data.checks.etag) {
    recommended.push('Caching headers are missing on the page response.');
  } else {
    good.push('Caching headers were detected.');
  }

  if (data.stats.unminifiedJsAssets > 0) recommended.push(`${data.stats.unminifiedJsAssets} JavaScript asset${data.stats.unminifiedJsAssets === 1 ? '' : 's'} do not look minified.`);
  else if (data.stats.scriptCount > 0) good.push('JavaScript asset names look production-ready.');

  if (data.stats.unminifiedCssAssets > 0) recommended.push(`${data.stats.unminifiedCssAssets} stylesheet${data.stats.unminifiedCssAssets === 1 ? '' : 's'} do not look minified.`);
  else if (data.stats.styleCount > 0) good.push('Stylesheet asset names look production-ready.');

  if (data.stats.sampledImagesChecked > 0 && data.stats.sampledImagesWithCaching < data.stats.sampledImagesChecked) {
    recommended.push(`${data.stats.sampledImagesChecked - data.stats.sampledImagesWithCaching} sampled image asset${data.stats.sampledImagesChecked - data.stats.sampledImagesWithCaching === 1 ? '' : 's'} may be missing reusable caching headers.`);
  } else if (data.stats.sampledImagesChecked > 0) {
    good.push('Sampled image assets appear cache-friendly.');
  }

  if (data.linkHealth.internalBroken + data.linkHealth.externalBroken > 0) {
    const brokenExample = data.linkHealth.samples.find((item) => !(typeof item.status === 'number' && item.status >= 200 && item.status < 400));
    critical.push(
      brokenExample
        ? `${data.linkHealth.internalBroken + data.linkHealth.externalBroken} checked links are broken. Example: ${getReadableUrl(brokenExample.url)}`
        : `${data.linkHealth.internalBroken + data.linkHealth.externalBroken} checked links are broken.`
    );
  } else if (data.linkHealth.samples.length > 0) {
    good.push('Checked links look healthy.');
  }

  if (!data.social.ogImage) recommended.push('Open Graph image is missing.');
  else good.push('Open Graph image detected.');

  if (activePageSpeed?.performance !== undefined) {
    if (activePageSpeed.performance < 50) critical.push('Performance score is poor.');
    else if (activePageSpeed.performance < 90) recommended.push('Performance still has room to improve.');
    else good.push('Performance score is strong.');
  }

  return {
    total: critical.length + recommended.length + good.length,
    critical,
    recommended,
    good,
  };
}

function getFindingPriority(text: string, severity: FindingSeverity): FindingPriority {
  if (severity === 'good') return 'Healthy';
  if (severity === 'critical') return 'Critical';
  if (/meta description|robots\.txt|sitemap|canonical|exactly one h1|www and non-www/i.test(text)) return 'High';
  if (/alt text|structured data|caching|javascript asset|stylesheet|sampled image|performance still/i.test(text)) return 'Medium';
  return 'Low';
}

function getFindingDetails(text: string, data: SiteData, activePageSpeed: PageSpeedReport | null) {
  const value = text.toLowerCase();
  const noValue = 'Not reported by this scan';
  let evidence = `The current scan flagged: ${text}`;
  let whyItMatters = 'This can affect how people use the page or how search engines and browsers interpret it.';
  let recommendation = 'Review the related setting, make a targeted change, and run the audit again to confirm the result.';

  if (value.includes('http does not appear to redirect')) {
    evidence = 'The HTTP-to-HTTPS redirect check did not confirm a redirect to the secure URL.';
    whyItMatters = 'Visitors and crawlers may reach separate HTTP and HTTPS versions of the same page.';
    recommendation = 'Configure a permanent server-side redirect from HTTP to the matching HTTPS URL, then update internal links and canonical URLs.';
  } else if (value.includes('http requests appear to redirect')) {
    evidence = 'The HTTP-to-HTTPS redirect check confirmed that HTTP requests redirect to HTTPS.';
    whyItMatters = 'A consistent redirect keeps visitors and crawlers on the secure page version.';
    recommendation = 'Keep the redirect in place and verify that it remains active after hosting or routing changes.';
  } else if (value.includes('https')) {
    evidence = `Audited URL: ${data.url}. HTTPS detected: ${data.checks.isHttps ? 'yes' : 'no'}.`;
    whyItMatters = 'HTTPS protects page traffic and avoids browser security warnings.';
    recommendation = data.checks.isHttps
      ? 'Keep the TLS certificate valid and use HTTPS consistently in canonical URLs and internal links.'
      : 'Install a valid TLS certificate and serve the page over HTTPS.';
  } else if (value.includes('www and non-www')) {
    evidence = `Preferred-host alignment check: ${data.checks.hostRedirectAligned === null ? 'not confirmed' : data.checks.hostRedirectAligned ? 'aligned' : 'not aligned'}.`;
    whyItMatters = 'Two host variants can split canonical signals and create duplicate URL versions.';
    recommendation = 'Choose one hostname, redirect the alternate hostname to it with a permanent redirect, and use that hostname consistently in canonical URLs and internal links.';
  } else if (value.includes('noindex')) {
    evidence = `Indexable: ${data.indexing.isIndexable ? 'yes' : 'no'}; meta robots: ${data.indexing.metaRobots || 'not set'}; X-Robots-Tag: ${data.indexing.xRobotsTag || 'not set'}.`;
    whyItMatters = 'A noindex directive can keep a page out of search results.';
    recommendation = 'Confirm that the page is meant to appear in search. If it should be indexed, remove the unintended noindex directive from the meta robots tag or X-Robots-Tag header, then request reindexing in Search Console.';
  } else if (value.includes('meta description')) {
    evidence = `Meta description length: ${data.seoQuality.descriptionLength} characters.`;
    whyItMatters = 'A useful description can help searchers understand the page before they click.';
    recommendation = 'Write a unique, accurate summary of the page. Keep it readable, describe the main value, and avoid repeating the same description across pages.';
  } else if (value.includes('robots.txt')) {
    evidence = `robots.txt found: ${data.checks.hasRobots ? 'yes' : 'no'}; detected content: ${data.checks.robotsContent ? data.checks.robotsContent.slice(0, 180) : noValue}.`;
    whyItMatters = 'The file gives crawlers guidance about which paths they may request.';
    recommendation = 'Add a robots.txt file at the site root when you need crawler rules. Check that important public pages and assets are not blocked.';
  } else if (value.includes('sitemap')) {
    evidence = `Sitemap detected: ${data.sitemap.detected ? 'yes' : 'no'}; URL: ${data.sitemap.url || noValue}; type: ${data.sitemap.type}.`;
    whyItMatters = 'A sitemap helps search engines discover the canonical URLs a site wants crawled.';
    recommendation = 'Generate an XML sitemap containing canonical, indexable URLs, publish it at a stable URL, reference it in robots.txt, and submit it in Search Console.';
  } else if (value.includes('canonical')) {
    evidence = `Canonical status: ${data.indexing.canonicalStatus}; canonical URL: ${data.social.canonical || noValue}.`;
    whyItMatters = 'Canonical tags help search engines identify the preferred version when similar URLs exist.';
    recommendation = 'Add one valid absolute canonical URL that points to the preferred page version. Check protocol, hostname, redirects, and trailing-slash consistency.';
  } else if (value.includes('h1')) {
    evidence = `H1 count: ${data.headings.h1s.length}; detected headings: ${data.headings.h1s.slice(0, 3).join(' · ') || 'none'}.`;
    whyItMatters = 'A clear primary heading helps visitors understand the page topic and gives search engines a useful page-structure signal.';
    recommendation = 'Use one descriptive primary H1 that matches the page purpose. Keep other section headings in the H2–H6 hierarchy.';
  } else if (value.includes('alt text')) {
    evidence = `Images missing alt text: ${data.stats.imagesWithoutAlt}; total images detected: ${data.stats.imageCount}.`;
    whyItMatters = 'Meaningful alternative text makes informative images understandable to people using screen readers and when images do not load.';
    recommendation = 'Add concise, descriptive alt text to informative images. Use an empty alt attribute for purely decorative images rather than repeating nearby text.';
  } else if (value.includes('structured data')) {
    evidence = `Schema blocks detected: ${data.indexing.schemaCount}; types: ${data.indexing.schemaTypes.join(', ') || 'none'}.`;
    whyItMatters = 'Relevant structured data can help search engines interpret supported entities and page details.';
    recommendation = 'Add only schema types that accurately describe visible page content, then validate the markup and keep it consistent with the page.';
  } else if (value.includes('caching headers')) {
    evidence = `Cache-Control: ${data.checks.cacheControl || 'not set'}; Expires: ${data.checks.expiresHeader || 'not set'}; ETag: ${data.checks.etag || 'not set'}.`;
    whyItMatters = 'Reusable caching can reduce repeat downloads and improve load times for returning visitors.';
    recommendation = 'Set cache headers appropriate to the resource. Use longer lifetimes for versioned static assets and shorter or revalidated caching for HTML that changes often.';
  } else if (value.includes('javascript asset') || value.includes('stylesheet')) {
    const isJs = value.includes('javascript');
    evidence = isJs
      ? `Unminified JavaScript assets: ${data.stats.unminifiedJsAssets} of ${data.stats.scriptCount} detected.`
      : `Unminified stylesheets: ${data.stats.unminifiedCssAssets} of ${data.stats.styleCount} detected.`;
    whyItMatters = 'Unminified files can add avoidable bytes to the page download.';
    recommendation = 'Enable production minification in the build pipeline and verify that the deployed HTML references the generated minified bundles.';
  } else if (value.includes('sampled image')) {
    evidence = `Sampled images with caching: ${data.stats.sampledImagesWithCaching} of ${data.stats.sampledImagesChecked} checked.`;
    whyItMatters = 'Images are often among the largest page resources, so reusable caching can reduce repeat transfer costs.';
    recommendation = 'Serve images with appropriate cache headers, use versioned asset URLs when content changes, and review cache behaviour at the CDN or origin.';
  } else if (value.includes('checked links are broken')) {
    const broken = data.linkHealth.samples.find((item) => !(typeof item.status === 'number' && item.status >= 200 && item.status < 400));
    evidence = `Broken links: ${data.linkHealth.internalBroken} internal and ${data.linkHealth.externalBroken} external. Example: ${broken ? `${getReadableUrl(broken.url)} (status ${broken.status})` : noValue}.`;
    whyItMatters = 'Broken destinations interrupt visitors and can leave important navigation or references unusable.';
    recommendation = 'Update links to working destinations, remove links that are no longer needed, or add a relevant redirect for URLs that have moved. Recheck the affected links after the change.';
  } else if (value.includes('open graph image')) {
    evidence = `Open Graph image: ${data.social.ogImage || 'not found'}.`;
    whyItMatters = 'Without an Open Graph image, social previews may use an unrelated or missing thumbnail.';
    recommendation = 'Add an accessible Open Graph image that represents the page and check the preview using the relevant social sharing debugger.';
  } else if (value.includes('performance')) {
    evidence = activePageSpeed
      ? `Performance score: ${activePageSpeed.performance}/100; LCP: ${activePageSpeed.vitals.lcp}; CLS: ${activePageSpeed.vitals.cls}; TBT: ${activePageSpeed.vitals.tbt}.`
      : 'A detailed PageSpeed result was not available for this device.';
    whyItMatters = 'Slow loading and delayed interactions make pages harder to use, especially on mobile connections.';
    const topOpportunity = activePageSpeed?.opportunities[0];
    recommendation = topOpportunity
      ? `Start with the reported opportunity “${topOpportunity.title}”: ${topOpportunity.description}`
      : 'Review the performance tab for the largest page resources, image delivery, server response time, and blocking scripts. Fix the largest measured bottleneck first.';
  }

  if (/^(https is enabled|http requests appear to redirect|www and non-www host versions appear aligned|no noindex signal|meta description is present|robots\\.txt is present|sitemap was detected|canonical points to this page|single h1 detected|all images include alt text|structured data detected|caching headers were detected|javascript asset names look production-ready|stylesheet asset names look production-ready|sampled image assets appear cache-friendly|checked links look healthy|open graph image detected|performance score is strong)/i.test(text)) {
    recommendation = 'No immediate fix is needed. Keep this configuration in place and check it again after significant site or deployment changes.';
  }

  return { evidence, whyItMatters, recommendation };
}

function getSocialPreviewContent(siteData: SiteData, socialTab: SocialTab) {
  if (socialTab === 'og') {
    return {
      image: siteData.social.ogImage,
      title: siteData.social.ogTitle || siteData.title || 'Untitled page',
      description: siteData.social.ogDescription || siteData.metaDescription || 'No Open Graph description found.',
      empty: 'No Open Graph image found',
      badge: 'Facebook / Open Graph',
    };
  }

  return {
    image: siteData.social.twitterImage,
    title: siteData.social.twitterTitle || siteData.title || 'Untitled page',
    description: `Card type: ${siteData.social.twitterCard || 'Summary'}`,
    empty: 'No Twitter image found',
    badge: 'Twitter Card',
  };
}

function StatusPill({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div
      className={cn(
        'p-3 rounded-2xl border text-xs font-bold flex items-center justify-between gap-3',
        ok ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-amber-50 border-amber-100 text-amber-700'
      )}
    >
      <span>{label}</span>
      <div className="flex items-center gap-2">
        <HelpTooltip info={getStatusTooltip(label, ok)} />
        {ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
      </div>
    </div>
  );
}

function SectionCard({
  title,
  icon: Icon,
  children,
  aside,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
      <div className="flex items-start justify-between gap-4 mb-6">
        <h3 className="text-2xl font-bold flex items-center gap-3">
          <Icon className="text-emerald-600 w-6 h-6" />
          {title}
        </h3>
        {aside}
      </div>
      {children}
    </div>
  );
}

function GuideLinkRow({ guides }: { guides: GuideLink[] }) {
  if (guides.length === 0) return null;

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {guides.map((guide) => (
        <a
          key={guide.id}
          href={guide.href}
          className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-2 text-[11px] font-black uppercase tracking-[0.16em] text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-50"
        >
          {guide.title}
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      ))}
    </div>
  );
}

function HelpfulGuidesPanel({
  title,
  intro,
  guides,
}: {
  title: string;
  intro: string;
  guides: GuideLink[];
}) {
  if (guides.length === 0) return null;

  return (
    <SectionCard title={title} icon={FileText}>
      <p className="max-w-3xl text-sm leading-relaxed text-gray-500">{intro}</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {guides.map((guide) => (
          <a
            key={guide.id}
            href={guide.href}
            className="rounded-2xl border border-gray-100 bg-gray-50 p-5 transition hover:border-emerald-200 hover:bg-emerald-50"
          >
            <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">Helpful guide</p>
            <p className="mt-3 text-lg font-bold text-gray-900">{guide.title}</p>
            <p className="mt-3 text-sm leading-relaxed text-gray-600">{guide.description}</p>
            <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-emerald-700">
              Read guide
              <ExternalLink className="h-4 w-4" />
            </span>
          </a>
        ))}
      </div>
    </SectionCard>
  );
}

function FindingBucket({
  title,
  items,
  emptyText,
  tone,
}: {
  title: string;
  items: FindingEntry[];
  emptyText: string;
  tone: 'critical' | 'recommended' | 'good';
}) {
  const styles = {
    critical: {
      shell: 'border-red-100 bg-red-50/60',
      chip: 'bg-red-100 text-red-700',
      icon: <AlertCircle className="h-4 w-4 text-red-600" />,
    },
    recommended: {
      shell: 'border-blue-100 bg-blue-50/60',
      chip: 'bg-blue-100 text-blue-700',
      icon: <ChevronRight className="h-4 w-4 text-blue-600" />,
    },
    good: {
      shell: 'border-emerald-100 bg-emerald-50/60',
      chip: 'bg-emerald-100 text-emerald-700',
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
    },
  }[tone];

  return (
    <div className={cn('rounded-3xl border p-6', styles.shell)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h4 className="text-sm font-black text-gray-900">{title}</h4>
        <span className={cn('rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-widest', styles.chip)}>{items.length}</span>
      </div>
      <div className="space-y-3">
        {items.length > 0 ? (
          items.slice(0, 6).map((item) => (
            <div key={item.id} className="rounded-2xl bg-white/80 p-3">
              <div className="flex items-start gap-3">
                {styles.icon}
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide', {
                      'bg-red-100 text-red-700': item.priority === 'Critical',
                      'bg-orange-100 text-orange-700': item.priority === 'High',
                      'bg-amber-100 text-amber-800': item.priority === 'Medium',
                      'bg-slate-100 text-slate-600': item.priority === 'Low',
                      'bg-emerald-100 text-emerald-700': item.priority === 'Healthy',
                    })}>{item.priority}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-gray-700">{item.text}</p>
                </div>
              </div>
              <details className="mt-3 rounded-xl border border-gray-100 bg-white/80 p-3">
                <summary className="cursor-pointer text-xs font-semibold text-gray-700">Evidence and recommended action</summary>
                <div className="mt-3 space-y-3 text-xs leading-relaxed text-gray-600">
                  <div><p className="font-bold text-gray-800">Evidence from this scan</p><p className="mt-1">{item.evidence}</p></div>
                  <div><p className="font-bold text-gray-800">Why it matters</p><p className="mt-1">{item.whyItMatters}</p></div>
                  <div><p className="font-bold text-gray-800">{item.priority === 'Healthy' ? 'Keep it in place' : 'Suggested fix'}</p><p className="mt-1">{item.recommendation}</p></div>
                </div>
              </details>
              <GuideLinkRow guides={item.guides} />
            </div>
          ))
        ) : (
          <div className="rounded-2xl bg-white/80 p-4 text-sm text-gray-500">{emptyText}</div>
        )}
      </div>
    </div>
  );
}

function FocusFilter({
  label,
  value,
  active,
  count,
  onClick,
}: {
  label: string;
  value: FindingsFilter;
  active: boolean;
  count: number;
  onClick: (value: FindingsFilter) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onClick(value)}
      className={cn(
        'inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-sm font-bold transition-all',
        active ? 'border-emerald-200 bg-emerald-50 text-emerald-700 shadow-sm' : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300 hover:text-gray-700'
      )}
    >
      <span>{label}</span>
      <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-black', active ? 'bg-white text-emerald-700' : 'bg-gray-100 text-gray-500')}>
        {count}
      </span>
    </button>
  );
}

export default function AuditResults({
  siteData,
  scanId,
  isLoadingEnrichment,
  activeTab,
  setActiveTab,
  deviceTab,
  setDeviceTab,
  socialTab,
  setSocialTab,
  calculateScore,
  calculateMobileScore,
  getScoreColor,
  getScoreLabel,
}: Props) {
  const [findingsFilter, setFindingsFilter] = React.useState<FindingsFilter>('all');
  const [isDownloadingPdf, setIsDownloadingPdf] = React.useState(false);
  const [shareFeedback, setShareFeedback] = React.useState<'summary' | 'share' | 'badge' | 'error' | null>(null);
  const [reportEmail, setReportEmail] = React.useState('');
  const [isSubmittingReportEmail, setIsSubmittingReportEmail] = React.useState(false);
  const [reportEmailFeedback, setReportEmailFeedback] = React.useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);
  const [searchConsoleSnapshot, setSearchConsoleSnapshot] = React.useState<SearchConsoleSnapshot | null>(null);
  const [isLoadingSearchConsole, setIsLoadingSearchConsole] = React.useState(false);
  const [searchConsoleReloadToken, setSearchConsoleReloadToken] = React.useState(0);
  const [cruxSnapshots, setCruxSnapshots] = React.useState<Partial<Record<DeviceTab, CruxSnapshot>>>({});
  const [cruxLoadingByDevice, setCruxLoadingByDevice] = React.useState<Record<DeviceTab, boolean>>({
    desktop: false,
    mobile: false,
  });
  const desktopScore = calculateScore(siteData);
  const mobileScore = calculateMobileScore(siteData);
  const activePageSpeed = deviceTab === 'desktop' ? siteData.pageSpeed.desktop : siteData.pageSpeed.mobile;
  const activePerformanceScore = deviceTab === 'desktop' ? desktopScore : mobileScore;
  const activePageSpeedError = siteData.pageSpeed.errors?.[deviceTab] || null;
  const activeCruxSnapshot = cruxSnapshots[deviceTab] || null;
  const isActiveCruxLoading = cruxLoadingByDevice[deviceTab];
  const isActivePerformanceLoading = isLoadingEnrichment && !activePageSpeed && !activePageSpeedError;
  const friendlyPerformanceError = getFriendlyPerformanceError(activePageSpeedError);
  const showPerformanceErrorBanner = shouldShowPerformanceErrorBanner(activePageSpeedError);
  const seoScore = deriveSeoScore(siteData);
  const technicalScore = deriveTechnicalScore(siteData);
  const socialScore = deriveSocialScore(siteData);
  const priorityActions = buildPriorityActions(siteData, activePageSpeed);
  const quickWins = buildQuickWins(siteData);
  const auditReview = buildAuditReview(siteData, activePageSpeed);
  const outreachProfile = buildOutreachProfile(siteData, activePageSpeed);
  const socialPreview = getSocialPreviewContent(siteData, socialTab);
  const hostnameLabel = getHostnameLabel(siteData.url);
  const brokenLinkSamples = siteData.linkHealth.samples.filter(
    (item) => !(typeof item.status === 'number' && item.status >= 200 && item.status < 400)
  );
  const createFinding = (text: string, index: number, severity: FindingSeverity): FindingEntry => ({
    id: `${severity}-${index}`,
    severity,
    priority: getFindingPriority(text, severity),
    text,
    ...getFindingDetails(text, siteData, activePageSpeed),
    guides: getGuidesForIssue(text),
  });
  const criticalFindings: FindingEntry[] = auditReview.critical.map((text, index) => createFinding(text, index, 'critical'));
  const recommendedFindings: FindingEntry[] = auditReview.recommended.map((text, index) => createFinding(text, index, 'recommended'));
  const goodFindings: FindingEntry[] = auditReview.good.map((text, index) => createFinding(text, index, 'good'));
  const findings: FindingEntry[] = [...criticalFindings, ...recommendedFindings, ...goodFindings];
  const filteredFindings =
    findingsFilter === 'all'
      ? findings
      : findings.filter((item) =>
          findingsFilter === 'issues' ? item.severity !== 'good' : findingsFilter === 'critical' ? item.severity === 'critical' : item.severity === 'good'
        );
  const overviewGuides = getGuidesForTexts([...auditReview.critical, ...auditReview.recommended], 4);
  const performanceGuides = getGuidesForTexts(
    [
      activePerformanceScore < 90 ? 'Performance score is poor.' : null,
      siteData.stats.responseTime > 800 ? 'Server response is slow.' : null,
      siteData.stats.pageSize > 1024 * 1024 ? 'Page is heavy.' : null,
      ...(activePageSpeed?.opportunities.map((item) => `${item.title} ${item.description}`) ?? []),
      ...(activePageSpeed?.diagnostics.map((item) => `${item.title} ${item.description}`) ?? []),
    ],
    3
  );
  const pdfClosingGuide = performanceGuides[0] || overviewGuides[0] || issueGuideLibrary.technicalSeoChecklist;
  const showSearchConsoleInsights = Boolean(searchConsoleSnapshot?.connected);
  const sharedAuditUrl = 'https://www.sitescanpro.org/?utm_source=shared_audit&utm_medium=referral&utm_campaign=audit_share';
  const auditSummary = [
    `SiteScanPro audit for ${hostnameLabel}`,
    `Desktop performance: ${desktopScore}/100`,
    `Mobile performance: ${mobileScore}/100`,
    `SEO: ${seoScore}/100`,
    `Technical: ${technicalScore}/100`,
    `Critical issues: ${auditReview.critical.length}`,
    `Run a free website audit: ${sharedAuditUrl}`,
  ].join('\n');
  const badgeCode = `<a href="https://www.sitescanpro.org/?utm_source=audited_badge&utm_medium=referral&utm_campaign=site_badge" target="_blank" rel="noopener"><img src="https://www.sitescanpro.org/favicon.svg" alt="SiteScanPro" width="24" height="24" style="vertical-align:middle;margin-right:8px">Audited with SiteScanPro</a>`;

  const showShareFeedback = (feedback: 'summary' | 'share' | 'badge' | 'error') => {
    setShareFeedback(feedback);
    window.setTimeout(() => setShareFeedback((current) => (current === feedback ? null : current)), 2400);
  };

  const copyToClipboard = async (value: string) => {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return;
    }

    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    textarea.remove();
    if (!copied) throw new Error('Clipboard copy was not available.');
  };

  const copyAuditSummary = async () => {
    try {
      await copyToClipboard(auditSummary);
      trackProductEvent('audit_summary_copied', { scan_id: scanId, scan_host: hostnameLabel });
      showShareFeedback('summary');
    } catch {
      showShareFeedback('error');
    }
  };

  const shareAudit = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Website audit for ${hostnameLabel}`,
          text: auditSummary.replace(`\nRun a free website audit: ${sharedAuditUrl}`, ''),
          url: sharedAuditUrl,
        });
        trackProductEvent('audit_shared', { scan_id: scanId, scan_host: hostnameLabel, share_method: 'native' });
      } else {
        await copyToClipboard(auditSummary);
        trackProductEvent('audit_shared', { scan_id: scanId, scan_host: hostnameLabel, share_method: 'clipboard' });
      }
      showShareFeedback('share');
    } catch (error: any) {
      if (error?.name !== 'AbortError') showShareFeedback('error');
    }
  };

  const copyAuditBadge = async () => {
    try {
      await copyToClipboard(badgeCode);
      trackProductEvent('audit_badge_copied', { scan_id: scanId, scan_host: hostnameLabel });
      showShareFeedback('badge');
    } catch {
      showShareFeedback('error');
    }
  };

  const submitReportEmailCapture = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalizedEmail = reportEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setReportEmailFeedback({ tone: 'error', message: 'Enter a valid email address first.' });
      return;
    }

    if (isSubmittingReportEmail) return;

    setIsSubmittingReportEmail(true);
    setReportEmailFeedback(null);
    trackProductEvent('report_email_capture_started', {
      scan_id: scanId,
      scan_host: hostnameLabel,
    });

    try {
      const response = await fetch('/api/report-email-capture', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: normalizedEmail,
          url: siteData.url,
          scanId,
          hostname: hostnameLabel,
          desktopScore,
          mobileScore,
          seoScore,
          technicalScore,
          criticalIssues: auditReview.critical.length,
          recommendedIssues: auditReview.recommended.length,
        }),
      });

      const payload = (await response.json().catch(() => null)) as { error?: string; delivery?: 'webhook' | 'disabled' } | null;

      if (!response.ok) {
        throw new Error(payload?.error || 'Request failed');
      }

      trackProductEvent('report_email_capture_succeeded', {
        scan_id: scanId,
        scan_host: hostnameLabel,
        delivery: payload?.delivery || 'unknown',
      });
      setReportEmail('');
      setReportEmailFeedback({
        tone: 'success',
        message:
          payload?.delivery === 'webhook'
            ? 'Done. We will email your report summary and fix-first checklist shortly.'
            : 'Saved. Your request has been captured.',
      });
    } catch (error: any) {
      trackProductEvent('report_email_capture_failed', {
        scan_id: scanId,
        scan_host: hostnameLabel,
        reason: error?.message || 'request_failed',
      });
      setReportEmailFeedback({
        tone: 'error',
        message: 'Could not capture your request right now. Please try again in a moment.',
      });
    } finally {
      setIsSubmittingReportEmail(false);
    }
  };

  React.useEffect(() => {
    const handleSearchConsoleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'search-console-connected') {
        setSearchConsoleReloadToken((current) => current + 1);
      }
    };

    window.addEventListener('message', handleSearchConsoleMessage);
    return () => {
      window.removeEventListener('message', handleSearchConsoleMessage);
    };
  }, []);

  React.useEffect(() => {
    if (activeTab !== 'seo') return;

    const controller = new AbortController();
    let cancelled = false;

    const loadSearchConsoleSnapshot = async () => {
      setIsLoadingSearchConsole(true);

      try {
        const response = await fetch(`/api/search-console-snapshot?url=${encodeURIComponent(siteData.url)}`, {
          signal: controller.signal,
        });
        const data = (await response.json()) as SearchConsoleSnapshot | { error?: string };

        if (cancelled) return;

        if (!response.ok) {
          setSearchConsoleSnapshot({
            configured: true,
            connected: false,
            matched: false,
            property: null,
            propertyType: null,
            dateRange: null,
            summary: null,
            topQueries: [],
            pageQueries: [],
            inspection: null,
            error: (data as { error?: string }).error || 'Traffic insights could not be loaded right now.',
          });
          return;
        }

        setSearchConsoleSnapshot(data as SearchConsoleSnapshot);
      } catch (error: any) {
        if (controller.signal.aborted || cancelled) return;
        setSearchConsoleSnapshot({
          configured: true,
          connected: false,
          matched: false,
          property: null,
          propertyType: null,
          dateRange: null,
          summary: null,
          topQueries: [],
          pageQueries: [],
          inspection: null,
          error: error?.message || 'Traffic insights could not be loaded right now.',
        });
      } finally {
        if (!cancelled) {
          setIsLoadingSearchConsole(false);
        }
      }
    };

    void loadSearchConsoleSnapshot();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [activeTab, siteData.url, searchConsoleReloadToken]);

  React.useEffect(() => {
    setCruxSnapshots({});
    setCruxLoadingByDevice({
      desktop: false,
      mobile: false,
    });
  }, [siteData.url]);

  React.useEffect(() => {
    if (activeTab !== 'performance') return;
    if (cruxSnapshots[deviceTab]) return;

    const controller = new AbortController();
    let cancelled = false;

    const loadCruxSnapshot = async () => {
      setCruxLoadingByDevice((current) => ({
        ...current,
        [deviceTab]: true,
      }));

      try {
        const response = await fetch(`/api/crux-insights?url=${encodeURIComponent(siteData.url)}&device=${deviceTab}`, {
          signal: controller.signal,
        });
        const payload = (await response.json()) as CruxSnapshot | { error?: string };

        if (cancelled) return;

        if (!response.ok) {
          setCruxSnapshots((current) => ({
            ...current,
            [deviceTab]: {
              configured: true,
              found: false,
              device: deviceTab,
              scope: null,
              scopeLabel: null,
              periodLabel: null,
              metrics: {
                lcp: null,
                inp: null,
                cls: null,
                ttfb: null,
              },
              error: (payload as { error?: string }).error || 'Chrome visitor data could not be loaded right now.',
            },
          }));
          return;
        }

        setCruxSnapshots((current) => ({
          ...current,
          [deviceTab]: payload as CruxSnapshot,
        }));
      } catch (error: any) {
        if (controller.signal.aborted || cancelled) return;

        setCruxSnapshots((current) => ({
          ...current,
          [deviceTab]: {
            configured: true,
            found: false,
            device: deviceTab,
            scope: null,
            scopeLabel: null,
            periodLabel: null,
            metrics: {
              lcp: null,
              inp: null,
              cls: null,
              ttfb: null,
            },
            error: error?.message || 'Chrome visitor data could not be loaded right now.',
          },
        }));
      } finally {
        if (!cancelled) {
          setCruxLoadingByDevice((current) => ({
            ...current,
            [deviceTab]: false,
          }));
        }
      }
    };

    void loadCruxSnapshot();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [activeTab, siteData.url, deviceTab, cruxSnapshots]);

  const openSearchConsoleConnect = () => {
    const popup = window.open('/api/search-console-connect', 'search-console-connect', 'width=560,height=760');
    if (!popup) {
      window.location.href = '/api/search-console-connect';
    }
  };

  const disconnectSearchConsole = async () => {
    try {
      await fetch('/api/search-console-disconnect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
    } finally {
      setSearchConsoleReloadToken((current) => current + 1);
    }
  };

  const renderSearchConsoleInsights = () => {
    const snapshot = searchConsoleSnapshot;

    return (
      <SectionCard
        title="Traffic Insights"
        icon={BarChart3}
        aside={
          snapshot?.matched && snapshot.propertyType ? (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
              {snapshot.propertyType === 'domain' ? 'Domain Property' : 'URL Prefix'}
            </span>
          ) : null
        }
      >
        {isLoadingSearchConsole && !snapshot ? (
          <div className="flex items-center gap-3 rounded-2xl bg-gray-50 p-4">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
            <p className="text-sm text-gray-600">Loading traffic insights for this site...</p>
          </div>
        ) : !snapshot?.configured ? (
          <div className="rounded-2xl border border-gray-100 bg-gray-50 p-5">
            <p className="text-sm font-semibold text-gray-800">Traffic insights can appear here once Search Console connection is enabled for this app.</p>
            <p className="mt-2 text-sm leading-7 text-gray-500">
              After that, users can connect their verified property and see clicks, impressions, average position, and top queries inside the SEO tab.
            </p>
          </div>
        ) : !snapshot.connected ? (
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5">
            <p className="text-sm font-semibold text-gray-900">Connect Search Console to show real traffic and keyword data for this site.</p>
            <p className="mt-2 text-sm leading-7 text-gray-600">
              This adds clicks, impressions, average ranking position, and the top search queries that already bring visitors in.
            </p>
            <button
              type="button"
              onClick={openSearchConsoleConnect}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-700"
            >
              Connect Search Console
              <ExternalLink className="h-4 w-4" />
            </button>
          </div>
        ) : !snapshot.matched ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-100 bg-amber-50 p-5">
              <p className="text-sm font-semibold text-gray-900">Search Console is connected, but no verified property matched this scanned URL yet.</p>
              <p className="mt-2 text-sm leading-7 text-gray-600">
                Make sure the connected Google account has access to this exact site or its domain property, then refresh the report.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setSearchConsoleReloadToken((current) => current + 1)}
                className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-2 text-sm font-bold text-emerald-700 transition hover:bg-emerald-50"
              >
                Refresh insights
              </button>
              <button
                type="button"
                onClick={disconnectSearchConsole}
                className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-600 transition hover:bg-gray-50"
              >
                Disconnect
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-gray-50 p-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Matched property</p>
                <p className="mt-2 break-all text-sm font-semibold text-gray-800">{snapshot.property}</p>
                {snapshot.dateRange && (
                  <p className="mt-2 text-xs text-gray-500">
                    Last 28 days: {snapshot.dateRange.startDate} to {snapshot.dateRange.endDate}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setSearchConsoleReloadToken((current) => current + 1)}
                  className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-2 text-sm font-bold text-emerald-700 transition hover:bg-emerald-50"
                >
                  Refresh insights
                </button>
                <button
                  type="button"
                  onClick={disconnectSearchConsole}
                  className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-600 transition hover:bg-gray-50"
                >
                  Disconnect
                </button>
              </div>
            </div>

            {snapshot.error && (
              <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800">{snapshot.error}</div>
            )}

            {snapshot.inspection && (
              <div className="rounded-2xl bg-gray-50 p-4">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Index Status</p>
                    <p className="mt-2 text-sm text-gray-500">This reflects the current Search Console inspection result for the scanned page.</p>
                  </div>
                  <span
                    className={cn(
                      'rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide',
                      getInspectionVerdictMeta(snapshot.inspection.verdict).tone
                    )}
                  >
                    {getInspectionVerdictMeta(snapshot.inspection.verdict).label}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <div className="rounded-2xl border border-gray-100 bg-white p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Coverage</p>
                    <p className="mt-3 text-sm font-semibold text-gray-900">{humanizeInspectionValue(snapshot.inspection.coverageState)}</p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 bg-white p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Indexing State</p>
                    <p className="mt-3 text-sm font-semibold text-gray-900">{humanizeInspectionValue(snapshot.inspection.indexingState)}</p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 bg-white p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Last Crawl</p>
                    <p className="mt-3 text-sm font-semibold text-gray-900">{formatInspectionDate(snapshot.inspection.lastCrawlTime)}</p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 bg-white p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Robots Status</p>
                    <p className="mt-3 text-sm font-semibold text-gray-900">{humanizeInspectionValue(snapshot.inspection.robotsTxtState)}</p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 bg-white p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Fetch Status</p>
                    <p className="mt-3 text-sm font-semibold text-gray-900">{humanizeInspectionValue(snapshot.inspection.pageFetchState)}</p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 bg-white p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Crawled As</p>
                    <p className="mt-3 text-sm font-semibold text-gray-900">{humanizeInspectionValue(snapshot.inspection.crawledAs)}</p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
                  <div className="rounded-2xl border border-gray-100 bg-white p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Google Canonical</p>
                    <p className="mt-3 break-all text-sm text-gray-700">{snapshot.inspection.googleCanonical || 'Unavailable'}</p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 bg-white p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">User Canonical</p>
                    <p className="mt-3 break-all text-sm text-gray-700">{snapshot.inspection.userCanonical || 'Unavailable'}</p>
                  </div>
                </div>

                {snapshot.inspection.inspectionResultLink && (
                  <a
                    href={snapshot.inspection.inspectionResultLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-2 text-sm font-bold text-emerald-700 transition hover:bg-emerald-50"
                  >
                    Open in Search Console
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: 'Clicks', value: formatTrafficCount(snapshot.summary?.clicks || 0) },
                { label: 'Impressions', value: formatTrafficCount(snapshot.summary?.impressions || 0) },
                { label: 'CTR', value: formatTrafficPercent(snapshot.summary?.ctr || 0) },
                { label: 'Avg Position', value: formatAveragePosition(snapshot.summary?.position || 0) },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl bg-gray-50 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{item.label}</p>
                  <p className="mt-3 text-2xl font-black text-gray-900">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="rounded-2xl bg-gray-50 p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Top Queries</p>
                  <span className="text-[10px] font-semibold text-gray-400">{snapshot.topQueries.length} shown</span>
                </div>
                <div className="space-y-2">
                  {snapshot.topQueries.length > 0 ? (
                    snapshot.topQueries.map((row) => (
                      <div key={`top-query-${row.query}`} className="rounded-xl border border-gray-100 bg-white p-3">
                        <div className="flex items-start justify-between gap-3">
                          <p className="min-w-0 flex-1 text-sm font-bold text-gray-800">{row.query}</p>
                          <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
                            Pos {formatAveragePosition(row.position)}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-gray-500">
                          {formatTrafficCount(row.clicks)} clicks | {formatTrafficCount(row.impressions)} impressions | {formatTrafficPercent(row.ctr)} CTR
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500">No query data was returned for this time range.</p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-gray-50 p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Queries For This Page</p>
                  <span className="text-[10px] font-semibold text-gray-400">{snapshot.pageQueries.length} shown</span>
                </div>
                <div className="space-y-2">
                  {snapshot.pageQueries.length > 0 ? (
                    snapshot.pageQueries.map((row) => (
                      <div key={`page-query-${row.query}`} className="rounded-xl border border-gray-100 bg-white p-3">
                        <div className="flex items-start justify-between gap-3">
                          <p className="min-w-0 flex-1 text-sm font-bold text-gray-800">{row.query}</p>
                          <span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700">
                            Pos {formatAveragePosition(row.position)}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-gray-500">
                          {formatTrafficCount(row.clicks)} clicks | {formatTrafficCount(row.impressions)} impressions | {formatTrafficPercent(row.ctr)} CTR
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500">
                      No page-specific query rows were returned for this exact URL yet. Property-level top queries are still shown on the left.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </SectionCard>
    );
  };

  const renderCruxInsights = () => {
    const snapshot = activeCruxSnapshot;
    const metrics = snapshot
      ? [snapshot.metrics.lcp, snapshot.metrics.inp, snapshot.metrics.cls, snapshot.metrics.ttfb].filter((item): item is CruxMetricSnapshot => Boolean(item))
      : [];

    return (
      <SectionCard
        title="Chrome Visitor Data"
        icon={Cpu}
        aside={
          snapshot?.found && snapshot.scope ? (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
              {snapshot.scope === 'url' ? 'URL-level data' : 'Site-wide data'}
            </span>
          ) : null
        }
      >
        {isActiveCruxLoading && !snapshot ? (
          <div className="flex items-center gap-3 rounded-2xl bg-gray-50 p-4">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
            <p className="text-sm text-gray-600">Loading real Chrome visitor data for this device...</p>
          </div>
        ) : !snapshot?.configured ? (
          <div className="rounded-2xl border border-gray-100 bg-gray-50 p-5">
            <p className="text-sm font-semibold text-gray-900">Real Chrome visitor data is not enabled in this app yet.</p>
            <p className="mt-2 text-sm leading-7 text-gray-600">
              Once the app key is connected, this section can show real-user speed signals like LCP, INP, CLS, and recent history without asking users to log in.
            </p>
          </div>
        ) : !snapshot.found ? (
          <div className="rounded-2xl border border-amber-100 bg-amber-50 p-5">
            <p className="text-sm font-semibold text-gray-900">{snapshot.error || 'No real Chrome visitor data is available for this page yet.'}</p>
            <p className="mt-2 text-sm leading-7 text-gray-600">
              This usually means there are not enough public Chrome samples for this page or site yet. The rest of the audit still uses the live crawl data above.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-gray-50 p-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Data source</p>
                <p className="mt-2 break-all text-sm font-semibold text-gray-800">{snapshot.scopeLabel}</p>
                <p className="mt-2 text-xs text-gray-500">
                  {snapshot.scope === 'url'
                    ? 'This page has enough real Chrome traffic to show page-level field data.'
                    : 'This page is using site-wide field data because page-level samples were not available.'}
                </p>
              </div>
              <div className="rounded-2xl border border-white bg-white px-4 py-3 text-right shadow-sm">
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Latest data window</p>
                <p className="mt-2 text-sm font-semibold text-gray-800">{snapshot.periodLabel || 'Recent 28-day data'}</p>
              </div>
            </div>

            {snapshot.error && <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800">{snapshot.error}</div>}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {metrics.map((metric) => {
                const statusMeta = getCruxStatusMeta(metric.status);

                return (
                  <div key={metric.id} className="rounded-2xl bg-gray-50 p-4">
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{metric.label}</p>
                        <span className={cn('mt-2 inline-flex rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide', statusMeta.tone)}>
                          {statusMeta.label}
                        </span>
                      </div>
                      <span className={cn('text-3xl font-black', statusMeta.valueTone)}>{formatCruxMetricValue(metric)}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-white px-2 py-2">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400">Good</p>
                        <p className="mt-1 text-sm font-bold text-emerald-700">{formatCruxShare(metric.goodShare)}</p>
                      </div>
                      <div className="rounded-xl bg-white px-2 py-2">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400">Needs</p>
                        <p className="mt-1 text-sm font-bold text-amber-700">{formatCruxShare(metric.needsShare)}</p>
                      </div>
                      <div className="rounded-xl bg-white px-2 py-2">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400">Poor</p>
                        <p className="mt-1 text-sm font-bold text-red-700">{formatCruxShare(metric.poorShare)}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {metrics.map((metric) => (
                <div key={`history-${metric.id}`} className="rounded-2xl bg-gray-50 p-4">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{metric.label} Trend</p>
                      <p className="mt-2 text-sm font-semibold text-gray-900">Recent Chrome visitor history for this device.</p>
                    </div>
                    <span className={cn('text-xs font-bold uppercase tracking-wide', getCruxTrendMeta(metric.trend).tone)}>
                      {getCruxTrendMeta(metric.trend).label}
                    </span>
                  </div>
                  <CruxHistoryBars metric={metric} />
                </div>
              ))}
            </div>
          </div>
        )}
      </SectionCard>
    );
  };

  const buildStyledPdfReport = async () => {
    if (isDownloadingPdf) return;

    setIsDownloadingPdf(true);
    const downloadStartedAt = performance.now();
    const scanHostname = getAnalyticsHostname(siteData.url);
    trackProductEvent('pdf_download_started', {
      scan_id: scanId,
      scan_host: scanHostname,
    });

    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({
        unit: 'pt',
        format: 'a4',
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const marginX = 38;
      const contentWidth = pageWidth - marginX * 2;
      const pageBottom = pageHeight - 48;
      const palette = {
        ink: [15, 23, 42] as const,
        text: [30, 41, 59] as const,
        muted: [100, 116, 139] as const,
        border: [226, 232, 240] as const,
        emerald: [16, 185, 129] as const,
        emeraldSoft: [236, 253, 245] as const,
        blue: [37, 99, 235] as const,
        amber: [217, 119, 6] as const,
        amberSoft: [255, 247, 237] as const,
        rose: [225, 29, 72] as const,
        roseSoft: [255, 241, 242] as const,
        slateSoft: [248, 250, 252] as const,
      };
      let cursorY = 176;

      const safeText = (value: string | number | boolean | null | undefined, fallback = 'Unavailable') => {
        const normalized = normalizePdfText(value ?? '');
        return normalized || fallback;
      };

      const truncateMiddle = (value: string | number | boolean | null | undefined, maxLength = 110, fallback = 'Unavailable') => {
        const normalized = safeText(value, fallback);
        if (normalized.length <= maxLength) return normalized;
        const visible = Math.max(16, maxLength - 3);
        const leading = Math.ceil(visible / 2);
        const trailing = Math.floor(visible / 2);
        return `${normalized.slice(0, leading)}...${normalized.slice(-trailing)}`;
      };

      const clampPdfLines = (lines: string[], maxLines: number) => {
        if (lines.length <= maxLines) return lines;
        const trimmed = lines.slice(0, maxLines);
        const lastLine = trimmed[maxLines - 1] || '';
        const shortened = lastLine.length > 3 ? lastLine.slice(0, Math.max(0, lastLine.length - 3)).trimEnd() : lastLine.trimEnd();
        trimmed[maxLines - 1] = `${shortened}...`;
        return trimmed;
      };

      const wrapPdfLines = (
        value: string | number | boolean | null | undefined,
        maxWidth: number,
        options?: { fallback?: string; maxLines?: number }
      ) => {
        const lines = doc.splitTextToSize(safeText(value, options?.fallback), maxWidth).map((line) => String(line));
        return typeof options?.maxLines === 'number' ? clampPdfLines(lines, options.maxLines) : lines;
      };

      const drawContainedImage = (dataUrl: string, format: 'JPEG' | 'WEBP' | 'PNG', x: number, y: number, width: number, height: number) => {
        try {
          const properties = doc.getImageProperties(dataUrl);
          const scale = Math.min(width / properties.width, height / properties.height);
          const drawWidth = properties.width * scale;
          const drawHeight = properties.height * scale;
          const offsetX = x + (width - drawWidth) / 2;
          const offsetY = y + (height - drawHeight) / 2;
          doc.addImage(dataUrl, format, offsetX, offsetY, drawWidth, drawHeight);
        } catch {
          doc.addImage(dataUrl, format, x, y, width, height);
        }
      };

      const loadImageAsDataUrl = async (imageUrl?: string) => {
        if (!imageUrl) return null;

        try {
          const response = await fetch(imageUrl);
          if (!response.ok) return null;
          const blob = await response.blob();

          return await new Promise<string | null>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
          });
        } catch {
          return null;
        }
      };

      const drawLogoMark = (x: number, y: number, size: number) => {
        doc.setFillColor(4, 120, 87);
        doc.roundedRect(x, y, size, size, 14, 14, 'F');
        doc.setDrawColor(255, 255, 255);
        doc.setLineWidth(3);
        doc.line(x + size * 0.28, y + size * 0.54, x + size * 0.44, y + size * 0.7);
        doc.line(x + size * 0.44, y + size * 0.7, x + size * 0.72, y + size * 0.34);
      };

      const getToneFill = (tone: 'critical' | 'recommended' | 'good' | 'neutral') => {
        switch (tone) {
          case 'critical':
            return palette.roseSoft;
          case 'recommended':
            return palette.amberSoft;
          case 'good':
            return palette.emeraldSoft;
          default:
            return palette.slateSoft;
        }
      };

      const getToneStroke = (tone: 'critical' | 'recommended' | 'good' | 'neutral') => {
        switch (tone) {
          case 'critical':
            return palette.rose;
          case 'recommended':
            return palette.amber;
          case 'good':
            return palette.emerald;
          default:
            return palette.border;
        }
      };

      const getToneText = (tone: 'critical' | 'recommended' | 'good' | 'neutral') => {
        switch (tone) {
          case 'critical':
            return palette.rose;
          case 'recommended':
            return palette.amber;
          case 'good':
            return palette.emerald;
          default:
            return palette.text;
        }
      };

      const drawContentHeader = () => {
        doc.setDrawColor(...palette.border);
        doc.line(marginX, 58, pageWidth - marginX, 58);
        drawLogoMark(marginX, 18, 24);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(...palette.ink);
        doc.text('SiteScan Pro', marginX + 36, 34);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(...palette.muted);
        doc.text('Website audit report', marginX + 36, 50);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(...palette.text);
        doc.text(truncateMiddle(hostnameLabel, 40, hostnameLabel), pageWidth - marginX, 34, { align: 'right' });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(...palette.muted);
        doc.text(truncateMiddle(getReadableUrl(siteData.url), 52), pageWidth - marginX, 50, { align: 'right' });
        cursorY = 82;
      };

      const addContentPage = () => {
        doc.addPage();
        drawContentHeader();
      };

      const ensureSpace = (needed = 20) => {
        if (cursorY + needed <= pageBottom) return;
        addContentPage();
      };

      const addSectionTitle = (title: string, subtitle?: string) => {
        ensureSpace(subtitle ? 56 : 40);
        doc.setFillColor(...palette.emeraldSoft);
        doc.roundedRect(marginX, cursorY, 108, 24, 12, 12, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...palette.emerald);
        doc.text('REPORT SECTION', marginX + 12, cursorY + 15);
        cursorY += 40;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(18);
        doc.setTextColor(...palette.ink);
        doc.text(safeText(title), marginX, cursorY);
        cursorY += 16;
        if (subtitle) {
          const lines = doc.splitTextToSize(safeText(subtitle), contentWidth);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(10.5);
          doc.setTextColor(...palette.muted);
          doc.text(lines, marginX, cursorY + 6);
          cursorY += lines.length * 13 + 10;
        } else {
          cursorY += 8;
        }
      };

      const addEmptyState = (text: string) => {
        ensureSpace(74);
        doc.setFillColor(...palette.slateSoft);
        doc.setDrawColor(...palette.border);
        doc.roundedRect(marginX, cursorY, contentWidth, 60, 18, 18, 'FD');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10.5);
        doc.setTextColor(...palette.muted);
        const lines = wrapPdfLines(text, contentWidth - 28, { maxLines: 3 });
        doc.text(lines, marginX + 14, cursorY + 24);
        cursorY += 74;
      };

      const addIssueCards = (items: string[], tone: 'critical' | 'recommended' | 'good' | 'neutral', emptyText: string) => {
        if (items.length === 0) {
          addEmptyState(emptyText);
          return;
        }

        items.forEach((item, index) => {
          const lines = wrapPdfLines(item, contentWidth - 68, { maxLines: 8 });
          const height = Math.max(64, 28 + lines.length * 12);
          ensureSpace(height + 10);
          const toneFill = getToneFill(tone);
          const toneStroke = getToneStroke(tone);
          const toneText = getToneText(tone);
          doc.setFillColor(toneFill[0], toneFill[1], toneFill[2]);
          doc.setDrawColor(toneStroke[0], toneStroke[1], toneStroke[2]);
          doc.roundedRect(marginX, cursorY, contentWidth, height, 18, 18, 'FD');
          doc.setFillColor(toneStroke[0], toneStroke[1], toneStroke[2]);
          doc.circle(marginX + 20, cursorY + 22, 8, 'F');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          doc.setTextColor(255, 255, 255);
          doc.text(String(index + 1), marginX + 20, cursorY + 25, { align: 'center' });
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(10);
          doc.setTextColor(toneText[0], toneText[1], toneText[2]);
          doc.text(
            tone === 'critical' ? 'Needs urgent attention' : tone === 'recommended' ? 'Recommended next step' : tone === 'good' ? 'Healthy signal' : 'Report note',
            marginX + 36,
            cursorY + 18
          );
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(11);
          doc.setTextColor(...palette.text);
          doc.text(lines, marginX + 36, cursorY + 38);
          cursorY += height + 10;
        });
      };

      const addMetricGrid = (
        items: Array<{ label: string; value: string; note?: string; accent?: readonly [number, number, number] }>,
        columns: 2 | 3 | 4 = 2
      ) => {
        if (items.length === 0) return;

        const gap = 12;
        const cardWidth = (contentWidth - gap * (columns - 1)) / columns;
        const labelMaxLines = columns === 4 ? 2 : 3;
        const valueMaxLines = columns === 4 ? 2 : 4;
        const noteMaxLines = columns === 4 ? 3 : 4;

        for (let index = 0; index < items.length; index += columns) {
          const row = items.slice(index, index + columns);
          const measurements = row.map((item) => {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9);
            const labelLines = wrapPdfLines(item.label, cardWidth - 24, { maxLines: labelMaxLines });
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(18);
            const valueLines = wrapPdfLines(item.value, cardWidth - 24, { maxLines: valueMaxLines });
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9.5);
            const noteLines = item.note ? wrapPdfLines(item.note, cardWidth - 24, { maxLines: noteMaxLines }) : [];
            return Math.max(78, 20 + labelLines.length * 10 + 10 + valueLines.length * 18 + (noteLines.length ? 10 + noteLines.length * 11 : 0) + 16);
          });

          const rowHeight = Math.max(...measurements);
          ensureSpace(rowHeight + gap);

          row.forEach((item, offset) => {
            const x = marginX + offset * (cardWidth + gap);
            const accent = item.accent || palette.emerald;
            doc.setFillColor(255, 255, 255);
            doc.setDrawColor(...palette.border);
            doc.roundedRect(x, cursorY, cardWidth, rowHeight, 18, 18, 'FD');
            doc.setFillColor(...accent);
            doc.roundedRect(x + 14, cursorY + 14, 34, 4, 2, 2, 'F');

            let innerY = cursorY + 34;
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9);
            doc.setTextColor(...palette.muted);
            const labelLines = wrapPdfLines(item.label, cardWidth - 24, { maxLines: labelMaxLines });
            doc.text(labelLines, x + 14, innerY);
            innerY += labelLines.length * 10 + 10;

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(18);
            doc.setTextColor(...palette.ink);
            const valueLines = wrapPdfLines(item.value, cardWidth - 24, { maxLines: valueMaxLines });
            doc.text(valueLines, x + 14, innerY);
            innerY += valueLines.length * 18;

            if (item.note) {
              innerY += 10;
              doc.setFont('helvetica', 'normal');
              doc.setFontSize(9.5);
              doc.setTextColor(...palette.muted);
              const noteLines = wrapPdfLines(item.note, cardWidth - 24, { maxLines: noteMaxLines });
              doc.text(noteLines, x + 14, innerY);
            }
          });

          cursorY += rowHeight + gap;
        }
      };

      const addClosingBanner = () => {
        const bannerHeight = 144;
        ensureSpace(bannerHeight + 12);

        doc.setFillColor(...palette.ink);
        doc.roundedRect(marginX, cursorY, contentWidth, bannerHeight, 24, 24, 'F');

        doc.setFillColor(...palette.emeraldSoft);
        doc.roundedRect(marginX + 18, cursorY + 18, 108, 22, 11, 11, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...palette.emerald);
        doc.text('NEXT STEP', marginX + 72, cursorY + 33, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(18);
        doc.setTextColor(255, 255, 255);
        const bannerTitleLines = wrapPdfLines(`Recommended read: ${pdfClosingGuide.title}`, contentWidth - 210, { maxLines: 2 });
        doc.text(bannerTitleLines, marginX + 18, cursorY + 60);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10.5);
        doc.setTextColor(226, 232, 240);
        const bannerLines = wrapPdfLines(
          `Based on this scan, this is the most relevant guide to help explain the issue and the next fixes. ${pdfClosingGuide.description}`,
          contentWidth - 210,
          { maxLines: 3 }
        );
        doc.text(bannerLines, marginX + 18, cursorY + 68 + bannerTitleLines.length * 16);

        const buttonX = pageWidth - marginX - 152;
        const buttonY = cursorY + 48;
        doc.setFillColor(...palette.emerald);
        doc.roundedRect(buttonX, buttonY, 130, 34, 17, 17, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(255, 255, 255);
        doc.text(getGuideButtonLabel(pdfClosingGuide), buttonX + 65, buttonY + 22, { align: 'center' });
        doc.link(buttonX, buttonY, 130, 34, { url: `${window.location.origin}${pdfClosingGuide.href}` });

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(255, 255, 255);
        doc.textWithLink('Free audit', marginX + 18, cursorY + 124, { url: followUpUrl });
        doc.text('|', marginX + 72, cursorY + 124);
        doc.textWithLink('Resources', marginX + 82, cursorY + 124, { url: resourcesUrl });
        doc.text('|', marginX + 146, cursorY + 124);
        doc.textWithLink(officialEmail, marginX + 156, cursorY + 124, { url: `mailto:${officialEmail}` });

        cursorY += bannerHeight + 12;
      };

      const brokenLinkLines = brokenLinkSamples.map((item) => {
        const status = typeof item.status === 'number' ? String(item.status) : item.status;
        return `${item.type.toUpperCase()} ${status} - ${truncateMiddle(item.url, 105, item.url)}`;
      });

      const securityHeaders = [
        ['HSTS', siteData.checks.securityHeaders.hsts ? 'Present' : 'Missing'],
        ['CSP', siteData.checks.securityHeaders.csp ? 'Present' : 'Missing'],
        ['X-Frame-Options', siteData.checks.securityHeaders.xFrameOptions ? 'Present' : 'Missing'],
        ['X-Content-Type-Options', siteData.checks.securityHeaders.xContentTypeOptions ? 'Present' : 'Missing'],
      ] as Array<[string, string]>;

      const websiteUrl = window.location.origin;
      const officialEmail = 'get@sitescanpro.org';
      const followUpUrl = `${window.location.origin}/free-audit/`;
      const resourcesUrl = `${window.location.origin}/resources/`;
      const previewImageData = await loadImageAsDataUrl(siteData.preview.screenshotUrl || siteData.social.ogImage || '');
      const previewFormat = previewImageData?.startsWith('data:image/jpeg')
        ? 'JPEG'
        : previewImageData?.startsWith('data:image/webp')
          ? 'WEBP'
          : 'PNG';

      const coverPanelX = marginX + 16;
      const coverPanelY = 42;
      const coverPanelWidth = contentWidth - 32;
      const coverPadding = 28;
      const previewWidth = 210;
      const previewHeight = 188;
      const previewX = pageWidth - marginX - coverPadding - previewWidth;
      const previewY = 126;
      const leftColumnX = marginX + coverPadding;
      const leftColumnWidth = previewX - leftColumnX - 24;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(26);
      const coverTitleLines = wrapPdfLines('Website Audit Report', leftColumnWidth, { maxLines: 2 });
      const coverTitleHeight = coverTitleLines.length * 28;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      const coverIntro = wrapPdfLines(
        'A cleaner executive summary of the most important technical, SEO, performance, and trust signals from the current scan.',
        leftColumnWidth,
        { maxLines: 4 }
      );
      const coverIntroHeight = coverIntro.length * 14;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      const preparedHostLines = wrapPdfLines(hostnameLabel, leftColumnWidth, { maxLines: 2 });
      const preparedHostHeight = preparedHostLines.length * 22;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      const scannedUrlLines = wrapPdfLines(`Scanned URL: ${safeText(getReadableUrl(siteData.url))}`, leftColumnWidth, { maxLines: 2 });
      const scannedUrlHeight = scannedUrlLines.length * 13;

      const preparedBlockY = 154 + coverTitleHeight + 8 + coverIntroHeight + 30;
      const detailsCardY = preparedBlockY + 70 + preparedHostHeight + scannedUrlHeight;
      const detailsCardHeight = 92;
      const detailsCardWidth = leftColumnWidth;

      const linkCardY = Math.max(detailsCardY + detailsCardHeight, previewY + previewHeight) + 24;
      const linkCardWidth = 262;
      const noteCardWidth = contentWidth - coverPadding * 2 - linkCardWidth - 18;
      const noteCardX = leftColumnX + linkCardWidth + 18;
      const linkCardX = leftColumnX;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      const linkLineSets = [
        wrapPdfLines(`Website: ${truncateMiddle(websiteUrl, 54, websiteUrl)}`, linkCardWidth - 32, { maxLines: 2 }),
        wrapPdfLines(`Email: ${officialEmail}`, linkCardWidth - 32, { maxLines: 2 }),
        wrapPdfLines(`Free audit: ${truncateMiddle(followUpUrl, 54, followUpUrl)}`, linkCardWidth - 32, { maxLines: 2 }),
        wrapPdfLines(`Resources: ${truncateMiddle(resourcesUrl, 54, resourcesUrl)}`, linkCardWidth - 32, { maxLines: 2 }),
      ];
      const linkCardHeight = Math.max(
        122,
        34 +
          linkLineSets.reduce((sum, lines, index) => {
            const blockHeight = lines.length * 13;
            return sum + blockHeight + (index === linkLineSets.length - 1 ? 0 : 8);
          }, 0) +
          16
      );

      const sharingNoteLines = wrapPdfLines(
        'This report is safe to share with clients or prospects. Readers can use the website, the free audit link, or email get@sitescanpro.org for follow-up.',
        noteCardWidth - 32,
        { maxLines: 6 }
      );
      const noteCardHeight = Math.max(122, 34 + sharingNoteLines.length * 13 + 18);
      const coverPanelHeight = linkCardY + Math.max(linkCardHeight, noteCardHeight) - coverPanelY + 18;

      doc.setFillColor(250, 251, 252);
      doc.rect(0, 0, pageWidth, pageHeight, 'F');
      doc.setDrawColor(...palette.border);
      doc.roundedRect(marginX, 26, contentWidth, pageHeight - 62, 28, 28, 'S');
      doc.setFillColor(247, 250, 252);
      doc.roundedRect(coverPanelX, coverPanelY, coverPanelWidth, coverPanelHeight, 28, 28, 'F');

      drawLogoMark(leftColumnX, 62, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.setTextColor(...palette.ink);
      doc.text('SiteScan Pro', leftColumnX + 56, 86);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(...palette.muted);
      doc.text('Client-ready website audit report', leftColumnX + 56, 102);

      doc.setFillColor(236, 253, 245);
      doc.roundedRect(pageWidth - marginX - 150, 62, 122, 26, 13, 13, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...palette.emerald);
      doc.text('PREMIUM PDF REPORT', pageWidth - marginX - 89, 78, { align: 'center' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(26);
      doc.setTextColor(...palette.ink);
      doc.text(coverTitleLines, leftColumnX, 154);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(...palette.muted);
      doc.text(coverIntro, leftColumnX, 154 + coverTitleHeight + 8);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...palette.text);
      doc.text('Prepared for', leftColumnX, preparedBlockY);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      doc.setTextColor(...palette.ink);
      doc.text(preparedHostLines, leftColumnX, preparedBlockY + 24);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(...palette.muted);
      doc.text(scannedUrlLines, leftColumnX, preparedBlockY + 24 + preparedHostHeight + 12);

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...palette.border);
      doc.roundedRect(leftColumnX, detailsCardY, detailsCardWidth, detailsCardHeight, 18, 18, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...palette.muted);
      doc.text('REPORT DETAILS', leftColumnX + 16, detailsCardY + 22);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(...palette.text);
      doc.text(`Generated: ${safeText(new Date().toLocaleString())}`, leftColumnX + 16, detailsCardY + 46);
      doc.text(truncateMiddle(`Website: ${websiteUrl}`, 52, `Website: ${websiteUrl}`), leftColumnX + 16, detailsCardY + 64);
      doc.text(`Contact: ${officialEmail}`, leftColumnX + 16, detailsCardY + 82);

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...palette.border);
      doc.roundedRect(previewX, previewY, previewWidth, previewHeight, 22, 22, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...palette.muted);
      doc.text('PAGE PREVIEW', previewX + 18, previewY + 22);
      if (previewImageData) {
        drawContainedImage(previewImageData, previewFormat, previewX + 14, previewY + 34, previewWidth - 28, previewHeight - 50);
      } else {
        doc.setFillColor(...palette.slateSoft);
        doc.roundedRect(previewX + 14, previewY + 34, previewWidth - 28, previewHeight - 50, 16, 16, 'F');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        doc.setTextColor(...palette.muted);
        doc.text('Preview unavailable', previewX + previewWidth / 2, previewY + previewHeight / 2, { align: 'center' });
      }

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...palette.border);
      doc.roundedRect(linkCardX, linkCardY, linkCardWidth, linkCardHeight, 20, 20, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...palette.emerald);
      doc.text('REPORT LINKS', linkCardX + 16, linkCardY + 24);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(...palette.text);
      let linkCursorY = linkCardY + 48;
      linkLineSets.forEach((lines) => {
        doc.text(lines, linkCardX + 16, linkCursorY);
        linkCursorY += lines.length * 13 + 8;
      });

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...palette.border);
      doc.roundedRect(noteCardX, linkCardY, noteCardWidth, noteCardHeight, 20, 20, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...palette.ink);
      doc.text('SHARING NOTE', noteCardX + 16, linkCardY + 24);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(...palette.muted);
      doc.text(sharingNoteLines, noteCardX + 16, linkCardY + 48);

      const summaryNarrative =
        auditReview.critical.length > 0
          ? `This scan found ${auditReview.critical.length} critical issue${auditReview.critical.length === 1 ? '' : 's'} that deserve immediate attention.`
          : auditReview.recommended.length > 0
            ? `No critical blockers stood out, but there are ${auditReview.recommended.length} follow-up item${auditReview.recommended.length === 1 ? '' : 's'} worth improving next.`
            : 'The scan looks healthy overall, with no major issues detected in the current snapshot.';

      cursorY = coverPanelY + coverPanelHeight + 28;

      addMetricGrid(
        [
          { label: 'Desktop Performance', value: `${desktopScore}/100`, note: getScoreLabel(desktopScore), accent: palette.emerald },
          { label: 'Mobile Performance', value: `${mobileScore}/100`, note: getScoreLabel(mobileScore), accent: palette.blue },
          { label: 'SEO Health', value: `${seoScore}/100`, note: getScoreLabel(seoScore), accent: palette.amber },
          { label: 'Technical Health', value: `${technicalScore}/100`, note: getScoreLabel(technicalScore), accent: palette.rose },
        ],
        4
      );

      addSectionTitle('Quick facts', summaryNarrative);
      addMetricGrid(
        [
          { label: 'Response Time', value: `${siteData.stats.responseTime}ms`, note: 'How quickly the page responded during the scan.', accent: palette.emerald },
          { label: 'Page Size', value: formatBytes(siteData.stats.pageSize), note: 'Estimated downloaded page weight.', accent: palette.blue },
          {
            label: 'Broken Links',
            value: String(siteData.linkHealth.internalBroken + siteData.linkHealth.externalBroken),
            note: `${siteData.linkHealth.internalBroken} internal and ${siteData.linkHealth.externalBroken} external links failed checks.`,
            accent: palette.rose,
          },
          { label: 'Primary Language', value: safeText(siteData.social.lang), note: 'Language detected from the page markup.', accent: palette.amber },
          { label: 'Schema Blocks', value: String(siteData.indexing.schemaCount), note: safeText(siteData.indexing.schemaTypes.join(', '), 'No structured data types found.'), accent: palette.emerald },
          { label: 'Hosting Provider', value: safeText(siteData.hosting.org || siteData.checks.server), note: safeText(siteData.hosting.country || siteData.hosting.countryCode, 'Location unavailable'), accent: palette.blue },
        ],
        3
      );

      addSectionTitle('Fix first', 'These are the highest-value improvements to act on before everything else.');
      addIssueCards(priorityActions.slice(0, 3), auditReview.critical.length > 0 ? 'critical' : 'recommended', 'No urgent fix-first items were highlighted in this scan.');

      addContentPage();

      addSectionTitle('Critical issues', 'High-risk findings that can affect visibility, trust, or core site health.');
      addIssueCards(
        criticalFindings.map((item) => `${item.priority}: ${item.text} | Evidence: ${item.evidence} | Why it matters: ${item.whyItMatters} | Suggested fix: ${item.recommendation}`),
        'critical',
        'No critical issues were detected in this scan.'
      );

      addSectionTitle('Recommended next steps', 'Each item includes its measured priority, evidence, and a suggested action.');
      addIssueCards(
        recommendedFindings.map((item) => `${item.priority}: ${item.text} | Evidence: ${item.evidence} | Why it matters: ${item.whyItMatters} | Suggested fix: ${item.recommendation}`),
        'recommended',
        'No recommended follow-up items were detected in this scan.'
      );

      addSectionTitle('Healthy signals', 'What already looks solid and should be protected during future site changes.');
      addIssueCards(
        goodFindings.map((item) => `${item.text} | Evidence: ${item.evidence} | Keep in place: ${item.recommendation}`),
        'good',
        'No healthy signals were highlighted in this scan.'
      );

      if (activePageSpeed) {
        addSectionTitle(`${deviceTab === 'desktop' ? 'Desktop' : 'Mobile'} performance snapshot`, 'The most relevant speed and experience metrics for the currently selected device.');
        addMetricGrid(
          [
            { label: 'Performance Score', value: `${activePageSpeed.performance}/100`, note: getScoreLabel(activePageSpeed.performance), accent: palette.emerald },
            { label: 'Accessibility', value: `${activePageSpeed.accessibility}/100`, note: getScoreLabel(activePageSpeed.accessibility), accent: palette.blue },
            { label: 'Best Practices', value: `${activePageSpeed.bestPractices}/100`, note: getScoreLabel(activePageSpeed.bestPractices), accent: palette.amber },
            { label: 'SEO Score', value: `${activePageSpeed.seo}/100`, note: getScoreLabel(activePageSpeed.seo), accent: palette.rose },
            { label: 'Largest Contentful Paint', value: safeText(activePageSpeed.vitals.lcp), note: 'How fast the main visible content loads.', accent: palette.emerald },
            { label: 'Cumulative Layout Shift', value: safeText(activePageSpeed.vitals.cls), note: 'Measures visual stability while the page loads.', accent: palette.blue },
            { label: 'Total Blocking Time', value: safeText(activePageSpeed.vitals.tbt), note: 'How long the browser was blocked from responding.', accent: palette.amber },
            { label: 'First Contentful Paint', value: safeText(activePageSpeed.vitals.fcp), note: 'The first moment anything visible appeared.', accent: palette.rose },
            { label: 'Speed Index', value: safeText(activePageSpeed.vitals.speedIndex), note: 'How quickly the page visually fills in.', accent: palette.emerald },
            { label: 'Interactive', value: safeText(activePageSpeed.metrics.interactive), note: 'When the page became reliably interactive.', accent: palette.blue },
            { label: 'Total Byte Weight', value: safeText(activePageSpeed.metrics.totalByteWeight), note: 'Combined downloaded resource weight.', accent: palette.amber },
            { label: 'Server Time', value: safeText(activePageSpeed.metrics.serverResponseTime), note: 'Time spent waiting for the page to start responding.', accent: palette.rose },
          ],
          2
        );

        addSectionTitle('Top performance opportunities', 'The biggest speed wins returned for the current device snapshot.');
        addIssueCards(
          activePageSpeed.opportunities.slice(0, 6).map((item) => `${item.title} - ${item.displayValue || item.description}`),
          'recommended',
          'No major performance opportunities were returned for this device.'
        );
      }

      addSectionTitle('SEO and indexing', 'Metadata, crawlability, and structured data signals that affect discoverability.');
      addMetricGrid(
        [
          { label: 'Page Title', value: safeText(siteData.title), note: `${siteData.seoQuality.titleLength} characters`, accent: palette.emerald },
          {
            label: 'Meta Description',
            value: `${siteData.seoQuality.descriptionLength} characters`,
            note: safeText(siteData.metaDescription, 'Missing meta description'),
            accent: palette.blue,
          },
          { label: 'Meta Robots', value: safeText(siteData.indexing.metaRobots, 'Not set'), note: 'Controls how search engines can index or follow the page.', accent: palette.amber },
          { label: 'X-Robots-Tag', value: safeText(siteData.indexing.xRobotsTag, 'Not set'), note: 'Header-level crawl and index signal.', accent: palette.rose },
          { label: 'Indexable', value: siteData.indexing.isIndexable ? 'Yes' : 'No', note: 'Overall indexability result from the current checks.', accent: palette.emerald },
          { label: 'Canonical Status', value: safeText(siteData.indexing.canonicalStatus), note: safeText(siteData.social.canonical || siteData.url), accent: palette.blue },
          { label: 'Sitemap', value: siteData.sitemap.detected ? 'Detected' : 'Missing', note: safeText(siteData.sitemap.url), accent: palette.amber },
          { label: 'Schema Types', value: safeText(siteData.indexing.schemaTypes.join(', '), 'None found'), note: `${siteData.indexing.schemaCount} schema block(s) detected.`, accent: palette.rose },
          { label: 'Primary H1 Count', value: String(siteData.headings.h1s.length), note: safeText(siteData.headings.h1s[0], 'No H1 found'), accent: palette.emerald },
          { label: 'H2 Count', value: String(siteData.headings.h2s.length), note: 'Subheadings help structure content for users and crawlers.', accent: palette.blue },
          { label: 'Open Graph Title', value: siteData.social.ogTitle ? 'Present' : 'Missing', note: safeText(siteData.social.ogTitle), accent: palette.amber },
          { label: 'Twitter Card', value: safeText(siteData.social.twitterCard, 'Missing'), note: safeText(siteData.social.twitterTitle), accent: palette.rose },
        ],
        2
      );

      addSectionTitle('Technical foundations', 'Security, caching, and delivery signals that keep the site stable and trustworthy.');
      addMetricGrid(
        [
          { label: 'HTTPS Enabled', value: siteData.checks.isHttps ? 'Yes' : 'No', note: 'Secure transport is now a baseline expectation.', accent: palette.emerald },
          { label: 'Viewport Tag', value: siteData.checks.hasViewport ? 'Present' : 'Missing', note: 'Critical for mobile-friendly rendering.', accent: palette.blue },
          { label: 'Favicon', value: siteData.checks.hasFavicon ? 'Present' : 'Missing', note: 'Supports browser tabs and search result polish.', accent: palette.amber },
          { label: 'Compression', value: safeText(siteData.checks.compression), note: 'Compressed responses reduce transfer size.', accent: palette.rose },
          { label: 'Server', value: safeText(siteData.checks.server), note: 'Server signature exposed in the response headers.', accent: palette.emerald },
          { label: 'Cache-Control', value: safeText(siteData.checks.cacheControl), note: 'Controls how browsers and CDNs cache resources.', accent: palette.blue },
          { label: 'Expires Header', value: safeText(siteData.checks.expiresHeader), note: 'Older but still useful cache signal.', accent: palette.amber },
          { label: 'ETag', value: safeText(siteData.checks.etag), note: 'Helps browsers validate cached assets.', accent: palette.rose },
          {
            label: 'HTTP to HTTPS Redirect',
            value: siteData.checks.httpToHttpsRedirect === null ? 'Unknown' : siteData.checks.httpToHttpsRedirect ? 'Yes' : 'No',
            note: 'Checks whether the unsecured version redirects to HTTPS.',
            accent: palette.emerald,
          },
          {
            label: 'WWW Alignment',
            value: siteData.checks.hostRedirectAligned === null ? 'Unknown' : siteData.checks.hostRedirectAligned ? 'Aligned' : 'Not aligned',
            note: 'Checks whether www and non-www resolve to the same preferred host.',
            accent: palette.blue,
          },
        ],
        2
      );

      addSectionTitle('Security headers', 'A compact view of the core browser security headers checked during the scan.');
      addMetricGrid(
        securityHeaders.map(([label, value], index) => ({
          label,
          value,
          note:
            index === 0
              ? 'Forces browsers to keep using HTTPS.'
              : index === 1
                ? 'Helps reduce script injection and resource abuse.'
                : index === 2
                  ? 'Protects against clickjacking via framing.'
                  : 'Prevents MIME-type sniffing.',
          accent: index % 2 === 0 ? palette.emerald : palette.blue,
        })),
        2
      );

      addSectionTitle('Links and content', 'Content footprint, image hygiene, and link quality from the current page.');
      addMetricGrid(
        [
          { label: 'Word Count', value: String(siteData.stats.wordCount), note: `${siteData.stats.readingTimeMinutes} minute reading time`, accent: palette.emerald },
          { label: 'Images', value: String(siteData.stats.imageCount), note: `${siteData.stats.imagesWithoutAlt} missing alt text`, accent: palette.blue },
          { label: 'Total Links', value: String(siteData.stats.linkCount), note: `${siteData.stats.internalLinks} internal / ${siteData.stats.externalLinks} external`, accent: palette.amber },
          {
            label: 'Broken Links',
            value: String(siteData.linkHealth.internalBroken + siteData.linkHealth.externalBroken),
            note: `${siteData.linkHealth.internalBroken} internal / ${siteData.linkHealth.externalBroken} external`,
            accent: palette.rose,
          },
        ],
        2
      );

      addSectionTitle('Broken link samples', 'Examples of checked links that did not respond successfully during the scan.');
      addIssueCards(brokenLinkLines.slice(0, 12), 'critical', 'No broken checked links were found in this scan.');

      addSectionTitle('Hosting and delivery', 'Infrastructure details that can help explain location, network ownership, and delivery patterns.');
      addMetricGrid(
        [
          { label: 'IP Address', value: safeText(siteData.hosting.ip), note: 'Resolved host IP from the scan.', accent: palette.emerald },
          { label: 'Country', value: safeText(siteData.hosting.country || siteData.hosting.countryCode), note: 'Detected hosting region.', accent: palette.blue },
          { label: 'Provider', value: safeText(siteData.hosting.org), note: 'Network or hosting provider name.', accent: palette.amber },
          { label: 'ASN', value: safeText(siteData.hosting.asn), note: 'Autonomous system number if available.', accent: palette.rose },
          { label: 'Network Domain', value: safeText(siteData.hosting.asDomain), note: 'Associated network domain or organization.', accent: palette.emerald },
          { label: 'Social Health', value: `${socialScore}/100`, note: getScoreLabel(socialScore), accent: palette.blue },
        ],
        2
      );
      addClosingBanner();

      const totalPages = doc.getNumberOfPages();
      for (let page = 1; page <= totalPages; page += 1) {
        doc.setPage(page);
        doc.setDrawColor(...palette.border);
        doc.line(marginX, pageHeight - 34, pageWidth - marginX, pageHeight - 34);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(...palette.muted);
        doc.text('SiteScan Pro', marginX, pageHeight - 20);
        doc.text(`Page ${page} of ${totalPages}`, pageWidth - marginX, pageHeight - 20, { align: 'right' });
      }

      const filename = `${hostnameLabel.replace(/[^a-z0-9-]+/gi, '-').toLowerCase()}-sitescan-report.pdf`;
      doc.save(filename);
      trackProductEvent('pdf_downloaded', {
        scan_id: scanId,
        scan_host: scanHostname,
        duration_ms: Math.round(performance.now() - downloadStartedAt),
        page_count: totalPages,
      });
    } catch (error) {
      console.error('PDF export failed', error);
      trackProductEvent('pdf_download_failed', {
        scan_id: scanId,
        scan_host: scanHostname,
        duration_ms: Math.round(performance.now() - downloadStartedAt),
      });
      window.alert('The PDF export could not be generated in this browser. Please try again.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const downloadPdfReport = async () => {
    return buildStyledPdfReport();

    if (isDownloadingPdf) return;

    setIsDownloadingPdf(true);

    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({
        unit: 'pt',
        format: 'a4',
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const marginX = 44;
      const topMargin = 50;
      const contentWidth = pageWidth - marginX * 2;
      let cursorY = topMargin;

      const ensureSpace = (needed = 20) => {
        if (cursorY + needed <= pageHeight - 44) return;
        doc.addPage();
        cursorY = topMargin;
      };

      const addTitle = (text: string, size = 16) => {
        ensureSpace(size + 14);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(size);
        doc.setTextColor(17, 24, 39);
        doc.text(normalizePdfText(text), marginX, cursorY);
        cursorY += size + 8;
      };

      const addBody = (text: string, size = 10, color: [number, number, number] = [75, 85, 99]) => {
        const safeText = normalizePdfText(text);
        if (!safeText) return;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(size);
        doc.setTextColor(...color);
        const lines = doc.splitTextToSize(safeText, contentWidth);
        const height = lines.length * (size + 2);
        ensureSpace(height + 4);
        doc.text(lines, marginX, cursorY);
        cursorY += height + 6;
      };

      const addBulletList = (items: string[], emptyText?: string) => {
        if (items.length === 0) {
          if (emptyText) addBody(emptyText);
          return;
        }

        items.forEach((item) => {
          const safeText = normalizePdfText(item);
          if (!safeText) return;
          const bulletIndent = 12;
          const lines = doc.splitTextToSize(`• ${safeText}`, contentWidth - bulletIndent);
          const height = lines.length * 12;
          ensureSpace(height + 4);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(10);
          doc.setTextColor(75, 85, 99);
          doc.text(lines, marginX, cursorY);
          cursorY += height + 4;
        });
      };

      const addKeyValueRows = (rows: Array<[string, string | number | boolean | null | undefined]>) => {
        rows.forEach(([label, value]) => {
          const rowText = `${label}: ${normalizePdfText(value ?? 'Unavailable')}`;
          addBody(rowText);
        });
      };

      const brokenLinkLines = brokenLinkSamples.map((item) => {
        const status = typeof item.status === 'number' ? String(item.status) : item.status;
        return `${item.type.toUpperCase()} ${status} - ${item.url}`;
      });

      const securityHeaders = [
        ['HSTS', siteData.checks.securityHeaders.hsts ? 'Present' : 'Missing'],
        ['CSP', siteData.checks.securityHeaders.csp ? 'Present' : 'Missing'],
        ['X-Frame-Options', siteData.checks.securityHeaders.xFrameOptions ? 'Present' : 'Missing'],
        ['X-Content-Type-Options', siteData.checks.securityHeaders.xContentTypeOptions ? 'Present' : 'Missing'],
      ] as Array<[string, string]>;

      addTitle('SiteScan Pro Report', 20);
      addBody(`Generated ${new Date().toLocaleString()}`);
      addBody(`Scanned URL: ${siteData.url}`);
      addBody(`Report for: ${hostnameLabel}`);
      cursorY += 6;

      addTitle('Executive Summary', 15);
      addKeyValueRows([
        ['Page title', siteData.title || 'Unavailable'],
        ['Desktop performance', `${desktopScore}/100`],
        ['Mobile performance', `${mobileScore}/100`],
        ['SEO score', `${seoScore}/100`],
        ['Technical score', `${technicalScore}/100`],
        ['Social score', `${socialScore}/100`],
        ['Response time', `${siteData.stats.responseTime}ms`],
        ['Page size', formatBytes(siteData.stats.pageSize)],
      ]);

      addTitle('Priority Actions', 15);
      addBulletList(priorityActions, 'No obvious high-priority issues stood out in this scan.');

      addTitle('Critical Issues', 15);
      addBulletList(auditReview.critical, 'No critical issues were detected in this scan.');

      addTitle('Recommended Next', 15);
      addBulletList(auditReview.recommended, 'No recommended follow-up items were detected in this scan.');

      addTitle('Healthy Signals', 15);
      addBulletList(auditReview.good, 'No healthy signals were highlighted in this scan.');

      if (activePageSpeed) {
        addTitle(`${deviceTab === 'desktop' ? 'Desktop' : 'Mobile'} Performance Details`, 15);
        addKeyValueRows([
          ['Performance', `${activePageSpeed.performance}/100`],
          ['Accessibility', `${activePageSpeed.accessibility}/100`],
          ['Best Practices', `${activePageSpeed.bestPractices}/100`],
          ['SEO', `${activePageSpeed.seo}/100`],
          ['LCP', activePageSpeed.vitals.lcp],
          ['CLS', activePageSpeed.vitals.cls],
          ['TBT', activePageSpeed.vitals.tbt],
          ['FCP', activePageSpeed.vitals.fcp],
          ['Speed Index', activePageSpeed.vitals.speedIndex],
          ['Interactive', activePageSpeed.metrics.interactive],
          ['Max Potential FID', activePageSpeed.metrics.maxPotentialFid],
          ['Total Byte Weight', activePageSpeed.metrics.totalByteWeight],
          ['Network Requests', activePageSpeed.metrics.networkRequests],
          ['Server Time', activePageSpeed.metrics.serverResponseTime],
        ]);

        addTitle('Top Performance Opportunities', 15);
        addBulletList(
          activePageSpeed.opportunities.slice(0, 6).map((item) => `${item.title}: ${item.displayValue || item.description}`),
          'No major performance opportunities were returned for this device.'
        );
      }

      addTitle('SEO and Indexing', 15);
      addKeyValueRows([
        ['Meta title length', siteData.seoQuality.titleLength],
        ['Meta description length', siteData.seoQuality.descriptionLength],
        ['Meta robots', siteData.indexing.metaRobots || 'Not set'],
        ['X-Robots-Tag', siteData.indexing.xRobotsTag || 'Not set'],
        ['Indexable', siteData.indexing.isIndexable ? 'Yes' : 'No'],
        ['Canonical', siteData.social.canonical || siteData.url],
        ['Canonical status', siteData.indexing.canonicalStatus],
        ['Sitemap detected', siteData.sitemap.detected ? 'Yes' : 'No'],
        ['Sitemap URL', siteData.sitemap.url || 'Unavailable'],
        ['Schema blocks', siteData.indexing.schemaCount],
        ['Schema types', siteData.indexing.schemaTypes.join(', ') || 'None found'],
        ['Primary H1 count', siteData.headings.h1s.length],
        ['H2 count', siteData.headings.h2s.length],
      ]);

      addTitle('Technical Checks', 15);
      addKeyValueRows([
        ['HTTPS enabled', siteData.checks.isHttps ? 'Yes' : 'No'],
        ['Viewport tag', siteData.checks.hasViewport ? 'Present' : 'Missing'],
        ['Favicon', siteData.checks.hasFavicon ? 'Present' : 'Missing'],
        ['Compression', siteData.checks.compression || 'Unavailable'],
        ['Server', siteData.checks.server || 'Unavailable'],
        ['Cache-Control', siteData.checks.cacheControl || 'Unavailable'],
        ['Expires header', siteData.checks.expiresHeader || 'Unavailable'],
        ['ETag', siteData.checks.etag || 'Unavailable'],
        ['HTTP to HTTPS redirect', siteData.checks.httpToHttpsRedirect === null ? 'Unknown' : siteData.checks.httpToHttpsRedirect ? 'Yes' : 'No'],
        ['WWW alignment', siteData.checks.hostRedirectAligned === null ? 'Unknown' : siteData.checks.hostRedirectAligned ? 'Aligned' : 'Not aligned'],
      ]);
      addBulletList(securityHeaders.map(([label, value]) => `${label}: ${value}`));

      addTitle('Links and Content', 15);
      addKeyValueRows([
        ['Word count', siteData.stats.wordCount],
        ['Reading time', `${siteData.stats.readingTimeMinutes} min`],
        ['Image count', siteData.stats.imageCount],
        ['Images without alt', siteData.stats.imagesWithoutAlt],
        ['Total links', siteData.stats.linkCount],
        ['Internal links', siteData.stats.internalLinks],
        ['External links', siteData.stats.externalLinks],
        ['Internal broken links', siteData.linkHealth.internalBroken],
        ['External broken links', siteData.linkHealth.externalBroken],
      ]);

      addTitle('Broken Link Samples', 15);
      addBulletList(brokenLinkLines.slice(0, 12), 'No broken checked links were found in this scan.');

      addTitle('Hosting and IP', 15);
      addKeyValueRows([
        ['IP address', siteData.hosting.ip || 'Unavailable'],
        ['Country', siteData.hosting.country || siteData.hosting.countryCode || 'Unavailable'],
        ['Provider', siteData.hosting.org || 'Unavailable'],
        ['ASN', siteData.hosting.asn || 'Unavailable'],
        ['Network domain', siteData.hosting.asDomain || 'Unavailable'],
      ]);

      addTitle('Authority Snapshot', 15);
      addKeyValueRows([
        [
          'OpenPageRank',
          !siteData.authority.openPageRank.configured
            ? 'Not enabled'
            : siteData.authority.openPageRank.available
              ? formatOpenPageRankValue(siteData.authority.openPageRank.pageRankDecimal)
              : 'Unavailable',
        ],
        [
          'Rounded score',
          !siteData.authority.openPageRank.configured
            ? 'Not enabled'
            : siteData.authority.openPageRank.pageRankInteger == null
              ? 'Unavailable'
              : `${siteData.authority.openPageRank.pageRankInteger}/10`,
        ],
        [
          'Rank',
          !siteData.authority.openPageRank.configured
            ? 'Not enabled'
            : formatOpenPageRankRank(siteData.authority.openPageRank.rank),
        ],
        ['Checked domain', siteData.authority.openPageRank.domain || hostnameLabel],
        ['Last updated', formatAuthorityDate(siteData.authority.openPageRank.lastUpdated)],
      ]);

      const filename = `${hostnameLabel.replace(/[^a-z0-9-]+/gi, '-').toLowerCase()}-sitescan-report.pdf`;
      doc.save(filename);
    } catch (error) {
      console.error('PDF export failed', error);
      window.alert('The PDF export could not be generated in this browser. Please try again.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const renderOverview = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-widest mb-4">
              <Layout className="w-3.5 h-3.5" />
              Audit Summary
            </div>
            <h2 className="text-3xl font-bold text-gray-900 break-words">{siteData.title || siteData.url}</h2>
            <p className="text-gray-500 mt-3 max-w-2xl leading-relaxed">
              Overview stays high-level. Use the dedicated tabs for deeper performance, SEO, technical, and social details.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-2 rounded-xl bg-gray-50 text-xs font-bold text-gray-600">{siteData.checks.cms}</span>
            <span className="px-3 py-2 rounded-xl bg-gray-50 text-xs font-bold text-gray-600">{siteData.social.lang}</span>
            <span className={cn('px-3 py-2 rounded-xl text-xs font-bold', siteData.indexing.isIndexable ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')}>
              {siteData.indexing.isIndexable ? 'Indexable' : 'Noindex'}
            </span>
            <span className="px-3 py-2 rounded-xl bg-gray-50 text-xs font-bold text-gray-600">
              {siteData.sitemap.detected ? `Sitemap: ${siteData.sitemap.type}` : 'No sitemap'}
            </span>
            <span className="px-3 py-2 rounded-xl bg-gray-50 text-xs font-bold text-gray-600">{siteData.indexing.schemaCount} schema blocks</span>
            <span className="px-3 py-2 rounded-xl bg-gray-50 text-xs font-bold text-gray-600">{siteData.socialLinks.length} social links</span>
            <span className="px-3 py-2 rounded-xl bg-gray-50 text-xs font-bold text-gray-600">{formatBytes(siteData.stats.pageSize)}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {[
          { label: 'Desktop Performance', value: desktopScore, icon: Monitor, hint: getScoreLabel(desktopScore) },
          { label: 'Mobile Performance', value: mobileScore, icon: Smartphone, hint: getScoreLabel(mobileScore) },
          { label: 'SEO', value: seoScore, icon: Search, hint: getScoreLabel(seoScore) },
          { label: 'Technical', value: technicalScore, icon: ShieldCheck, hint: getScoreLabel(technicalScore) },
          { label: 'Social', value: socialScore, icon: Globe, hint: getScoreLabel(socialScore) },
        ].map((card) => (
          <div key={card.label} className="bg-white rounded-3xl shadow-xl border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <card.icon className="w-5 h-5 text-emerald-600" />
              <span className={cn('text-xs font-black uppercase tracking-widest', getScoreColor(card.value))}>{card.value}/100</span>
            </div>
            <div className={cn('text-3xl font-black mb-1', getScoreColor(card.value))}>{card.value}</div>
            <p className="text-sm font-bold text-gray-800">{card.label}</p>
            <p className="text-xs text-gray-500 mt-2">{card.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'All Checks', value: auditReview.total, tone: 'text-gray-800 border-slate-400' },
          { label: 'Critical Issues', value: auditReview.critical.length, tone: 'text-red-700 border-red-500' },
          { label: 'Recommended', value: auditReview.recommended.length, tone: 'text-blue-700 border-blue-500' },
          { label: 'Good Results', value: auditReview.good.length, tone: 'text-emerald-700 border-emerald-500' },
        ].map((item) => (
          <div key={item.label} className="bg-white rounded-3xl shadow-xl border border-gray-100 p-6">
            <div className={cn('border-l-4 pl-4', item.tone)}>
              <p className={cn('text-4xl font-black', item.tone.split(' ')[0])}>{item.value}</p>
              <p className="mt-2 text-sm font-bold text-gray-800">{item.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <SectionCard title="Site Preview" icon={Image}>
          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-gray-50">
            {siteData.preview.screenshotUrl ? (
              <img
                src={siteData.preview.screenshotUrl}
                alt={`${hostnameLabel} preview`}
                className="h-64 w-full object-cover object-top"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex h-64 items-center justify-center text-sm text-gray-400">
                Screenshot unavailable for this scan.
              </div>
            )}
          </div>

          <div className="mt-4 flex items-start gap-4 rounded-2xl bg-gray-50 p-4">
            <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-white">
              {siteData.social.faviconUrl ? (
                <img src={siteData.social.faviconUrl} alt={`${hostnameLabel} favicon`} className="h-7 w-7 object-contain" referrerPolicy="no-referrer" />
              ) : (
                <Globe className="h-5 w-5 text-gray-400" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase text-gray-400">Brand URL</p>
              <p className="mt-1 break-all text-sm font-semibold text-gray-800">{siteData.social.canonical || siteData.url}</p>
              <p className="mt-2 text-sm leading-relaxed text-gray-500">{siteData.title || 'No page title was returned for this URL.'}</p>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Hosting & IP" icon={Globe}>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">IP Address</p>
              <p className="text-sm font-semibold text-gray-800">{siteData.hosting.ip || 'Unavailable'}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Country</p>
              <p className="text-sm font-semibold text-gray-800">
                {siteData.hosting.country || siteData.hosting.countryCode || 'Unavailable'}
              </p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Network / Provider</p>
              <p className="text-sm font-semibold text-gray-800 break-words">{siteData.hosting.org || 'Unavailable'}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">ASN</p>
              <p className="text-sm font-semibold text-gray-800">{siteData.hosting.asn || 'Unavailable'}</p>
            </div>
          </div>

          <div className="mt-4 p-4 bg-gray-50 rounded-2xl">
            <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Network Domain</p>
            <p className="text-sm font-semibold text-gray-800 break-words">{siteData.hosting.asDomain || 'Unavailable'}</p>
            {!siteData.hosting.org && (
              <p className="mt-3 text-xs leading-relaxed text-gray-500">
                Provider and location details were limited for this scan.
              </p>
            )}
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Authority Snapshot" icon={TrendingUp}>
        {!siteData.authority.openPageRank.configured ? (
          <div className="rounded-2xl border border-gray-100 bg-gray-50 p-5">
            <p className="text-sm font-semibold text-gray-900">OpenPageRank is not enabled in this app yet.</p>
            <p className="mt-2 text-sm leading-7 text-gray-600">
              Once the API key is connected, this section can show a domain-level authority score and rank for the scanned website.
            </p>
          </div>
        ) : !siteData.authority.openPageRank.available ? (
          <div className="rounded-2xl border border-amber-100 bg-amber-50 p-5">
            <p className="text-sm font-semibold text-gray-900">
              {siteData.authority.openPageRank.error || 'OpenPageRank data was not available for this domain.'}
            </p>
            <p className="mt-2 text-sm leading-7 text-gray-600">
              This is a domain-level third-party authority signal, so it may be missing for newer or less-established domains.
            </p>
            <a
              href={siteData.authority.openPageRank.attributionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-emerald-700"
            >
              What is OpenPageRank?
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl bg-gray-50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">OpenPageRank</p>
                <p className="mt-3 text-2xl font-black text-gray-900">{formatOpenPageRankValue(siteData.authority.openPageRank.pageRankDecimal)}</p>
              </div>
              <div className="rounded-2xl bg-gray-50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Rounded Score</p>
                <p className="mt-3 text-2xl font-black text-gray-900">
                  {siteData.authority.openPageRank.pageRankInteger == null ? 'Unavailable' : `${siteData.authority.openPageRank.pageRankInteger}/10`}
                </p>
              </div>
              <div className="rounded-2xl bg-gray-50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Rank</p>
                <p className="mt-3 text-2xl font-black text-gray-900">{formatOpenPageRankRank(siteData.authority.openPageRank.rank)}</p>
              </div>
              <div className="rounded-2xl bg-gray-50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Checked Domain</p>
                <p className="mt-3 break-all text-sm font-semibold text-gray-800">{siteData.authority.openPageRank.domain || 'Unavailable'}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Data Note</p>
              <p className="mt-3 text-sm leading-relaxed text-gray-600">
                This is a third-party domain authority signal, not a Google ranking score. It is most useful as rough context when comparing domains over time.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
                <span className="font-semibold text-gray-700">Last updated: {formatAuthorityDate(siteData.authority.openPageRank.lastUpdated)}</span>
                <a
                  href={siteData.authority.openPageRank.attributionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-bold text-emerald-700"
                >
                  Powered by OpenPageRank
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        )}
      </SectionCard>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <SectionCard title="Priority Actions" icon={AlertCircle}>
          <div className="space-y-3">
            {priorityActions.length > 0 ? (
              priorityActions.map((action) => (
                <div key={action} className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-3">
                  <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-amber-900 leading-relaxed">{action}</p>
                </div>
              ))
            ) : (
              <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-emerald-900 leading-relaxed">No obvious high-priority issues stood out in the first pass.</p>
              </div>
            )}
          </div>
        </SectionCard>

        <SectionCard title="At A Glance" icon={BarChart3}>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Server Response</p>
              <p className="text-2xl font-bold text-gray-900">{siteData.stats.responseTime}ms</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Word Count</p>
              <p className="text-2xl font-bold text-gray-900">{siteData.stats.wordCount}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">H1 / H2</p>
              <p className="text-2xl font-bold text-gray-900">{siteData.headings.h1s.length} / {siteData.headings.h2s.length}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Images Without Alt</p>
              <p className="text-2xl font-bold text-gray-900">{siteData.stats.imagesWithoutAlt}</p>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {quickWins.map((item) => (
              <div key={item} className="flex items-center gap-3 p-3 bg-emerald-50 border border-emerald-100 rounded-2xl">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <p className="text-sm text-emerald-900">{item}</p>
              </div>
            ))}
            {quickWins.length === 0 && (
              <p className="text-sm text-gray-500">Run a scan to surface wins and issues here.</p>
            )}
          </div>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <SectionCard title="Prospect Score" icon={TrendingUp}>
          <div className="flex flex-col gap-5">
            <div className="flex items-end justify-between gap-4 rounded-2xl bg-gray-50 p-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Outreach potential</p>
                <p
                  className={cn(
                    'mt-2 text-4xl font-black',
                    outreachProfile.fit === 'high' ? 'text-emerald-600' : outreachProfile.fit === 'medium' ? 'text-amber-600' : 'text-gray-700'
                  )}
                >
                  {outreachProfile.score}/100
                </p>
              </div>
              <span
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-black uppercase tracking-widest',
                  outreachProfile.fit === 'high'
                    ? 'bg-emerald-100 text-emerald-700'
                    : outreachProfile.fit === 'medium'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-gray-100 text-gray-600'
                )}
              >
                {outreachProfile.label}
              </span>
            </div>

            <div className="rounded-2xl bg-gray-50 p-5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Best outreach angle</p>
              <p className="mt-2 text-sm font-semibold text-gray-800">{outreachProfile.angle}</p>
              <p className="mt-4 text-[10px] font-bold uppercase tracking-widest text-gray-400">Suggested subject</p>
              <p className="mt-2 text-sm text-gray-700">{outreachProfile.subject}</p>
              <p className="mt-4 text-[10px] font-bold uppercase tracking-widest text-gray-400">Suggested opener</p>
              <p className="mt-2 text-sm leading-relaxed text-gray-700">{outreachProfile.opener}</p>
            </div>

            <div className="space-y-3">
              {outreachProfile.issues.length > 0 ? (
                outreachProfile.issues.map((issue) => (
                  <div key={issue} className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                    <ChevronRight className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
                    <p className="text-sm text-emerald-900">{issue}</p>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 p-4 text-sm text-gray-500">
                  This site does not have many obvious outreach-worthy issues from the current scan.
                </div>
              )}
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Outreach Kit" icon={FileText}>
          <div className="grid gap-4 sm:grid-cols-2">
            <a href="/outreach/leads-template.csv" className="rounded-2xl border border-gray-100 bg-gray-50 p-5 transition hover:border-emerald-200 hover:bg-emerald-50">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Download</p>
              <p className="mt-2 text-lg font-bold text-gray-900">Lead CSV Template</p>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">Track company name, website, issue, score, status, and opt-out notes.</p>
            </a>
            <a
              href="/outreach/cold-email-template/"
              className="rounded-2xl border border-gray-100 bg-gray-50 p-5 transition hover:border-emerald-200 hover:bg-emerald-50"
            >
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Copy</p>
              <p className="mt-2 text-lg font-bold text-gray-900">Cold Email Template</p>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">Use a short, personalized outreach email with opt-out language.</p>
            </a>
            <a href="/free-audit/" className="rounded-2xl border border-gray-100 bg-gray-50 p-5 transition hover:border-emerald-200 hover:bg-emerald-50">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Share</p>
              <p className="mt-2 text-lg font-bold text-gray-900">Free Audit Landing Page</p>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">Send prospects to a simple page built for outreach traffic and audit requests.</p>
            </a>
            <a
              href={siteData.url}
              target="_blank"
              rel="noreferrer"
              className="rounded-2xl border border-gray-100 bg-gray-50 p-5 transition hover:border-emerald-200 hover:bg-emerald-50"
            >
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Review</p>
              <p className="mt-2 text-lg font-bold text-gray-900">Open Prospect Site</p>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">Double-check the page manually before sending any outreach email.</p>
            </a>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-gray-500">
            Send outreach only where you have a real reason to contact the business, include who you are, and make opting out easy.
          </p>
        </SectionCard>
      </div>

      <HelpfulGuidesPanel
        title="Helpful Guides For This Scan"
        intro="These reads are chosen from the issues found in this audit, so users can click straight into a relevant fix instead of guessing what to do next."
        guides={overviewGuides}
      />

      {findingsFilter === 'all' ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <FindingBucket
            title="Critical Issues"
            items={criticalFindings}
            emptyText="No critical rule-based issues stood out in this scan."
            tone="critical"
          />
          <FindingBucket
            title="Recommended Next"
            items={recommendedFindings}
            emptyText="Nothing major is waiting in the recommended bucket."
            tone="recommended"
          />
          <FindingBucket
            title="Already Healthy"
            items={goodFindings}
            emptyText="The scan did not surface any strong healthy signals yet."
            tone="good"
          />
        </div>
      ) : (
        <SectionCard
          title={findingsFilter === 'issues' ? 'Needs Attention' : findingsFilter === 'critical' ? 'Critical Issues Only' : 'Healthy Signals Only'}
          icon={findingsFilter === 'good' ? CheckCircle2 : AlertCircle}
          aside={<span className="text-sm font-black text-gray-400">{filteredFindings.length} items</span>}
        >
          <div className="space-y-3">
            {filteredFindings.length > 0 ? (
              filteredFindings.map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    'flex items-start gap-3 rounded-2xl border p-4',
                    item.severity === 'critical'
                      ? 'border-red-100 bg-red-50'
                      : item.severity === 'recommended'
                        ? 'border-blue-100 bg-blue-50'
                        : 'border-emerald-100 bg-emerald-50'
                  )}
                >
                  <div className="flex-1">
                    <div className="flex items-start gap-3">
                      {item.severity === 'critical' ? (
                        <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-600" />
                      ) : item.severity === 'recommended' ? (
                        <ChevronRight className="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-600" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
                      )}
                      <p className="text-sm leading-relaxed text-gray-700">{item.text}</p>
                    </div>
                    <GuideLinkRow guides={item.guides} />
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 p-4 text-sm text-gray-500">
                No findings matched this filter for the current scan.
              </div>
            )}
          </div>
        </SectionCard>
      )}
    </div>
  );
  const renderPerformance = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
        <div className="flex flex-col md:flex-row items-center gap-8">
          <div className="relative w-32 h-32 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-gray-100" />
              <motion.circle
                cx="64"
                cy="64"
                r="58"
                stroke="currentColor"
                strokeWidth="8"
                fill="transparent"
                strokeDasharray={364.4}
                initial={{ strokeDashoffset: 364.4 }}
                animate={{ strokeDashoffset: 364.4 - (364.4 * activePerformanceScore) / 100 }}
                className={getScoreColor(activePerformanceScore)}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={cn('text-3xl font-black', getScoreColor(activePerformanceScore))}>{activePerformanceScore}</span>
              <span className="text-[10px] font-bold text-gray-400 uppercase">Performance</span>
            </div>
          </div>

          <div className="flex-1 text-center md:text-left">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-2">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Real-World Performance</h2>
                <p className="text-sm text-gray-500 mt-1">
                  {isActivePerformanceLoading
                    ? 'The core audit is ready, and the deeper performance data is still loading in the background.'
                    : activePageSpeed
                    ? 'This tab focuses on detailed speed, stability, and responsiveness signals.'
                    : 'Some deeper speed details were not available for this scan, so you are seeing the essential crawl-based metrics.'}
                </p>
              </div>
              <div className="flex bg-gray-100 p-1 rounded-xl">
                <button
                  onClick={() => setDeviceTab('desktop')}
                  className={cn('px-3 py-1 text-xs font-bold rounded-lg transition-all flex items-center gap-2', deviceTab === 'desktop' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400')}
                >
                  <Monitor className="w-3 h-3" />
                  Desktop
                </button>
                <button
                  onClick={() => setDeviceTab('mobile')}
                  className={cn('px-3 py-1 text-xs font-bold rounded-lg transition-all flex items-center gap-2', deviceTab === 'mobile' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400')}
                >
                  <Smartphone className="w-3 h-3" />
                  Mobile
                </button>
              </div>
            </div>
            <p className="text-gray-500 max-w-2xl">
              {isActivePerformanceLoading
                ? 'You can keep reviewing the report now. Category scores, vitals, diagnostics, and opportunities will appear here as soon as the deferred check finishes.'
                : activePageSpeed
                ? 'You now get category scores, core metrics, deeper diagnostics, opportunities, and a resource summary for the selected device.'
                : 'You can still use the response time, page weight, and the linked guides below to understand the main speed issues.'}
            </p>
            {isActivePerformanceLoading && (
              <div className="mt-4 inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-50 border border-blue-100 text-blue-800 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading deeper performance details...
              </div>
            )}
            {activePageSpeedError && showPerformanceErrorBanner && (
              <div className="mt-4 inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-100 text-amber-800 text-sm">
                <AlertCircle className="w-4 h-4" />
                {friendlyPerformanceError || `Some detailed ${deviceTab} performance data could not be loaded for this scan.`}
              </div>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-gray-500">
              <span className="rounded-full bg-emerald-100 px-2 py-1 font-bold text-emerald-700">Good</span>
              <span className="rounded-full bg-amber-100 px-2 py-1 font-bold text-amber-700">Needs Work</span>
              <span className="rounded-full bg-red-100 px-2 py-1 font-bold text-red-700">Poor</span>
              <span>Each metric card now shows its threshold guide.</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
          <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Server Response</h4>
          <div className="text-4xl font-bold text-emerald-600 mb-2">{siteData.stats.responseTime}ms</div>
          <p className="text-sm text-gray-600 font-medium">Measured during this crawl.</p>
        </div>
        <div className="bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
          <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Page Weight</h4>
          <div className="text-4xl font-bold text-blue-600 mb-2">{formatBytes(siteData.stats.pageSize)}</div>
          <p className="text-sm text-gray-600 font-medium">Transferred HTML size from the crawl.</p>
        </div>
        <div className="bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
          <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Content Density</h4>
          <div className="text-4xl font-bold text-purple-600 mb-2">{siteData.stats.wordCount}</div>
          <p className="text-sm text-gray-600 font-medium">Useful context for a content-heavy page.</p>
        </div>
      </div>

      {renderCruxInsights()}

      <HelpfulGuidesPanel
        title="How To Fix The Performance Issues Found"
        intro="If this site feels slow, these guides give users a clear next step and keep them learning inside your own content instead of searching elsewhere."
        guides={performanceGuides}
      />

      {activePageSpeed ? (
        <>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              { label: 'Performance', value: activePageSpeed.performance },
              { label: 'Accessibility', value: activePageSpeed.accessibility },
              { label: 'Best Practices', value: activePageSpeed.bestPractices },
              { label: 'SEO', value: activePageSpeed.seo },
            ].map((metric) => (
              <div key={metric.label} className="bg-white rounded-3xl shadow-xl border border-gray-100 p-6">
                {(() => {
                  const assessment = getMetricAssessment(metric.label, metric.value);
                  const tone = getMetricToneClasses(assessment.tone);

                  return (
                    <>
                      <div className="mb-3 flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{metric.label}</p>
                          <span className={cn('mt-2 inline-flex rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide', tone.chip)}>
                            {assessment.label}
                          </span>
                        </div>
                        <HelpTooltip info={performanceCategoryHelp[metric.label]} />
                      </div>
                      <div className={cn('text-3xl font-black', tone.value)}>{metric.value}</div>
                      <p className="mt-2 text-xs text-gray-500">{assessment.note}</p>
                    </>
                  );
                })()}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <SectionCard title="Core Web Vitals" icon={BarChart3}>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'LCP', value: activePageSpeed.vitals.lcp },
                  { label: 'CLS', value: activePageSpeed.vitals.cls },
                  { label: 'TBT', value: activePageSpeed.vitals.tbt },
                  { label: 'FCP', value: activePageSpeed.vitals.fcp },
                  { label: 'Speed Index', value: activePageSpeed.vitals.speedIndex },
                ].map((metric) => (
                  <MetricTile key={metric.label} label={metric.label} value={metric.value} help={webVitalHelp[metric.label]} />
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Detailed Metrics" icon={TrendingUp}>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Interactive', value: activePageSpeed.metrics.interactive },
                  { label: 'Max Potential FID', value: activePageSpeed.metrics.maxPotentialFid },
                  { label: 'Total Byte Weight', value: activePageSpeed.metrics.totalByteWeight },
                  { label: 'DOM Size', value: activePageSpeed.metrics.domSize },
                  { label: 'Network Requests', value: activePageSpeed.metrics.networkRequests },
                  { label: 'Server Time', value: activePageSpeed.metrics.serverResponseTime },
                ].map((metric) => (
                  <MetricTile key={metric.label} label={metric.label} value={metric.value} help={extraMetricHelp[metric.label]} valueClassName="text-base font-bold text-gray-800" />
                ))}
              </div>
            </SectionCard>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <SectionCard title="Top Opportunities" icon={Zap}>
              <div className="space-y-3">
                {activePageSpeed.opportunities.length > 0 ? (
                  activePageSpeed.opportunities.map((item) => (
                    <div key={item.title} className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                      <div className="flex flex-wrap items-start gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start gap-2">
                            <p className="text-sm font-bold text-gray-800">{item.title}</p>
                            <HelpTooltip
                              info={{
                                title: item.title,
                                why: getOpportunityReason(item.title),
                                risk: 'This is highlighted because it is likely slowing load speed, responsiveness, or visual stability.',
                                action: 'Prioritize the items with the biggest estimated savings first.',
                                impact: 'High',
                              }}
                            />
                          </div>
                          <p className="mt-1 break-words text-xs leading-relaxed text-gray-500">{cleanRecommendationText(item.description)}</p>
                          <p className="mt-3 text-xs leading-relaxed text-amber-800">
                            <span className="font-bold">Why it matters:</span> {getOpportunityReason(item.title)}
                          </p>
                        </div>
                        <span className="max-w-full flex-shrink-0 rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-700">
                          {item.displayValue || 'Review'}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-10 border-2 border-dashed border-gray-200 rounded-2xl">
                    <p className="text-sm text-gray-400">No improvement opportunities were returned for this device.</p>
                  </div>
                )}
              </div>
            </SectionCard>

            <SectionCard title="Diagnostics" icon={Info}>
              <div className="space-y-3">
                {activePageSpeed.diagnostics.length > 0 ? (
                  activePageSpeed.diagnostics.map((item) => (
                    <div key={item.title} className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                      <div className="flex items-start gap-2">
                        <p className="text-sm font-bold text-gray-800">{item.title}</p>
                        <HelpTooltip
                          info={{
                            title: item.title,
                            why: cleanRecommendationText(item.description),
                            risk: 'This diagnostic adds context about what may be dragging down the user experience.',
                            impact: 'Medium',
                          }}
                        />
                      </div>
                      <p className="mt-1 break-words text-xs leading-relaxed text-gray-500">{cleanRecommendationText(item.description)}</p>
                      <p className="text-[10px] font-semibold text-gray-600 mt-2">{item.displayValue}</p>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-10 border-2 border-dashed border-gray-200 rounded-2xl">
                    <p className="text-sm text-gray-400">No diagnostics were returned for this device.</p>
                  </div>
                )}
              </div>
            </SectionCard>
          </div>

          <SectionCard title="Resource Summary" icon={Layout}>
            <div className="space-y-3">
              {activePageSpeed.resourceSummary.length > 0 ? (
                activePageSpeed.resourceSummary.map((resource) => (
                  <div key={resource.label} className="p-4 bg-gray-50 rounded-2xl flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-gray-800">{resource.label}</p>
                      <p className="text-[10px] text-gray-400">{resource.requestCount} requests</p>
                    </div>
                    <p className="text-sm font-semibold text-gray-700">{formatBytes(resource.size)}</p>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 border-2 border-dashed border-gray-200 rounded-2xl">
                  <p className="text-sm text-gray-400">No resource summary was returned.</p>
                </div>
              )}
            </div>
          </SectionCard>
        </>
      ) : isActivePerformanceLoading ? (
        <SectionCard title="Loading Detailed Performance Insights" icon={Loader2}>
          <div className="flex items-start gap-3">
            <Loader2 className="mt-0.5 h-5 w-5 animate-spin text-emerald-600" />
            <p className="text-gray-500 leading-relaxed">
              We are still loading the deeper speed breakdown for the {deviceTab} view. The core audit is ready now, and these extra metrics should appear
              as soon as the background check finishes.
            </p>
          </div>
        </SectionCard>
      ) : (
        <SectionCard title="Detailed Performance Insights Not Available" icon={AlertCircle}>
          <p className="text-gray-500 leading-relaxed">
            {friendlyPerformanceError || 'We could not load the deeper speed breakdown for this scan, but the audit still includes useful speed signals like response time, page size, and issue-based guidance.'}
          </p>
        </SectionCard>
      )}
    </div>
  );
  const renderSeo = () => {
    const canonicalStatusMeta: Record<SiteData['indexing']['canonicalStatus'], { label: string; tone: string }> = {
      self: { label: 'Self canonical', tone: 'bg-emerald-100 text-emerald-700' },
      different: { label: 'Points elsewhere', tone: 'bg-amber-100 text-amber-700' },
      'cross-domain': { label: 'Cross-domain', tone: 'bg-orange-100 text-orange-700' },
      missing: { label: 'Missing', tone: 'bg-red-100 text-red-700' },
      invalid: { label: 'Invalid', tone: 'bg-red-100 text-red-700' },
    };
    const internalHealthTone =
      siteData.linkHealth.internalBroken > 0
        ? 'text-red-700'
        : siteData.linkHealth.internalRedirects > 0
          ? 'text-amber-700'
          : 'text-emerald-700';
    const externalHealthTone =
      siteData.linkHealth.externalBroken > 0
        ? 'text-red-700'
        : siteData.linkHealth.externalRedirects > 0
          ? 'text-amber-700'
          : 'text-emerald-700';

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <SectionCard
            title="Metadata"
            icon={Search}
            aside={<span className={cn('text-sm font-black', getScoreColor(seoScore))}>{seoScore}/100</span>}
          >
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Title</p>
                <p className="text-sm font-semibold text-gray-800 break-words">{siteData.title || 'No title found.'}</p>
                <p className="text-[11px] text-gray-500 mt-2">{siteData.seoQuality.titleLength} characters. Ideal range: 30 to 60.</p>
                {!siteData.seoQuality.isTitleOptimal && siteData.seoQuality.suggestedTitle && (
                  <div className="mt-3 p-3 bg-indigo-50 rounded-xl border border-indigo-100">
                    <p className="text-[9px] font-bold text-indigo-700 uppercase mb-1">AI Suggestion</p>
                    <p className="text-xs text-indigo-900">"{siteData.seoQuality.suggestedTitle}"</p>
                  </div>
                )}
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Meta Description</p>
                <p className="text-sm text-gray-700 leading-relaxed">{siteData.metaDescription || 'No meta description found.'}</p>
                <p className="text-[11px] text-gray-500 mt-2">{siteData.seoQuality.descriptionLength} characters. Ideal range: 120 to 160.</p>
                {!siteData.seoQuality.isDescriptionOptimal && siteData.seoQuality.suggestedDescription && (
                  <div className="mt-3 p-3 bg-indigo-50 rounded-xl border border-indigo-100">
                    <p className="text-[9px] font-bold text-indigo-700 uppercase mb-1">AI Suggestion</p>
                    <p className="text-xs text-indigo-900">"{siteData.seoQuality.suggestedDescription}"</p>
                  </div>
                )}
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <StatusPill label="robots.txt" ok={siteData.checks.hasRobots} />
                <StatusPill label="sitemap.xml" ok={siteData.checks.hasSitemap} />
                <StatusPill label="Single H1" ok={siteData.headings.h1s.length === 1} />
                <StatusPill label="Image Alt Text" ok={siteData.stats.imagesWithoutAlt === 0} />
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Content Structure" icon={FileText}>
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-2xl">
                <div className="flex justify-between items-center gap-3 mb-2">
                  <p className="font-bold text-gray-800">Main Heading (H1)</p>
                  <span className={cn('text-xs font-bold px-2 py-1 rounded-md', siteData.headings.h1s.length === 1 ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-700')}>
                    {siteData.headings.h1s.length} found
                  </span>
                </div>
                <p className="text-sm text-gray-600">{siteData.headings.h1s[0] || 'No H1 tag found.'}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <div className="flex justify-between items-center gap-3 mb-3">
                  <p className="font-bold text-gray-800">Sub-headings (H2)</p>
                  <span className="text-xs font-bold px-2 py-1 rounded-md bg-blue-100 text-blue-700">{siteData.headings.h2s.length} found</span>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                  {siteData.headings.h2s.length > 0 ? (
                    siteData.headings.h2s.map((heading, index) => (
                      <div key={`${heading}-${index}`} className="bg-white p-2 rounded-xl border border-gray-100 text-xs text-gray-600">
                        - {heading}
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500">No H2 headings detected.</p>
                  )}
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {showSearchConsoleInsights ? renderSearchConsoleInsights() : null}

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <SectionCard title="Crawlability & Indexing" icon={Globe}>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Canonical URL</p>
                <p className="text-sm text-gray-700 break-all">{siteData.social.canonical || 'Not set'}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Canonical Status</p>
                <span className={cn('inline-flex rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide', canonicalStatusMeta[siteData.indexing.canonicalStatus].tone)}>
                  {canonicalStatusMeta[siteData.indexing.canonicalStatus].label}
                </span>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Indexing State</p>
                <span className={cn('inline-flex rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide', siteData.indexing.isIndexable ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700')}>
                  {siteData.indexing.isIndexable ? 'Indexable' : 'Noindex detected'}
                </span>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Hreflang Tags</p>
                <p className="text-sm text-gray-700">{siteData.indexing.hreflang.length} found</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Meta Robots</p>
                <p className="text-sm text-gray-700 break-words">{siteData.indexing.metaRobots || 'Not set'}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">X-Robots-Tag</p>
                <p className="text-sm text-gray-700 break-words">{siteData.indexing.xRobotsTag || 'Not set'}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Language</p>
                <p className="text-sm text-gray-700">{siteData.social.lang}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Charset</p>
                <p className="text-sm text-gray-700 break-words">{siteData.social.charset}</p>
              </div>
            </div>

            {siteData.checks.robotsContent && (
              <div className="mt-4 p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">robots.txt snippet</p>
                <pre className="text-[11px] leading-relaxed text-gray-600 whitespace-pre-wrap break-words">
                  {siteData.checks.robotsContent.split('\n').slice(0, 6).join('\n')}
                </pre>
              </div>
            )}
          </SectionCard>

          <SectionCard title="Sitemap & Structured Data" icon={Layout}>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Sitemap Status</p>
                <span className={cn('inline-flex rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide', siteData.sitemap.detected ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700')}>
                  {siteData.sitemap.detected ? 'Detected' : 'Missing'}
                </span>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Sitemap Type</p>
                <p className="text-sm text-gray-700">{siteData.sitemap.type}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">URLs Found</p>
                <p className="text-sm text-gray-700">{siteData.sitemap.urlCount}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Nested Sitemaps</p>
                <p className="text-sm text-gray-700">{siteData.sitemap.nestedSitemaps}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Schema Blocks</p>
                <p className="text-sm text-gray-700">{siteData.indexing.schemaCount}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Manifest</p>
                <p className="text-sm text-gray-700">{siteData.indexing.hasManifest ? 'Detected' : 'Missing'}</p>
              </div>
            </div>

            <div className="mt-4 p-4 bg-gray-50 rounded-2xl">
              <div className="flex items-center justify-between gap-3 mb-3">
                <p className="text-[10px] text-gray-400 uppercase font-bold">Schema Types</p>
                <span className="text-[9px] text-gray-400">{siteData.indexing.schemaCount} total</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {siteData.indexing.schemaTypes.length > 0 ? (
                  siteData.indexing.schemaTypes.map((type) => (
                    <span key={type} className="bg-white px-3 py-1.5 rounded-xl border border-gray-100 text-xs font-bold text-gray-700 shadow-sm">
                      {type}
                    </span>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No structured data types detected.</p>
                )}
              </div>
            </div>

            {(siteData.sitemap.url || siteData.indexing.manifestUrl) && (
              <div className="mt-4 grid sm:grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 rounded-2xl">
                  <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Sitemap URL</p>
                  <p className="text-sm text-gray-700 break-all">{siteData.sitemap.url || 'Not found'}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-2xl">
                  <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Manifest URL</p>
                  <p className="text-sm text-gray-700 break-all">{siteData.indexing.manifestUrl || 'Not found'}</p>
                </div>
              </div>
            )}

            {siteData.sitemap.sampleUrls.length > 0 && (
              <div className="mt-4 p-4 bg-gray-50 rounded-2xl">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <p className="text-[10px] text-gray-400 uppercase font-bold">Sitemap Samples</p>
                  <span className="text-[9px] text-gray-400">{siteData.sitemap.source}</span>
                </div>
                <div className="space-y-2">
                  {siteData.sitemap.sampleUrls.map((entry) => (
                    <div key={entry} className="bg-white p-2.5 rounded-xl border border-gray-100 text-[11px] text-gray-500 truncate">
                      {entry}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </SectionCard>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <SectionCard title="Content & Link Signals" icon={BarChart3}>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Reading Time</p>
                <p className="text-2xl font-bold text-gray-900">{siteData.stats.readingTimeMinutes || 0} min</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Text / HTML Ratio</p>
                <p className="text-2xl font-bold text-gray-900">{siteData.stats.textHtmlRatio}%</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Links</p>
                <p className="text-2xl font-bold text-gray-900">{siteData.stats.linkCount}</p>
                <p className="text-sm text-gray-500 mt-1">{siteData.stats.internalLinks} internal / {siteData.stats.externalLinks} external</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Images</p>
                <p className="text-2xl font-bold text-gray-900">{siteData.stats.imageCount}</p>
                <p className={cn('text-sm mt-1 font-semibold', siteData.stats.imagesWithoutAlt > 0 ? 'text-amber-700' : 'text-emerald-700')}>
                  {siteData.stats.imagesWithoutAlt > 0 ? `${siteData.stats.imagesWithoutAlt} missing alt tags` : 'All images have alt text'}
                </p>
              </div>
            </div>

            <div className="mt-4 p-4 bg-gray-50 rounded-2xl">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] text-gray-400 uppercase font-bold">Top Keywords</p>
                <span className="text-[9px] text-gray-400">By Frequency</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {siteData.stats.topKeywords.length > 0 ? (
                  siteData.stats.topKeywords.map((keyword) => (
                    <div key={keyword.word} className="bg-white px-3 py-1.5 rounded-xl border border-gray-100 flex items-center gap-2 shadow-sm">
                      <span className="text-xs font-bold text-gray-700">{keyword.word}</span>
                      <div className="w-px h-3 bg-gray-100" />
                      <span className="text-[10px] font-mono text-emerald-600">{keyword.count}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No significant keywords found.</p>
                )}
              </div>
            </div>

            <div className="mt-4 p-4 bg-gray-50 rounded-2xl">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] text-gray-400 uppercase font-bold">Top External Domains</p>
                <span className="text-[9px] text-gray-400">{siteData.stats.distinctExternalDomains} distinct</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {siteData.stats.externalDomains.length > 0 ? (
                  siteData.stats.externalDomains.map((domain) => (
                    <div key={domain.domain} className="bg-white px-3 py-1.5 rounded-xl border border-gray-100 flex items-center gap-2 shadow-sm">
                      <span className="text-xs font-bold text-gray-700">{domain.domain}</span>
                      <span className="text-[10px] font-mono text-gray-500">{domain.count}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No external domains detected.</p>
                )}
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Link Health" icon={ExternalLink}>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Internal Checks</p>
                <p className={cn('text-2xl font-bold', internalHealthTone)}>{siteData.linkHealth.internalOk}/{siteData.linkHealth.internalChecked} ok</p>
                <p className="text-sm text-gray-500 mt-1">{siteData.linkHealth.internalRedirects} redirects / {siteData.linkHealth.internalBroken} broken</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">External Checks</p>
                <p className={cn('text-2xl font-bold', externalHealthTone)}>{siteData.linkHealth.externalOk}/{siteData.linkHealth.externalChecked} ok</p>
                <p className="text-sm text-gray-500 mt-1">{siteData.linkHealth.externalRedirects} redirects / {siteData.linkHealth.externalBroken} broken</p>
              </div>
            </div>

            <div className="mt-4 p-4 bg-gray-50 rounded-2xl">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] text-gray-400 uppercase font-bold">Checked Link Samples</p>
                <span className="text-[9px] text-gray-400">{siteData.linkHealth.samples.length} checked</span>
              </div>
              <div className="space-y-2">
                {siteData.linkHealth.samples.length > 0 ? (
                  siteData.linkHealth.samples.map((link) => (
                    <div key={`${link.type}-${link.url}`} className="bg-white p-2.5 rounded-xl border border-gray-100 text-[11px] text-gray-500 flex items-center gap-3">
                      <span className={cn('rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide', link.type === 'internal' ? 'bg-blue-100 text-blue-700' : 'bg-violet-100 text-violet-700')}>
                        {link.type}
                      </span>
                      <span className="truncate flex-1">{link.url}</span>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide',
                          typeof link.status === 'number' && link.status >= 200 && link.status < 300
                            ? 'bg-emerald-100 text-emerald-700'
                            : typeof link.status === 'number' && link.status >= 300 && link.status < 400
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-red-100 text-red-700'
                        )}
                      >
                        {link.status}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No links were checked for this page.</p>
                )}
              </div>
            </div>

            <div className="mt-4 p-4 bg-gray-50 rounded-2xl">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] text-gray-400 uppercase font-bold">Broken Checked Links</p>
                <span className="text-[9px] text-gray-400">{brokenLinkSamples.length} broken</span>
              </div>
              <div className="space-y-2">
                {brokenLinkSamples.length > 0 ? (
                  brokenLinkSamples.map((link) => (
                    <div key={`broken-${link.type}-${link.url}`} className="bg-white p-3 rounded-xl border border-red-100">
                      <div className="flex items-center justify-between gap-3">
                        <span className={cn('rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide', link.type === 'internal' ? 'bg-blue-100 text-blue-700' : 'bg-violet-100 text-violet-700')}>
                          {link.type}
                        </span>
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-red-700">
                          {link.status === 'Error' ? 'Failed' : link.status}
                        </span>
                      </div>
                      <p className="mt-2 break-all text-xs text-gray-600">{link.url}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No broken checked links were detected.</p>
                )}
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    );
  };

  const renderTechnical = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <SectionCard
          title="Health & Security"
          icon={ShieldCheck}
          aside={<span className={cn('text-sm font-black', getScoreColor(technicalScore))}>{technicalScore}/100</span>}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <StatusPill label="HTTPS Enabled" ok={siteData.checks.isHttps} />
            <StatusPill label="Viewport Tag" ok={siteData.checks.hasViewport} />
            <StatusPill label="Compression Enabled" ok={siteData.checks.compression !== 'None'} />
            <StatusPill label="Favicon Present" ok={siteData.checks.hasFavicon} />
          </div>

          <div className="mt-6 grid sm:grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Server</p>
              <p className="text-sm font-semibold text-gray-800 break-words">{siteData.checks.server}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Compression</p>
              <p className="text-sm font-semibold text-gray-800">{siteData.checks.compression}</p>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Platform & Footprint" icon={Cpu}>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">CMS / Platform</p>
              <p className="text-sm font-semibold text-gray-800">{siteData.checks.cms}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Scripts</p>
              <p className="text-sm font-semibold text-gray-800">{siteData.stats.scriptCount}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Stylesheets</p>
              <p className="text-sm font-semibold text-gray-800">{siteData.stats.styleCount}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">External Scripts</p>
              <p className={cn('text-sm font-semibold', siteData.stats.externalScriptCount > 5 ? 'text-amber-700' : 'text-gray-800')}>
                {siteData.stats.externalScriptCount}
              </p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Image Count</p>
              <p className="text-sm font-semibold text-gray-800">{siteData.stats.imageCount}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Manifest</p>
              <p className={cn('text-sm font-semibold', siteData.indexing.hasManifest ? 'text-emerald-700' : 'text-amber-700')}>
                {siteData.indexing.hasManifest ? 'Detected' : 'Missing'}
              </p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">External Domains</p>
              <p className="text-sm font-semibold text-gray-800">{siteData.stats.distinctExternalDomains}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Missing Image Sizes</p>
              <p className={cn('text-sm font-semibold', siteData.stats.imagesMissingDimensions > 0 ? 'text-amber-700' : 'text-emerald-700')}>
                {siteData.stats.imagesMissingDimensions}
              </p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Modern Image Formats</p>
              <p className="text-sm font-semibold text-gray-800">{siteData.stats.modernImageFormats}</p>
            </div>
          </div>

          <div className="mt-6 p-4 bg-gray-50 rounded-2xl">
            <p className="text-[10px] text-gray-400 uppercase font-bold mb-3">Tracking Detected</p>
            <div className="flex flex-wrap gap-2">
              {siteData.checks.analytics.googleAnalytics && (
                <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-1 rounded">Google Analytics</span>
              )}
              {siteData.checks.analytics.facebookPixel && (
                <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-1 rounded">FB Pixel</span>
              )}
              {siteData.checks.analytics.hotjar && (
                <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-2 py-1 rounded">Hotjar</span>
              )}
              {!siteData.checks.analytics.googleAnalytics && !siteData.checks.analytics.facebookPixel && !siteData.checks.analytics.hotjar && (
                <span className="text-[10px] font-bold bg-gray-100 text-gray-500 px-2 py-1 rounded">None detected</span>
              )}
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <SectionCard title="Delivery & Caching" icon={Globe}>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">HTTP to HTTPS</p>
              <p className={cn('text-sm font-semibold', siteData.checks.httpToHttpsRedirect === false ? 'text-red-700' : siteData.checks.httpToHttpsRedirect === true ? 'text-emerald-700' : 'text-gray-500')}>
                {siteData.checks.httpToHttpsRedirect === true ? 'Redirect detected' : siteData.checks.httpToHttpsRedirect === false ? 'No redirect detected' : 'Not checked'}
              </p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Preferred Host</p>
              <p className={cn('text-sm font-semibold', siteData.checks.hostRedirectAligned === false ? 'text-amber-700' : siteData.checks.hostRedirectAligned === true ? 'text-emerald-700' : 'text-gray-500')}>
                {siteData.checks.hostRedirectAligned === true ? 'Host versions align' : siteData.checks.hostRedirectAligned === false ? 'www / non-www mismatch' : 'Not checked'}
              </p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Cache-Control</p>
              <p className="text-sm font-semibold text-gray-800 break-words">{siteData.checks.cacheControl || 'Not set'}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">ETag</p>
              <p className={cn('text-sm font-semibold break-words', siteData.checks.etag ? 'text-emerald-700' : 'text-amber-700')}>
                {siteData.checks.etag || 'Not set'}
              </p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Expires Header</p>
              <p className="text-sm font-semibold text-gray-800 break-words">{siteData.checks.expiresHeader || 'Not set'}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Sampled Image Caching</p>
              <p className={cn('text-sm font-semibold', siteData.stats.sampledImagesChecked > 0 && siteData.stats.sampledImagesWithCaching < siteData.stats.sampledImagesChecked ? 'text-amber-700' : 'text-emerald-700')}>
                {siteData.stats.sampledImagesWithCaching}/{siteData.stats.sampledImagesChecked} cached
              </p>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Resource Hygiene" icon={Layout}>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Images Without Alt</p>
              <p className={cn('text-2xl font-bold', siteData.stats.imagesWithoutAlt > 0 ? 'text-amber-700' : 'text-emerald-700')}>
                {siteData.stats.imagesWithoutAlt}
              </p>
              <p className="text-sm text-gray-500 mt-1">Accessibility and image SEO signal.</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Missing Dimensions</p>
              <p className={cn('text-2xl font-bold', siteData.stats.imagesMissingDimensions > 0 ? 'text-amber-700' : 'text-emerald-700')}>
                {siteData.stats.imagesMissingDimensions}
              </p>
              <p className="text-sm text-gray-500 mt-1">Can contribute to layout shifts while loading.</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Unminified JS</p>
              <p className={cn('text-2xl font-bold', siteData.stats.unminifiedJsAssets > 0 ? 'text-amber-700' : 'text-emerald-700')}>
                {siteData.stats.unminifiedJsAssets}
              </p>
              <p className="text-sm text-gray-500 mt-1">Heuristic based on asset filenames.</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Unminified CSS</p>
              <p className={cn('text-2xl font-bold', siteData.stats.unminifiedCssAssets > 0 ? 'text-amber-700' : 'text-emerald-700')}>
                {siteData.stats.unminifiedCssAssets}
              </p>
              <p className="text-sm text-gray-500 mt-1">Heuristic based on asset filenames.</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Internal Broken Links</p>
              <p className={cn('text-2xl font-bold', siteData.linkHealth.internalBroken > 0 ? 'text-red-700' : 'text-emerald-700')}>
                {siteData.linkHealth.internalBroken}
              </p>
              <p className="text-sm text-gray-500 mt-1">From the sampled links checked during the audit.</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">External Broken Links</p>
              <p className={cn('text-2xl font-bold', siteData.linkHealth.externalBroken > 0 ? 'text-red-700' : 'text-emerald-700')}>
                {siteData.linkHealth.externalBroken}
              </p>
              <p className="text-sm text-gray-500 mt-1">Useful for trust and outbound link quality.</p>
            </div>
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Indexing Flags" icon={Search}>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="p-4 bg-gray-50 rounded-2xl">
            <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Indexable</p>
            <span className={cn('inline-flex rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide', siteData.indexing.isIndexable ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700')}>
              {siteData.indexing.isIndexable ? 'Yes' : 'Noindex'}
            </span>
          </div>
          <div className="p-4 bg-gray-50 rounded-2xl">
            <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Schema.org</p>
            <p className={cn('text-sm font-semibold', siteData.indexing.schemaCount > 0 ? 'text-emerald-700' : 'text-amber-700')}>
              {siteData.indexing.schemaCount > 0 ? `${siteData.indexing.schemaCount} detected` : 'None detected'}
            </p>
          </div>
          <div className="p-4 bg-gray-50 rounded-2xl">
            <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Meta Robots</p>
            <p className="text-sm text-gray-700 break-words">{siteData.indexing.metaRobots || 'Not set'}</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-2xl">
            <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">X-Robots-Tag</p>
            <p className="text-sm text-gray-700 break-words">{siteData.indexing.xRobotsTag || 'Not set'}</p>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Security Header Checklist" icon={Lock}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            {
              label: 'HSTS',
              ok: siteData.checks.securityHeaders.hsts,
              desc: 'Forces browsers to use HTTPS only.',
            },
            {
              label: 'CSP',
              ok: siteData.checks.securityHeaders.csp,
              desc: 'Limits which resources can load and helps reduce XSS risk.',
            },
            {
              label: 'X-Frame-Options',
              ok: siteData.checks.securityHeaders.xFrameOptions,
              desc: 'Helps protect the site from clickjacking.',
            },
            {
              label: 'X-Content-Type-Options',
              ok: siteData.checks.securityHeaders.xContentTypeOptions,
              desc: 'Prevents MIME-type sniffing.',
            },
          ].map((header) => (
            <div key={header.label} className={cn('p-4 rounded-2xl border', header.ok ? 'bg-emerald-50 border-emerald-100' : 'bg-red-50 border-red-100')}>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-gray-900">{header.label}</p>
                  <HelpTooltip info={securityHeaderHelp[header.label]} />
                </div>
                {header.ok ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-red-600" />}
              </div>
              <p className="text-xs text-gray-600 mt-2 leading-relaxed">{header.desc}</p>
            </div>
          ))}
        </div>
      </SectionCard>

      <div className="p-6 bg-emerald-900 text-white rounded-3xl relative overflow-hidden">
        <div className="relative z-10">
          <h4 className="font-bold mb-2 flex items-center gap-2">
            <Zap className="w-4 h-4 text-emerald-400" />
            Quick Tip
          </h4>
          <p className="text-sm text-emerald-100 leading-relaxed">
            {siteData.stats.pageSize > 1.5 * 1024 * 1024 ? (
              <>Your page is heavy ({formatBytes(siteData.stats.pageSize)}). Compress images and review large assets first.</>
            ) : siteData.stats.responseTime > 800 ? (
              <>Your crawl response time was {siteData.stats.responseTime}ms. Server and caching improvements could make the site feel faster.</>
            ) : !siteData.checks.securityHeaders.csp ? (
              <>Add a Content-Security-Policy header next. It is one of the most useful missing security protections on this page.</>
            ) : (
              <>The core technical checks look healthy. Focus next on the Performance tab opportunities to squeeze out more speed.</>
            )}
          </p>
        </div>
        <div className="absolute -bottom-4 -right-4 opacity-10">
          <BarChart3 className="w-24 h-24" />
        </div>
      </div>
    </div>
  );
  const renderSocial = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <SectionCard
          title="Social Link Audit"
          icon={Globe}
          aside={<span className={cn('text-sm font-black', getScoreColor(socialScore))}>{socialScore}/100</span>}
        >
          <p className="text-sm text-gray-500 mb-4">
            This tab now focuses only on sharing metadata and social profiles, so it should no longer feel like a copy of the SEO tab.
          </p>
          <div className="space-y-3">
            {siteData.socialLinks.length > 0 ? (
              siteData.socialLinks.map((link, index) => {
                const platform = socialPlatformLetters[link.platform];
                const statusMeta = getSocialStatusMeta(link.status);
                const StatusIcon = statusMeta.icon;
                return (
                  <div key={`${link.url}-${index}`} className="bg-gray-50 p-4 rounded-2xl border border-gray-100 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="w-8 h-8 rounded-lg bg-white border border-gray-100 flex items-center justify-center flex-shrink-0">
                        {platform ? <span className={cn('font-bold text-xs', platform.tone)}>{platform.label}</span> : <Globe className="w-4 h-4 text-gray-400" />}
                      </div>
                      <div className="overflow-hidden">
                        <p className="text-xs font-bold text-gray-700 truncate">{link.platform}</p>
                        <p className="text-[10px] text-gray-400 truncate max-w-[220px]">{link.url}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className={cn('text-[10px] font-bold px-2 py-1 rounded-md flex items-center gap-1', statusMeta.tone)}>
                        <StatusIcon className="w-3 h-3" />
                        {statusMeta.label}
                      </div>
                      <a href={link.url} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg hover:bg-white text-gray-400 hover:text-emerald-600 transition-colors">
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <p className="hidden basis-full text-[11px] leading-relaxed text-gray-500 md:block">{statusMeta.note}</p>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-10 border-2 border-dashed border-gray-200 rounded-2xl">
                <Globe className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                <p className="text-sm text-gray-400">No social profile links detected.</p>
              </div>
            )}
          </div>
        </SectionCard>

        <SectionCard title="Share Preview" icon={Image}>
          <div className="flex justify-between items-center gap-4 mb-4">
            <p className="text-sm text-gray-500">Preview how the page may look when shared. This uses page share tags, not detected profile links.</p>
            <div className="flex bg-gray-200 p-0.5 rounded-lg">
              <button
                onClick={() => setSocialTab('og')}
                className={cn('px-2 py-1 text-[10px] font-bold rounded-md transition-all', socialTab === 'og' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500')}
              >
                Facebook
              </button>
              <button
                onClick={() => setSocialTab('twitter')}
                className={cn('px-2 py-1 text-[10px] font-bold rounded-md transition-all', socialTab === 'twitter' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500')}
              >
                Twitter
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {socialPreview.image ? (
              <img
                src={socialPreview.image}
                alt={`${socialPreview.badge} preview`}
                className="w-full h-56 object-cover rounded-2xl border border-gray-200 shadow-sm"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-full h-56 bg-gray-100 rounded-2xl flex items-center justify-center text-gray-400 text-sm italic border border-gray-200">
                {socialPreview.empty}
              </div>
            )}
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">{socialPreview.badge}</p>
              <p className="text-sm font-bold text-gray-800">{socialPreview.title}</p>
              <p className="text-xs text-gray-500 mt-2 leading-relaxed">{socialPreview.description}</p>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <SectionCard title="Open Graph Tags" icon={Globe}>
          <div className="space-y-4">
            {[
              { label: 'OG Title', value: siteData.social.ogTitle || 'Missing' },
              { label: 'OG Description', value: siteData.social.ogDescription || 'Missing' },
              { label: 'OG Image', value: siteData.social.ogImage || 'Missing' },
            ].map((item) => (
              <div key={item.label} className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">{item.label}</p>
                <p className={cn('text-sm break-all', item.value === 'Missing' ? 'text-amber-700 font-semibold' : 'text-gray-700')}>{item.value}</p>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Twitter Card Tags" icon={TrendingUp}>
          <div className="space-y-4">
            {[
              { label: 'Twitter Card', value: siteData.social.twitterCard || 'Missing' },
              { label: 'Twitter Title', value: siteData.social.twitterTitle || 'Missing' },
              { label: 'Twitter Image', value: siteData.social.twitterImage || 'Missing' },
            ].map((item) => (
              <div key={item.label} className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">{item.label}</p>
                <p className={cn('text-sm break-all', item.value === 'Missing' ? 'text-amber-700 font-semibold' : 'text-gray-700')}>{item.value}</p>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div className="rounded-[2rem] border border-gray-100 bg-white p-6 shadow-xl">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-widest text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Website Report
            </div>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-gray-900">{hostnameLabel}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-500">
              Plain-English website health summary. Use the tabs for detail and the filter below if you want to focus only on failures.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-xl bg-gray-50 px-3 py-2 text-xs font-bold text-gray-600">{siteData.checks.cms}</span>
              <span className="rounded-xl bg-gray-50 px-3 py-2 text-xs font-bold text-gray-600">{siteData.social.lang}</span>
              <span className="rounded-xl bg-gray-50 px-3 py-2 text-xs font-bold text-gray-600">{formatBytes(siteData.stats.pageSize)}</span>
              <span className="rounded-xl bg-gray-50 px-3 py-2 text-xs font-bold text-gray-600">{siteData.stats.responseTime}ms response</span>
            </div>
          </div>

          <div className="xl:max-w-2xl xl:self-start xl:-mt-1">
            <div className="flex flex-wrap justify-start gap-2 xl:justify-end xl:-translate-y-1">
              <button
                type="button"
                onClick={shareAudit}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700 transition hover:bg-emerald-100"
              >
                <Share2 className="h-4 w-4" />
                Share result
              </button>
              <button
                type="button"
                onClick={copyAuditSummary}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-700 transition hover:border-emerald-200 hover:text-emerald-700"
              >
                <Copy className="h-4 w-4" />
                Copy summary
              </button>
              <button
                type="button"
                onClick={copyAuditBadge}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-700 transition hover:border-emerald-200 hover:text-emerald-700"
              >
                <Code2 className="h-4 w-4" />
                Copy badge
              </button>
              <button
                type="button"
                onClick={downloadPdfReport}
                disabled={isDownloadingPdf}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300"
              >
                <Download className="h-4 w-4" />
                {isDownloadingPdf ? 'Preparing PDF...' : 'Download PDF'}
              </button>
            </div>
            {shareFeedback ? (
              <p className={cn('mt-2 text-right text-xs font-semibold', shareFeedback === 'error' ? 'text-amber-700' : 'text-emerald-700')} role="status">
                {shareFeedback === 'summary'
                  ? 'Audit summary copied.'
                  : shareFeedback === 'share'
                    ? navigator.share
                      ? 'Share completed.'
                      : 'Share text copied.'
                    : shareFeedback === 'badge'
                      ? 'Backlink badge code copied.'
                      : 'That action could not be completed in this browser.'}
              </p>
            ) : null}
            <div className="mt-4 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Email This Report + Fixes</p>
              <p className="mt-2 text-sm text-gray-600">
                Send this scan summary and fix-first checklist to your inbox so you can work through it later.
              </p>
              <form onSubmit={submitReportEmailCapture} className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  type="email"
                  required
                  value={reportEmail}
                  onChange={(event) => setReportEmail(event.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition focus:border-emerald-400"
                  aria-label="Email address"
                />
                <button
                  type="submit"
                  disabled={isSubmittingReportEmail}
                  className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                  {isSubmittingReportEmail ? 'Saving...' : 'Email me'}
                </button>
              </form>
              {reportEmailFeedback ? (
                <p className={cn('mt-2 text-xs font-semibold', reportEmailFeedback.tone === 'success' ? 'text-emerald-700' : 'text-amber-700')} role="status">
                  {reportEmailFeedback.message}
                </p>
              ) : null}
            </div>
            <div className="mt-4 rounded-2xl border border-gray-100 bg-gray-50/80 p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Focus Mode</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <FocusFilter label="Everything" value="all" active={findingsFilter === 'all'} count={findings.length} onClick={setFindingsFilter} />
                <FocusFilter
                  label="Needs Attention"
                  value="issues"
                  active={findingsFilter === 'issues'}
                  count={auditReview.critical.length + auditReview.recommended.length}
                  onClick={setFindingsFilter}
                />
                <FocusFilter label="Critical" value="critical" active={findingsFilter === 'critical'} count={auditReview.critical.length} onClick={setFindingsFilter} />
                <FocusFilter label="Healthy" value="good" active={findingsFilter === 'good'} count={auditReview.good.length} onClick={setFindingsFilter} />
              </div>
              <p className="mt-3 text-sm text-gray-500">
                {findingsFilter === 'all'
                  ? 'Showing the full report.'
                  : findingsFilter === 'issues'
                    ? 'Showing only checks that still need work.'
                    : findingsFilter === 'critical'
                      ? 'Showing only the highest-risk issues.'
                      : 'Showing only the healthy signals from this scan.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {findingsFilter !== 'all' && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <div className="rounded-[2rem] border border-gray-100 bg-white p-6 shadow-xl">
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-lg font-black text-gray-900">
                  {findingsFilter === 'issues' ? 'Needs Attention' : findingsFilter === 'critical' ? 'Critical Issues' : 'Healthy Signals'}
                </p>
                <p className="text-sm text-gray-500">A simple filtered view so users can quickly review the most relevant results.</p>
              </div>
              <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-black uppercase tracking-widest text-gray-500">{filteredFindings.length} items</span>
            </div>
            <div className="grid gap-3">
              {filteredFindings.slice(0, 8).map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    'flex items-start gap-3 rounded-2xl border p-4',
                    item.severity === 'critical'
                      ? 'border-red-100 bg-red-50'
                      : item.severity === 'recommended'
                        ? 'border-blue-100 bg-blue-50'
                        : 'border-emerald-100 bg-emerald-50'
                  )}
                >
                  {item.severity === 'critical' ? (
                    <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-600" />
                  ) : item.severity === 'recommended' ? (
                    <ChevronRight className="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-600" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
                  )}
                  <p className="text-sm leading-relaxed text-gray-700">{item.text}</p>
                </div>
              ))}
            </div>
          </div>

          {(findingsFilter === 'issues' || findingsFilter === 'critical') && (
            <div className="rounded-[2rem] border border-gray-100 bg-white p-6 shadow-xl">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-lg font-black text-gray-900">Broken Link Details</p>
                  <p className="text-sm text-gray-500">Exact checked links that failed during the audit.</p>
                </div>
                <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-black uppercase tracking-widest text-red-600">
                  {brokenLinkSamples.length}
                </span>
              </div>

              {brokenLinkSamples.length > 0 ? (
                <div className="space-y-3">
                  {brokenLinkSamples.map((item) => (
                    <div key={`${item.type}-${item.url}`} className="rounded-2xl border border-red-100 bg-red-50 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className={cn('rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide', item.type === 'internal' ? 'bg-blue-100 text-blue-700' : 'bg-violet-100 text-violet-700')}>
                          {item.type}
                        </span>
                        <span className="rounded-full bg-red-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-red-700">
                          {item.status === 'Error' ? 'Failed' : item.status}
                        </span>
                      </div>
                      <p className="mt-3 break-all text-sm font-medium text-gray-800">{item.url}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 p-4 text-sm text-gray-500">
                  No broken checked links were found in this scan.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="sticky top-4 z-50 flex flex-wrap justify-center gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all backdrop-blur-md',
              activeTab === tab.id
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200'
                : 'bg-white/80 text-gray-500 hover:bg-white border border-gray-100'
            )}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="space-y-6"
      >
        {activeTab === 'overview' && renderOverview()}
        {activeTab === 'performance' && renderPerformance()}
        {activeTab === 'seo' && renderSeo()}
        {activeTab === 'technical' && renderTechnical()}
        {activeTab === 'social' && renderSocial()}
      </motion.div>

      <div className="flex justify-center">
        <SponsoredAdBlock variant="sideMiniDirect" />
      </div>

      <SponsoredAdBlock variant="direct" />
    </motion.div>
  );
}
