import axios from 'axios';
import * as cheerio from 'cheerio';
import dns from 'node:dns/promises';
import { GoogleGenAI, Type } from '@google/genai';
import { XMLParser } from 'fast-xml-parser';
import type { SiteData } from '../src/types.ts';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';
const MAIN_TIMEOUT_MS = 15000;
const OPTIONAL_TIMEOUT_MS = 40000;
const LINK_TIMEOUT_MS = 50000;
const PERFORMANCE_TIMEOUT_MS = 500000;
const OPENPAGERANK_TIMEOUT_MS = 6000;
const PERFORMANCE_CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CONTENT_LENGTH = 5 * 1024 * 1024;
const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  trimValues: true,
});

type PerformanceStrategy = 'mobile' | 'desktop';
type PerformanceStrategyReport = NonNullable<SiteData['pageSpeed']['desktop']>;
type CachedPerformanceEntry = {
  expiresAt: number;
  data: PerformanceStrategyReport | null;
  error: string | null;
};

const performanceCache = new Map<string, CachedPerformanceEntry>();

type SitemapInfo = SiteData['sitemap'];
type AnalyzeSiteOptions = {
  includePerformance?: boolean;
  includeSeoSuggestions?: boolean;
};

function createEmptyPerformanceReport(): SiteData['pageSpeed'] {
  return {
    mobile: null,
    desktop: null,
    errors: {
      mobile: null,
      desktop: null,
    },
  };
}

function getPerformanceCacheKey(url: string, strategy: PerformanceStrategy) {
  return `${strategy}:${normalizeComparableUrl(url)}`;
}

function readCachedPerformance(url: string, strategy: PerformanceStrategy) {
  const cached = performanceCache.get(getPerformanceCacheKey(url, strategy));
  if (!cached) return null;
  if (cached.expiresAt <= Date.now()) {
    performanceCache.delete(getPerformanceCacheKey(url, strategy));
    return null;
  }
  return cached;
}

function writeCachedPerformance(url: string, strategy: PerformanceStrategy, data: PerformanceStrategyReport | null, error: string | null) {
  performanceCache.set(getPerformanceCacheKey(url, strategy), {
    expiresAt: Date.now() + PERFORMANCE_CACHE_TTL_MS,
    data,
    error,
  });
}

function asArray<T>(value: T | T[] | null | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function cleanText(value: string) {
  return value.replace(/\s+/g, ' ').trim();
}

function normalizeInputUrl(input: string) {
  const parsed = new URL(input.trim());
  parsed.hash = '';
  return parsed.toString();
}

function normalizeComparableUrl(input: string) {
  const parsed = new URL(input);
  parsed.hash = '';
  parsed.hostname = parsed.hostname.toLowerCase();
  if ((parsed.protocol === 'https:' && parsed.port === '443') || (parsed.protocol === 'http:' && parsed.port === '80')) {
    parsed.port = '';
  }
  if (parsed.pathname.length > 1 && parsed.pathname.endsWith('/')) {
    parsed.pathname = parsed.pathname.slice(0, -1);
  }
  return parsed.toString();
}

function toAbsoluteUrl(href: string, baseUrl: string) {
  try {
    const normalized = href.trim();
    if (!normalized || normalized.startsWith('#') || normalized.startsWith('mailto:') || normalized.startsWith('tel:') || normalized.startsWith('javascript:')) {
      return null;
    }
    const absolute = new URL(normalized, baseUrl);
    if (!['http:', 'https:'].includes(absolute.protocol)) return null;
    absolute.hash = '';
    return absolute.toString();
  } catch {
    return null;
  }
}

function readHeader(headers: Record<string, unknown>, name: string) {
  const direct = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(direct)) return direct.join(', ');
  return typeof direct === 'string' ? direct : '';
}

function normalizeAuthorityHostname(hostname: string) {
  return hostname.replace(/^www\./i, '').toLowerCase();
}

function getFinalUrl(response: any, fallback: string) {
  return response?.request?.res?.responseUrl || fallback;
}

function getCanonicalStatus(canonicalUrl: string, currentUrl: string): SiteData['indexing']['canonicalStatus'] {
  if (!canonicalUrl) return 'missing';

  try {
    const normalizedCanonical = normalizeComparableUrl(canonicalUrl);
    const normalizedCurrent = normalizeComparableUrl(currentUrl);
    const canonical = new URL(normalizedCanonical);
    const current = new URL(normalizedCurrent);

    if (canonical.hostname !== current.hostname) return 'cross-domain';
    if (normalizedCanonical === normalizedCurrent) return 'self';
    return 'different';
  } catch {
    return 'invalid';
  }
}

