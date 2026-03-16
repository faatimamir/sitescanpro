import type React from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Cpu,
  ExternalLink,
  FileText,
  Globe,
  Image,
  Info,
  Layout,
  Lock,
  Monitor,
  Search,
  ShieldCheck,
  Smartphone,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { SiteData, TabType } from './App.tsx';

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

type DeviceTab = 'desktop' | 'mobile';
type SocialTab = 'og' | 'twitter';
type PageSpeedReport = NonNullable<SiteData['pageSpeed']['desktop']>;

type Props = {
  siteData: SiteData;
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
    passing: 'Mobile browsers can size the page correctly for smaller screens.',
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
  if (!data.metaDescription) {
    actions.push('SEO: add a meta description so search results have clearer copy.');
  }
  if (data.headings.h1s.length !== 1) {
    actions.push(`SEO: use exactly one H1 heading. The page currently has ${data.headings.h1s.length}.`);
  }
  if (!data.checks.isHttps) {
    actions.push('Technical: enable HTTPS so the site is secure and trusted.');
  }
  if (!data.checks.securityHeaders.csp) {
    actions.push('Technical: add a Content-Security-Policy header.');
  }
  if (!data.social.ogImage) {
    actions.push('Social: set an Open Graph image so shared links look complete.');
  }
  if (data.stats.imagesWithoutAlt > 0) {
    actions.push(`SEO: add alt text to ${data.stats.imagesWithoutAlt} image${data.stats.imagesWithoutAlt === 1 ? '' : 's'}.`);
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
  if (data.socialLinks.length > 0) {
    items.push(`Detected ${data.socialLinks.length} live social profile link${data.socialLinks.length === 1 ? '' : 's'}.`);
  }
  if (data.checks.hasRobots) {
    items.push('robots.txt is present.');
  }
  return items.slice(0, 4);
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

export default function AuditResults({
  siteData,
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
  const desktopScore = calculateScore(siteData);
  const mobileScore = calculateMobileScore(siteData);
  const activePageSpeed = deviceTab === 'desktop' ? siteData.pageSpeed.desktop : siteData.pageSpeed.mobile;
  const activePerformanceScore = deviceTab === 'desktop' ? desktopScore : mobileScore;
  const activePageSpeedError = siteData.pageSpeed.errors?.[deviceTab] || null;
  const seoScore = deriveSeoScore(siteData);
  const technicalScore = deriveTechnicalScore(siteData);
  const socialScore = deriveSocialScore(siteData);
  const priorityActions = buildPriorityActions(siteData, activePageSpeed);
  const quickWins = buildQuickWins(siteData);
  const socialPreview = getSocialPreviewContent(siteData, socialTab);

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
                  {activePageSpeed
                    ? 'This tab focuses on detailed speed, stability, and responsiveness signals.'
                    : 'No detailed performance report was returned, so you are seeing crawl-based fallback metrics.'}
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
              {activePageSpeed
                ? 'You now get category scores, core metrics, deeper diagnostics, opportunities, and a resource summary for the selected device.'
                : 'Add your performance API key in `.env` to populate the deeper performance sections below.'}
            </p>
            {activePageSpeedError && (
              <div className="mt-4 inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-100 text-amber-800 text-sm">
                <AlertCircle className="w-4 h-4" />
                {deviceTab} performance data unavailable: {activePageSpeedError}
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
      ) : (
        <SectionCard title="Detailed Performance Data Unavailable" icon={AlertCircle}>
          <p className="text-gray-500 leading-relaxed">
            The deeper performance sections are empty because no detailed report was returned for this scan. Once your performance API key is configured in `.env`, this tab will populate with category scores, vitals, opportunities, diagnostics, and resource summary.
          </p>
        </SectionCard>
      )}
    </div>
  );
  const renderSeo = () => (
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

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <SectionCard title="Crawlability & Locale" icon={Globe}>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Canonical URL</p>
              <p className="text-sm text-gray-700 break-all">{siteData.social.canonical || 'Not set'}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Language</p>
              <p className="text-sm text-gray-700">{siteData.social.lang}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Charset</p>
              <p className="text-sm text-gray-700 break-words">{siteData.social.charset}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl">
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Robots Status</p>
              <p className="text-sm text-gray-700">
                {siteData.checks.hasRobots
                  ? siteData.checks.robotsValid
                    ? 'robots.txt found and looks valid'
                    : 'robots.txt found but may need review'
                  : 'robots.txt not found'}
              </p>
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

        <SectionCard title="Keywords & Links" icon={BarChart3}>
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-2xl">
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

            <div className="grid sm:grid-cols-2 gap-4">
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

            <div className="p-4 bg-gray-50 rounded-2xl">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] text-gray-400 uppercase font-bold">Sample External Links</p>
                <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                  {siteData.stats.externalLinks} total
                </span>
              </div>
              <div className="space-y-2">
                {siteData.stats.sampleLinks.length > 0 ? (
                  siteData.stats.sampleLinks.slice(0, 6).map((link) => (
                    <div key={link} className="bg-white p-2.5 rounded-xl border border-gray-100 text-[11px] text-gray-500 truncate flex items-center gap-3 group">
                      <div className="w-5 h-5 rounded-lg bg-gray-50 flex items-center justify-center">
                        <ExternalLink className="w-3 h-3 text-gray-300" />
                      </div>
                      <span className="truncate flex-1">{link}</span>
                      <a href={link} target="_blank" rel="noopener noreferrer">
                        <ChevronRight className="w-3 h-3 text-emerald-500" />
                      </a>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No external links detected.</p>
                )}
              </div>
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );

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
          <div className="grid sm:grid-cols-2 gap-4">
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
              <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Image Count</p>
              <p className="text-sm font-semibold text-gray-800">{siteData.stats.imageCount}</p>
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
                return (
                  <div key={`${link.url}-${index}`} className="bg-gray-50 p-4 rounded-2xl border border-gray-100 flex items-center justify-between gap-3">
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
                      <div className={cn('text-[10px] font-bold px-2 py-1 rounded-md flex items-center gap-1', link.status === 200 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700')}>
                        {link.status === 200 ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                        {link.status === 200 ? '200 OK' : link.status === 'Error' ? 'Failed' : link.status}
                      </div>
                      <a href={link.url} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg hover:bg-white text-gray-400 hover:text-emerald-600 transition-colors">
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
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

        <SectionCard title="Social Preview" icon={Image}>
          <div className="flex justify-between items-center gap-4 mb-4">
            <p className="text-sm text-gray-500">Preview how the page may look when shared.</p>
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
      <div className="flex flex-wrap justify-center gap-2 mb-8 sticky top-4 z-50">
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
    </motion.div>
  );
}