function extractSchemaTypes($: cheerio.CheerioAPI) {
  const types = new Set<string>();
  let totalItems = 0;

  const collectTypes = (value: unknown) => {
    if (!value) return;

    if (Array.isArray(value)) {
      value.forEach(collectTypes);
      return;
    }

    if (typeof value === 'object') {
      const record = value as Record<string, unknown>;
      if (record['@type']) {
        asArray(record['@type'] as string | string[]).forEach((type) => {
          if (typeof type === 'string' && type.trim()) {
            types.add(type.trim());
          }
        });
        totalItems += 1;
      }
      Object.values(record).forEach(collectTypes);
    }
  };

  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).contents().text().trim();
    if (!raw) return;

    try {
      collectTypes(JSON.parse(raw));
    } catch {
      // Ignore malformed schema blocks.
    }
  });

  return {
    schemaTypes: Array.from(types).slice(0, 12),
    schemaCount: totalItems,
  };
}

function parseSitemapXml(xml: string): Omit<SitemapInfo, 'detected' | 'url' | 'source'> | null {
  try {
    const parsed = xmlParser.parse(xml);
    const urlEntries = asArray(parsed?.urlset?.url)
      .map((item) => (typeof item?.loc === 'string' ? item.loc : typeof item === 'string' ? item : ''))
      .filter(Boolean);

    if (urlEntries.length > 0) {
      return {
        type: 'urlset',
        urlCount: urlEntries.length,
        nestedSitemaps: 0,
        sampleUrls: urlEntries.slice(0, 5),
      };
    }

    const sitemapEntries = asArray(parsed?.sitemapindex?.sitemap)
      .map((item) => (typeof item?.loc === 'string' ? item.loc : typeof item === 'string' ? item : ''))
      .filter(Boolean);

    if (sitemapEntries.length > 0) {
      return {
        type: 'sitemapindex',
        urlCount: 0,
        nestedSitemaps: sitemapEntries.length,
        sampleUrls: sitemapEntries.slice(0, 5),
      };
    }

    return {
      type: 'unknown',
      urlCount: 0,
      nestedSitemaps: 0,
      sampleUrls: [],
    };
  } catch {
    return null;
  }
}

function summarizeStatus(status: number | string) {
  if (typeof status !== 'number') return 'broken' as const;
  if (status >= 200 && status < 300) return 'ok' as const;
  if (status >= 300 && status < 400) return 'redirect' as const;
  return 'broken' as const;
}

function countByDomain(urls: string[]) {
  const counts = new Map<string, number>();

  urls.forEach((link) => {
    try {
      const hostname = new URL(link).hostname.replace(/^www\./, '').toLowerCase();
      counts.set(hostname, (counts.get(hostname) || 0) + 1);
    } catch {
      // Ignore invalid links.
    }
  });

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([domain, count]) => ({ domain, count }));
}

function isHostVariantApplicable(hostname: string) {
  return hostname.includes('.') && !/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) && hostname !== 'localhost';
}

function toggleWww(hostname: string) {
  return hostname.startsWith('www.') ? hostname.replace(/^www\./, '') : `www.${hostname}`;
}

function assetLooksMinified(url: string, extension: 'js' | 'css') {
  const normalized = url.toLowerCase();
  const pathname = (() => {
    try {
      return new URL(url).pathname.toLowerCase();
    } catch {
      return normalized;
    }
  })();
  return (
    normalized.includes(`.min.${extension}`) ||
    normalized.includes(`bundle.${extension}`) ||
    new RegExp(`[-_.][a-f0-9]{8,}\\.${extension}(\\?|$)`, 'i').test(normalized) ||
    new RegExp(`/assets/.+[-_.][a-z0-9_-]{6,}\\.${extension}$`, 'i').test(pathname)
  );
}

function hasReusableCaching(cacheControl: string, expiresHeader: string, etag: string) {
  const normalizedCache = cacheControl.toLowerCase();
  return (
    normalizedCache.includes('max-age=') ||
    normalizedCache.includes('immutable') ||
    normalizedCache.includes('public') ||
    Boolean(expiresHeader) ||
    Boolean(etag)
  );
}

async function fetchHeadersOnly(targetUrl: string, followRedirects = false) {
  try {
    const response = await axios.head(targetUrl, {
      timeout: OPTIONAL_TIMEOUT_MS,
      headers: { 'User-Agent': USER_AGENT },
      validateStatus: () => true,
      maxRedirects: followRedirects ? 5 : 0,
    });

    return {
      status: response.status,
      headers: response.headers as Record<string, unknown>,
      finalUrl: getFinalUrl(response, targetUrl),
    };
  } catch {
    return null;
  }
}

async function checkHttpToHttpsRedirect(currentUrl: string) {
  try {
    const parsed = new URL(currentUrl);
    if (parsed.protocol !== 'https:') return null;
    parsed.protocol = 'http:';

    const response = await axios.get(parsed.toString(), {
      timeout: OPTIONAL_TIMEOUT_MS,
      headers: { 'User-Agent': USER_AGENT },
      validateStatus: () => true,
      maxRedirects: 0,
    });

    const location = readHeader(response.headers as Record<string, unknown>, 'location');
    if (response.status >= 300 && response.status < 400) {
      return location.startsWith('https://');
    }
    return false;
  } catch {
    return null;
  }
}

async function checkHostRedirectAlignment(currentUrl: string) {
  try {
    const parsed = new URL(currentUrl);
    if (!isHostVariantApplicable(parsed.hostname)) return null;

    parsed.hostname = toggleWww(parsed.hostname);
    const response = await axios.get(parsed.toString(), {
      timeout: OPTIONAL_TIMEOUT_MS,
      headers: { 'User-Agent': USER_AGENT },
      validateStatus: () => true,
      maxRedirects: 5,
    });

    const finalVariantUrl = getFinalUrl(response, parsed.toString());
    return normalizeComparableUrl(finalVariantUrl) === normalizeComparableUrl(currentUrl);
  } catch {
    return null;
  }
}

async function fetchSitePreview(url: string) {
  try {
    const response = await axios.get('https://api.microlink.io', {
      timeout: 8000,
      params: {
        url,
        screenshot: true,
        filter: 'screenshot.url',
      },
    });

    return {
      screenshotUrl: response.data?.data?.screenshot?.url || '',
    };
  } catch {
    return {
      screenshotUrl: '',
    };
  }
}

async function fetchHostingInfo(hostname: string): Promise<SiteData['hosting']> {
  let ip = '';

  try {
    const lookup = await dns.lookup(hostname);
    ip = lookup.address;
  } catch {
    return {
      ip: '',
      city: '',
      region: '',
      country: '',
      countryCode: '',
      org: '',
      asn: '',
      asDomain: '',
    };
  }

  if (!process.env.IPINFO_TOKEN) {
    return {
      ip,
      city: '',
      region: '',
      country: '',
      countryCode: '',
      org: '',
      asn: '',
      asDomain: '',
    };
  }

  try {
    const response = await axios.get(`https://api.ipinfo.io/lite/${ip}`, {
      timeout: 6000,
      params: {
        token: process.env.IPINFO_TOKEN,
      },
    });

    const data = response.data || {};
    return {
      ip,
      city: typeof data.city === 'string' ? data.city : '',
      region: typeof data.region === 'string' ? data.region : '',
      country: typeof data.country === 'string' ? data.country : '',
      countryCode: typeof data.country_code === 'string' ? data.country_code : '',
      org: typeof data.as_name === 'string' ? data.as_name : '',
      asn: typeof data.asn === 'string' ? data.asn : '',
      asDomain: typeof data.as_domain === 'string' ? data.as_domain : '',
    };
  } catch {
    return {
      ip,
      city: '',
      region: '',
      country: '',
      countryCode: '',
      org: '',
      asn: '',
      asDomain: '',
    };
  }
}

async function fetchOpenPageRank(hostname: string): Promise<SiteData['authority']['openPageRank']> {
  const apiKey = process.env.OPENPAGERANK_API_KEY || '';
  const domain = normalizeAuthorityHostname(hostname);
  const attributionUrl = 'https://www.domcop.com/openpagerank/what-is-openpagerank';

  if (!apiKey) {
    return {
      configured: false,
      available: false,
      domain,
      pageRankInteger: null,
      pageRankDecimal: null,
      rank: null,
      lastUpdated: null,
      error: null,
      attributionUrl,
    };
  }

  try {
    const query = new URLSearchParams({ 'domains[0]': domain }).toString();
    const response = await axios.get(`https://openpagerank.com/api/v1.0/getPageRank?${query}`, {
      timeout: OPENPAGERANK_TIMEOUT_MS,
      headers: {
        'API-OPR': apiKey,
      },
    });

    const row = Array.isArray(response.data?.response) ? response.data.response[0] : null;
    const statusCode = typeof row?.status_code === 'number' ? row.status_code : null;
    const pageRankInteger = typeof row?.page_rank_integer === 'number' ? row.page_rank_integer : null;
    const pageRankDecimal = typeof row?.page_rank_decimal === 'number' ? row.page_rank_decimal : null;
    const rank = row?.rank == null || row.rank === '' ? null : Number(row.rank);
    const error = typeof row?.error === 'string' && row.error.trim() ? row.error.trim() : null;

    return {
      configured: true,
      available: statusCode === 200 && (pageRankInteger !== null || pageRankDecimal !== null || rank !== null),
      domain: typeof row?.domain === 'string' && row.domain ? row.domain : domain,
      pageRankInteger,
      pageRankDecimal,
      rank: Number.isFinite(rank) ? rank : null,
      lastUpdated: typeof response.data?.last_updated === 'string' ? response.data.last_updated : null,
      error,
      attributionUrl,
    };
  } catch (error: any) {
    return {
      configured: true,
      available: false,
      domain,
      pageRankInteger: null,
      pageRankDecimal: null,
      rank: null,
      lastUpdated: null,
      error: error?.response?.data?.error?.message || error?.message || 'OpenPageRank data could not be loaded.',
      attributionUrl,
    };
  }
}

async function maybeGenerateSeoSuggestions(title: string, metaDescription: string, h1s: string[], bodyText: string) {
  if (!process.env.GEMINI_API_KEY) {
    return { suggestedTitle: '', suggestedDescription: '' };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const model = ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Analyze this website content and suggest an optimal SEO meta title (30-60 chars) and meta description (120-160 chars).
Current Title: ${title}
Current Description: ${metaDescription}
H1s: ${h1s.join(', ')}
Body Snippet: ${bodyText.slice(0, 1000)}

Return the suggestions in JSON format with keys "title" and "description".`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
          },
          required: ['title', 'description'],
        },
      },
    });

    const result = await model;
    const parsed = JSON.parse(result.text);

    return {
      suggestedTitle: typeof parsed.title === 'string' ? parsed.title : '',
      suggestedDescription: typeof parsed.description === 'string' ? parsed.description : '',
    };
  } catch (error) {
    console.error('Gemini SEO Suggestion Error:', error);
    return { suggestedTitle: '', suggestedDescription: '' };
  }
}

async function fetchPerformanceReport(url: string, options: { strategies?: PerformanceStrategy[]; timeoutMs?: number } = {}) {
  const pageSpeedKey = process.env.PAGESPEED_API_KEY;
  const report = createEmptyPerformanceReport();

  if (!pageSpeedKey) return report;

  const strategies = Array.from(new Set<PerformanceStrategy>(options.strategies ?? ['mobile', 'desktop']));
  const categoriesParam = '&category=performance&category=accessibility&category=best-practices&category=seo';
  const timeoutMs = options.timeoutMs || PERFORMANCE_TIMEOUT_MS;
  const baseUrl = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';

  const getErrorMessage = (error: any) => {
    if (error?.code === 'ECONNABORTED') {
      return 'Detailed performance data was not returned in time for this scan.';
    }
    return error?.response?.data?.error?.message || error?.message || 'Unknown performance API error';
  };

  const fetchByStrategy = async (strategy: PerformanceStrategy) => {
    const cached = readCachedPerformance(url, strategy);
    if (cached) {
      if (cached.data) {
        report[strategy] = cached.data;
      }
      if (cached.error) {
        report.errors[strategy] = cached.error;
      }
      return null;
    }

    try {
      return await axios.get(`${baseUrl}?url=${encodeURIComponent(url)}&strategy=${strategy}&key=${pageSpeedKey}${categoriesParam}`, {
        timeout: timeoutMs,
      });
    } catch (error: any) {
      const message = getErrorMessage(error);
      report.errors[strategy] = message;
      writeCachedPerformance(url, strategy, null, message);
      console.error(`Performance ${strategy} Error:`, message);
      return null;
    }
  };

  const normalizeReport = (res: any) => {
    const lighthouse = res.data?.lighthouseResult;
    if (!lighthouse) return null;

    const categories = lighthouse.categories || {};
    const audits = lighthouse.audits || {};

    const vitals = {
      lcp: audits['largest-contentful-paint']?.displayValue || 'N/A',
      cls: audits['cumulative-layout-shift']?.displayValue || 'N/A',
      tbt: audits['total-blocking-time']?.displayValue || 'N/A',
      fcp: audits['first-contentful-paint']?.displayValue || 'N/A',
      speedIndex: audits['speed-index']?.displayValue || 'N/A',
    };

    const metrics = {
      interactive: audits.interactive?.displayValue || 'N/A',
      maxPotentialFid: audits['max-potential-fid']?.displayValue || 'N/A',
      totalByteWeight: audits['total-byte-weight']?.displayValue || 'N/A',
      domSize: audits['dom-size']?.displayValue || 'N/A',
      networkRequests: audits['network-requests']?.details?.items
        ? `${audits['network-requests'].details.items.length} requests`
        : audits['network-requests']?.displayValue || 'N/A',
      serverResponseTime: audits['server-response-time']?.displayValue || 'N/A',
    };

    const opportunities = Object.values(audits)
      .filter((audit: any) => audit && audit.details?.type === 'opportunity' && audit.score !== null && audit.score < 0.9)
      .map((audit: any) => ({
        title: audit.title,
        description: audit.description,
        score: audit.score,
        displayValue: audit.displayValue,
      }))
      .slice(0, 5);

    const diagnostics = Object.values(audits)
      .filter((audit: any) => audit && audit.score === null && audit.displayValue && !audit.details?.type)
      .map((audit: any) => ({
        title: audit.title,
        description: audit.description,
        displayValue: audit.displayValue,
      }))
      .slice(0, 5);

    const resourceSummary =
      audits['resource-summary']?.details?.items?.map((item: any) => ({
        label: item.label,
        requestCount: item.requestCount,
        size: item.transferSize,
      })) || [];

    return {
      performance: Math.round((categories.performance?.score || 0) * 100),
      accessibility: Math.round((categories.accessibility?.score || 0) * 100),
      bestPractices: Math.round((categories['best-practices']?.score || 0) * 100),
      seo: Math.round((categories.seo?.score || 0) * 100),
      vitals,
      metrics,
      opportunities,
      diagnostics,
      resourceSummary,
    };
  };

  const attachNormalizedReport = (strategy: PerformanceStrategy, res: any) => {
    const normalized = normalizeReport(res);
    if (normalized) {
      report[strategy] = normalized;
      report.errors[strategy] = null;
      writeCachedPerformance(url, strategy, normalized, null);
      return;
    }

    const fallbackMessage =
      res?.data?.error?.message ||
      res?.data?.lighthouseResult?.runtimeError?.message ||
      res?.data?.lighthouseResult?.runWarnings?.find?.((item: unknown) => typeof item === 'string') ||
      'Google PageSpeed did not return a detailed Lighthouse report for this page.';

    report.errors[strategy] = fallbackMessage;
    writeCachedPerformance(url, strategy, null, fallbackMessage);
    console.error(`Performance ${strategy} Error:`, fallbackMessage);
  };

  const responses = await Promise.all(
    strategies.map(async (strategy) => ({
      strategy,
      response: await fetchByStrategy(strategy),
    }))
  );

  responses.forEach(({ strategy, response }) => {
    if (response) attachNormalizedReport(strategy, response);
  });

  return report;
}

export async function fetchDeferredAuditData(input: {
  url: string;
  title: string;
  metaDescription: string;
  h1s: string[];
  bodyText?: string;
  performanceStrategy?: PerformanceStrategy | 'all';
  includePerformance?: boolean;
  includeSeoSuggestions?: boolean;
}) {
  const strategies: PerformanceStrategy[] =
    input.performanceStrategy === 'all' || !input.performanceStrategy ? ['mobile', 'desktop'] : [input.performanceStrategy];
  const [pageSpeed, seoSuggestions] = await Promise.all([
    input.includePerformance === false
      ? Promise.resolve(createEmptyPerformanceReport())
      : fetchPerformanceReport(input.url, { strategies, timeoutMs: PERFORMANCE_TIMEOUT_MS }),
    input.includeSeoSuggestions === false
      ? Promise.resolve({ suggestedTitle: '', suggestedDescription: '' })
      : maybeGenerateSeoSuggestions(input.title, input.metaDescription, input.h1s, input.bodyText || ''),
  ]);

  return {
    pageSpeed,
    seoQuality: {
      suggestedTitle: seoSuggestions.suggestedTitle,
      suggestedDescription: seoSuggestions.suggestedDescription,
    },
  };
}

export async function analyzeSite(url: string, options: AnalyzeSiteOptions = {}): Promise<SiteData> {
  const { includePerformance = true, includeSeoSuggestions = true } = options;
  const normalizedInputUrl = normalizeInputUrl(url);
  const pageFetchStart = Date.now();
  const response = await axios.get(normalizedInputUrl, {
    headers: { 'User-Agent': USER_AGENT },
    timeout: MAIN_TIMEOUT_MS,
    maxContentLength: MAX_CONTENT_LENGTH,
  });

  const finalUrl = getFinalUrl(response, normalizedInputUrl);
  const finalOrigin = new URL(finalUrl).origin;
  const html = response.data;
  const fetchDuration = Date.now() - pageFetchStart;
  const $ = cheerio.load(html);
  const headers = response.headers as Record<string, unknown>;
  const cacheControl = readHeader(headers, 'cache-control');
  const expiresHeader = readHeader(headers, 'expires');
  const etag = readHeader(headers, 'etag');
  const bodyText = cleanText($('body').text());

  const title = cleanText($('title').text());
  const metaDescription = cleanText($('meta[name="description"]').attr('content') || '');
  const h1s = $('h1')
    .map((_, el) => cleanText($(el).text()))
    .get()
    .filter(Boolean);
  const h2s = $('h2')
    .map((_, el) => cleanText($(el).text()))
    .get()
    .filter(Boolean);

  const ogTitle = cleanText($('meta[property="og:title"]').attr('content') || '');
  const ogImage = $('meta[property="og:image"]').attr('content') || '';
  const ogDescription = cleanText($('meta[property="og:description"]').attr('content') || '');
  const twitterCard = $('meta[name="twitter:card"]').attr('content') || '';
  const twitterTitle = cleanText($('meta[name="twitter:title"]').attr('content') || '');
  const twitterImage = $('meta[name="twitter:image"]').attr('content') || '';

  const canonicalRaw = $('link[rel="canonical"]').attr('href') || '';
  const canonical = canonicalRaw ? toAbsoluteUrl(canonicalRaw, finalUrl) || canonicalRaw : '';
  const faviconHref =
    $('link[rel="icon"]').first().attr('href') ||
    $('link[rel="shortcut icon"]').first().attr('href') ||
    '/favicon.ico';
  const faviconUrl = toAbsoluteUrl(faviconHref, finalUrl) || `${finalOrigin}/favicon.ico`;
  const lang = $('html').attr('lang') || 'Not specified';
  const charset =
    $('meta[charset]').attr('charset') ||
    $('meta[http-equiv="Content-Type"]').attr('content') ||
    'Not specified';
  const hasViewport = $('meta[name="viewport"]').length > 0;
  const hasFavicon = $('link[rel="icon"], link[rel="shortcut icon"]').length > 0;
  const hasManifest = $('link[rel="manifest"]').length > 0;
  const manifestUrl = hasManifest ? toAbsoluteUrl($('link[rel="manifest"]').attr('href') || '', finalUrl) || '' : '';
  const metaRobots = cleanText($('meta[name="robots"]').attr('content') || '');
  const xRobotsTag = cleanText(readHeader(headers, 'x-robots-tag'));
  const hreflang = $('link[rel="alternate"][hreflang]')
    .map((_, el) => ({
      lang: $(el).attr('hreflang') || '',
      href: toAbsoluteUrl($(el).attr('href') || '', finalUrl) || ($(el).attr('href') || ''),
    }))
    .get()
    .filter((item) => item.lang && item.href);
  const { schemaTypes, schemaCount } = extractSchemaTypes($);
  const performanceReportPromise = includePerformance ? fetchPerformanceReport(finalUrl) : Promise.resolve(createEmptyPerformanceReport());
  const seoSuggestionsPromise = includeSeoSuggestions
    ? maybeGenerateSeoSuggestions(title, metaDescription, h1s, bodyText)
    : Promise.resolve({ suggestedTitle: '', suggestedDescription: '' });
  const hostname = new URL(finalUrl).hostname;
  const [httpToHttpsRedirect, hostRedirectAligned, preview, hosting, openPageRank] = await Promise.all([
    checkHttpToHttpsRedirect(finalUrl),
    checkHostRedirectAlignment(finalUrl),
    fetchSitePreview(finalUrl),
    fetchHostingInfo(hostname),
    fetchOpenPageRank(hostname),
  ]);

  const robotsInfo = {
    exists: false,
    isValid: false,
    content: '',
    sitemaps: [] as string[],
  };

  try {
    const robotsResponse = await axios.get(`${finalOrigin}/robots.txt`, {
      timeout: OPTIONAL_TIMEOUT_MS,
      headers: { 'User-Agent': USER_AGENT },
      validateStatus: () => true,
    });

    if (robotsResponse.status === 200 && typeof robotsResponse.data === 'string') {
      robotsInfo.exists = true;
      robotsInfo.content = robotsResponse.data;
      robotsInfo.isValid = /User-agent:/i.test(robotsResponse.data);
      robotsInfo.sitemaps = robotsResponse.data
        .split(/\r?\n/)
        .map((line) => line.match(/^sitemap:\s*(.+)$/i)?.[1]?.trim() || '')
        .filter(Boolean)
        .map((candidate) => toAbsoluteUrl(candidate, finalUrl) || candidate);
    }
  } catch {
    // Ignore optional robots fetch errors.
  }

  let sitemap: SitemapInfo = {
    detected: false,
    url: '',
    source: 'missing',
    type: 'missing',
    urlCount: 0,
    nestedSitemaps: 0,
    sampleUrls: [],
  };

  const sitemapCandidates = Array.from(
    new Set([...(robotsInfo.sitemaps || []), `${finalOrigin}/sitemap.xml`].filter(Boolean))
  ).slice(0, 3);

  for (const candidate of sitemapCandidates) {
    try {
      const sitemapResponse = await axios.get(candidate, {
        timeout: OPTIONAL_TIMEOUT_MS,
        headers: { 'User-Agent': USER_AGENT },
        validateStatus: () => true,
      });

      if (sitemapResponse.status !== 200 || typeof sitemapResponse.data !== 'string') continue;

      const parsed = parseSitemapXml(sitemapResponse.data);
      if (!parsed) continue;

      sitemap = {
        detected: true,
        url: candidate,
        source: robotsInfo.sitemaps.includes(candidate) ? 'robots' : 'default',
        ...parsed,
      };
      break;
    } catch {
      // Try the next candidate.
    }
  }

  const seoSuggestions = await seoSuggestionsPromise;

  const htmlString = html.toLowerCase();
  const isHttps = finalUrl.startsWith('https://');
  const compression = readHeader(headers, 'content-encoding') || 'None';
  const server = readHeader(headers, 'server') || 'Unknown';
  const securityHeaders = {
    hsts: !!readHeader(headers, 'strict-transport-security'),
    csp: !!readHeader(headers, 'content-security-policy'),
    xFrameOptions: !!readHeader(headers, 'x-frame-options'),
    xContentTypeOptions: !!readHeader(headers, 'x-content-type-options'),
  };
  const cms = htmlString.includes('wp-content')
    ? 'WordPress'
    : htmlString.includes('shopify.com')
      ? 'Shopify'
      : htmlString.includes('squarespace.com')
        ? 'Squarespace'
        : htmlString.includes('wix.com')
          ? 'Wix'
          : 'Custom / Other';
  const analytics = {
    googleAnalytics: htmlString.includes('googletagmanager.com') || htmlString.includes('google-analytics.com'),
    facebookPixel: htmlString.includes('fbevents.js'),
    hotjar: htmlString.includes('static.hotjar.com'),
  };

  const images = $('img')
    .map((_, el) => ({
      src: $(el).attr('src') || '',
      alt: $(el).attr('alt') || '',
      width: $(el).attr('width') || '',
      height: $(el).attr('height') || '',
    }))
    .get();
  const imagesWithoutAlt = images.filter((img) => !img.alt.trim()).length;
  const imagesMissingDimensions = images.filter((img) => !img.width || !img.height).length;
  const modernImageFormats = images.filter((img) => /\.(avif|webp)(\?|$)/i.test(img.src)).length;
  const absoluteImageUrls = Array.from(new Set(images.map((img) => toAbsoluteUrl(img.src, finalUrl)).filter(Boolean))) as string[];

  const rawLinks = $('a')
    .map((_, el) => $(el).attr('href') || '')
    .get()
    .filter(Boolean);
  const absoluteLinks = Array.from(new Set(rawLinks.map((href) => toAbsoluteUrl(href, finalUrl)).filter(Boolean))) as string[];
  const currentHost = new URL(finalUrl).hostname;
  const internalAbsoluteLinks = absoluteLinks.filter((link) => new URL(link).hostname === currentHost);
  const externalAbsoluteLinks = absoluteLinks.filter((link) => new URL(link).hostname !== currentHost);
  const scriptAssetUrls = Array.from(
    new Set(
      $('script[src]')
        .map((_, el) => toAbsoluteUrl($(el).attr('src') || '', finalUrl))
        .get()
        .filter(Boolean)
    )
  ) as string[];
  const stylesheetUrls = Array.from(
    new Set(
      $("link[rel='stylesheet'][href]")
        .map((_, el) => toAbsoluteUrl($(el).attr('href') || '', finalUrl))
        .get()
        .filter(Boolean)
    )
  ) as string[];
  const externalScriptCount = scriptAssetUrls.filter((url) => new URL(url).hostname !== currentHost).length;
  const minifiedJsAssets = scriptAssetUrls.filter((url) => assetLooksMinified(url, 'js')).length;
  const minifiedCssAssets = stylesheetUrls.filter((url) => assetLooksMinified(url, 'css')).length;
  const unminifiedJsAssets = Math.max(0, scriptAssetUrls.length - minifiedJsAssets);
  const unminifiedCssAssets = Math.max(0, stylesheetUrls.length - minifiedCssAssets);

  const statusCache = new Map<string, Promise<number | string>>();
  const probeUrl = (targetUrl: string, followRedirects = false) => {
    const cacheKey = `${followRedirects ? 'follow' : 'nofollow'}:${targetUrl}`;
    if (!statusCache.has(cacheKey)) {
      statusCache.set(
        cacheKey,
        axios
          .get(targetUrl, {
            timeout: LINK_TIMEOUT_MS,
            headers: { 'User-Agent': USER_AGENT },
            validateStatus: () => true,
            maxRedirects: followRedirects ? 5 : 0,
          })
          .then((res) => res.status)
          .catch(() => 'Error')
      );
    }
    return statusCache.get(cacheKey)!;
  };

  const socialPlatforms = [
    { name: 'Facebook', pattern: /facebook\.com/i },
    { name: 'Twitter', pattern: /twitter\.com|x\.com/i },
    { name: 'Instagram', pattern: /instagram\.com/i },
    { name: 'LinkedIn', pattern: /linkedin\.com/i },
    { name: 'YouTube', pattern: /youtube\.com|youtu\.be/i },
    { name: 'TikTok', pattern: /tiktok\.com/i },
    { name: 'Pinterest', pattern: /pinterest\.com/i },
    { name: 'GitHub', pattern: /github\.com/i },
  ];

  const socialLinks = Array.from(
    new Map(
      externalAbsoluteLinks
        .map((link) => {
          const platform = socialPlatforms.find((item) => item.pattern.test(link));
          return platform ? [link, { platform: platform.name, url: link }] : null;
        })
        .filter(Boolean) as [string, { platform: string; url: string }][]
    ).values()
  );

  const socialLinksWithStatus = await Promise.all(
    socialLinks.slice(0, 10).map(async (link) => ({
      ...link,
      status: await probeUrl(link.url, true),
    }))
  );

  const sampledImageHeaders = await Promise.all(
    absoluteImageUrls.slice(0, 5).map((url) => fetchHeadersOnly(url, true))
  );
  const sampledImagesChecked = sampledImageHeaders.filter(Boolean).length;
  const sampledImagesWithCaching = sampledImageHeaders.filter((result) => {
    if (!result) return false;
    return hasReusableCaching(
      readHeader(result.headers, 'cache-control'),
      readHeader(result.headers, 'expires'),
      readHeader(result.headers, 'etag')
    );
  }).length;

  const linkHealthSamples = [
    ...internalAbsoluteLinks.slice(0, 4).map((url) => ({ url, type: 'internal' as const })),
    ...externalAbsoluteLinks.slice(0, 6).map((url) => ({ url, type: 'external' as const })),
  ];

  const checkedSamples = await Promise.all(
    linkHealthSamples.map(async (sample) => ({
      ...sample,
      status: await probeUrl(sample.url, false),
    }))
  );

  const linkHealth = checkedSamples.reduce<SiteData['linkHealth']>(
    (acc, sample) => {
      const summary = summarizeStatus(sample.status);
      const prefix = sample.type === 'internal' ? 'internal' : 'external';

      acc.samples.push(sample);
      acc[`${prefix}Checked`] += 1;
      if (summary === 'ok') acc[`${prefix}Ok`] += 1;
      if (summary === 'redirect') acc[`${prefix}Redirects`] += 1;
      if (summary === 'broken') acc[`${prefix}Broken`] += 1;

      return acc;
    },
    {
      internalChecked: 0,
      internalOk: 0,
      internalRedirects: 0,
      internalBroken: 0,
      externalChecked: 0,
      externalOk: 0,
      externalRedirects: 0,
      externalBroken: 0,
      samples: [],
    }
  );

  const scripts = $('script').length;
  const styles = $("link[rel='stylesheet']").length;
  const wordCount = bodyText ? bodyText.split(/\s+/).length : 0;
  const readingTimeMinutes = wordCount > 0 ? Math.max(1, Math.ceil(wordCount / 200)) : 0;
  const textHtmlRatio = html.length > 0 ? Number(((bodyText.length / html.length) * 100).toFixed(1)) : 0;
  const stopWords = new Set(['this', 'that', 'with', 'from', 'your', 'have', 'more', 'about', 'will', 'their', 'there', 'they', 'what', 'which']);
  const words = bodyText.toLowerCase().match(/\b[a-z]{4,}\b/g) || [];
  const wordFreq: Record<string, number> = {};
  words.forEach((word) => {
    if (!stopWords.has(word)) {
      wordFreq[word] = (wordFreq[word] || 0) + 1;
    }
  });
  const topKeywords = Object.entries(wordFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word, count]) => ({ word, count }));

  const performanceReport = await performanceReportPromise;
  const xRobotsCombined = `${metaRobots} ${xRobotsTag}`.toLowerCase();
  const isIndexable = !xRobotsCombined.includes('noindex');
  const externalDomainCounts = countByDomain(externalAbsoluteLinks);

  return {
    url: finalUrl,
    title,
    metaDescription,
    headings: { h1s, h2s },
    social: {
      ogTitle,
      ogImage,
      ogDescription,
      twitterCard,
      twitterTitle,
      twitterImage,
      canonical,
      lang,
      charset,
      faviconUrl,
    },
    preview,
    hosting,
    authority: {
      openPageRank,
    },
    indexing: {
      metaRobots,
      xRobotsTag,
      isIndexable,
      canonicalStatus: getCanonicalStatus(canonical, finalUrl),
      hreflang,
      schemaTypes,
      schemaCount,
      hasManifest,
      manifestUrl,
    },
    sitemap,
    seoQuality: {
      titleLength: title.length,
      descriptionLength: metaDescription.length,
      isTitleOptimal: title.length >= 30 && title.length <= 60,
      isDescriptionOptimal: metaDescription.length >= 120 && metaDescription.length <= 160,
      hasH1: h1s.length > 0,
      hasMultipleH1: h1s.length > 1,
      suggestedTitle: seoSuggestions.suggestedTitle,
      suggestedDescription: seoSuggestions.suggestedDescription,
    },
    checks: {
      hasViewport,
      hasFavicon,
      hasRobots: robotsInfo.exists,
      hasSitemap: sitemap.detected,
      isHttps,
      compression,
      server,
      cacheControl,
      expiresHeader,
      etag,
      httpToHttpsRedirect,
      hostRedirectAligned,
      securityHeaders,
      cms,
      analytics,
      robotsValid: robotsInfo.isValid,
      robotsContent: robotsInfo.content,
    },
    socialLinks: socialLinksWithStatus,
    pageSpeed: performanceReport,
    linkHealth,
    stats: {
      responseTime: fetchDuration,
      pageSize: Buffer.byteLength(html, 'utf8'),
      wordCount,
      readingTimeMinutes,
      textHtmlRatio,
      topKeywords,
      imageCount: images.length,
      imagesWithoutAlt,
      imagesMissingDimensions,
      modernImageFormats,
      linkCount: absoluteLinks.length,
      internalLinks: internalAbsoluteLinks.length,
      externalLinks: externalAbsoluteLinks.length,
      distinctExternalDomains: new Set(externalAbsoluteLinks.map((link) => new URL(link).hostname.replace(/^www\./, '').toLowerCase())).size,
      externalDomains: externalDomainCounts,
      sampleLinks: externalAbsoluteLinks.slice(0, 10),
      scriptCount: scripts,
      styleCount: styles,
      externalScriptCount,
      minifiedJsAssets,
      unminifiedJsAssets,
      minifiedCssAssets,
      unminifiedCssAssets,
      sampledImagesChecked,
      sampledImagesWithCaching,
    },
  };
}
