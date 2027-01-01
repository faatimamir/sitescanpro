import React, { useState } from 'react';
import { AlertCircle, ArrowRight, ExternalLink, Globe, Loader2, Search, ShieldCheck, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import SponsoredAdBlock from './SponsoredAdBlock.tsx';
import { createAnalyticsId, getAnalyticsHostname, trackProductEvent } from './analytics.ts';
import type { SiteData, TabType } from './types.ts';
import AgenticAudit from './AgenticAudit.tsx';
import { supabase } from './lib/supabase';
export type { SiteData, TabType } from './types.ts';

const AuditResults = React.lazy(() => import('./AuditResults.tsx'));
type DeferredStrategy = 'desktop' | 'mobile';
type DeferredEnrichmentResponse = {
  error?: string;
  pageSpeed?: SiteData['pageSpeed'];
  seoQuality?: Pick<SiteData['seoQuality'], 'suggestedTitle' | 'suggestedDescription'>;
};
type DeferredRequestOptions = {
  includePerformance: boolean;
  includeSeoSuggestions: boolean;
};

const auditAreas = [
  {
    title: 'Full technical SEO scan',
    description:
      'Check canonicals, robots.txt, XML sitemap, crawlability, schema markup, and Google indexing signals without needing enterprise SEO software.',
  },
  {
    title: 'Performance and Core Web Vitals',
    description:
      'Review page speed, Core Web Vitals, LCP, server response time, requests, page weight, and the biggest performance fixes first.',
  },
  {
    title: 'Metadata and Google indexing',
    description:
      'Audit titles, meta descriptions, headings, social tags, language setup, image alt text, and on-page structure in plain English.',
  },
  {
    title: 'Broken links and website health',
    description:
      'Spot broken links, redirects, HTTPS issues, security header gaps, and other website health problems that make small sites look unfinished.',
  },
];

const audienceCards = [
  {
    title: 'For marketers',
    description: 'Identify SEO gaps, metadata issues, and crawlability problems without needing a developer.',
  },
  {
    title: 'For founders',
    description: 'See what is hurting trust, rankings, or conversions before you spend more money on bigger SEO tools.',
  },
  {
    title: 'For developers',
    description: 'Analyze Core Web Vitals, LCP, blocking time, delivery issues, and front-end resource quality for faster performance.',
  },
];

const faqItems = [
  {
    question: 'What does SiteScanPro check?',
    answer:
      'SiteScanPro scans technical SEO, indexing signals, performance, metadata, headings, link health, social share setup, and several on-page technical issues.',
  },
  {
    question: 'Who is this website audit tool for?',
    answer:
      'It is useful for marketers, founders, SEO specialists, developers, and small teams who want a quick website health report without digging through multiple tools.',
  },
  {
    question: 'Can SiteScanPro help with traffic growth?',
    answer:
      'It helps by revealing issues that can block indexing, weaken titles and descriptions, slow pages down, or damage user experience. Fixing those basics supports stronger organic visibility.',
  },
  {
    question: 'Does SiteScanPro only test speed?',
    answer:
      'No. It also reviews crawlability, metadata, security basics, share previews, link quality, and overall technical website health.',
  },
  {
    question: 'Is SiteScanPro a free alternative to bulky SEO crawlers?',
    answer:
      'For quick technical SEO scans, yes. It is a lightweight web-based alternative when you want fast checks for crawlability, indexing, broken links, and page speed without running a full desktop crawl.',
  },
];

const landingPages = [
  {
    title: 'Website Audit Tool for Small Sites',
    href: '/website-audit-tool/',
    description: 'A simpler landing page for website health, technical SEO, metadata, broken links, and performance checks on small websites.',
  },
  {
    title: 'Technical SEO Checker for Small Websites',
    href: '/technical-seo-checker/',
    description: 'Focused on crawlability, indexability, canonicals, sitemap, schema, and on-page technical SEO basics for smaller teams.',
  },
  {
    title: 'Broken Link Checker for Website Owners',
    href: '/broken-link-checker/',
    description: 'Focused on internal links, external links, redirects, restricted responses, and link trust issues in plain English.',
  },
  {
    title: 'Website Performance Audit for Small Teams',
    href: '/website-performance-audit/',
    description: 'Focused on speed, Core Web Vitals, resource weight, server response, and performance opportunities without overwhelming dashboards.',
  },
];

const resourcePages = [
  {
    title: 'Free AI Crawler Checker: GPTBot, ClaudeBot, and PerplexityBot',
    href: '/ai-crawler-checker/',
    description: 'Check how robots.txt rules apply to AI crawlers and search bots for a specific page URL.',
  },
  {
    title: 'Website Audit Cost Calculator (2026)',
    href: '/resources/website-audit-cost-calculator/',
    description: 'A free calculator for estimating website audit hours and pricing by region, site size, audit depth, platform, and hourly rate.',
  },
  {
    title: 'Search Console Generative AI Performance Report: What It Shows',
    href: '/resources/search-console-generative-ai-performance-report/',
    description: 'A timely guide to the new AI Overview, AI Mode, and Discover impression reports in Google Search Console.',
  },
  {
    title: "How to Optimize for Generative AI Search: Google's 2026 Guide",
    href: '/resources/optimize-for-generative-ai-search/',
    description: 'Google-backed guidance on AI search visibility, useful content, query fan-out, AEO, GEO, llms.txt, and technical SEO.',
  },
  {
    title: "Googlebot's 2MB Crawl Limit: Does Your HTML Get Cut Off?",
    href: '/resources/googlebot-2mb-crawl-limit/',
    description: 'A practical guide to Googlebot byte limits, oversized HTML, rendering, metadata placement, and crawl-safe pages.',
  },
  {
    title: 'AI Overviews Reduced My CTR: What To Fix in 2026',
    href: '/resources/ai-overviews-ctr-drop-2026/',
    description: 'A practical 2026 playbook for high-impression pages that lost clicks after AI Overviews and richer search answers.',
  },
  {
    title: 'Topical Authority in 2026: Build Clusters That Actually Rank',
    href: '/resources/topical-authority-clusters-2026/',
    description: 'A practical framework for building topic clusters and internal paths that grow traffic and page depth.',
  },
  {
    title: 'INP Optimization Playbook (2026): Improve Interaction Speed',
    href: '/resources/core-web-vitals-inp-playbook-2026/',
    description: 'A clear INP optimization guide for interaction lag, long tasks, and third-party script pressure.',
  },
  {
    title: 'Ad Revenue Calculator: Estimate Website Earnings',
    href: '/resources/ad-revenue-calculator/',
    description: 'An interactive calculator for estimating monthly and yearly website ad revenue from visitors, pages per visit, fill rate, and CPM.',
  },
  {
    title: 'Traffic Needed Calculator for Website Ad Revenue',
    href: '/resources/traffic-needed-calculator/',
    description: 'An interactive calculator that works backward from a monthly revenue goal to estimate needed visitors and pageviews.',
  },
  {
    title: 'Why Your Website Ads Are Not Earning Money',
    href: '/resources/why-website-ads-are-not-earning/',
    description: 'A practical ad-revenue guide for diagnosing low earnings, weak traffic quality, country mix, speed, engagement, and placement issues.',
  },
  {
    title: 'How to Monetize a Website With Low Traffic',
    href: '/resources/how-to-monetize-website-with-low-traffic/',
    description: 'A reader-friendly monetization guide for small sites that need better content, ads, internal paths, and technical quality.',
  },
  {
    title: 'How Much Traffic Do You Need for Adsterra?',
    href: '/resources/how-much-traffic-for-adsterra/',
    description: 'A realistic Adsterra guide explaining why country mix, engagement, niche, ad formats, and page quality matter more than raw visits.',
  },
  {
    title: 'How to Increase Website Ad Revenue Without Ruining UX',
    href: '/resources/how-to-increase-website-ad-revenue/',
    description: 'A practical guide to increasing ad revenue with stronger pages, better internal links, faster loading, and careful ad placement.',
  },
  {
    title: 'SEO Checklist Before Monetizing a Website With Ads',
    href: '/resources/seo-checklist-before-monetizing-website/',
    description: 'A pre-monetization SEO checklist for indexing, metadata, speed, mobile UX, internal links, content quality, and ad readiness.',
  },
  {
    title: 'How to Get Organic Traffic for a New Website',
    href: '/resources/how-to-get-organic-traffic-new-website/',
    description: 'A practical organic traffic plan for new sites using technical SEO, long-tail questions, topic clusters, and Search Console updates.',
  },
  {
    title: 'Google Search Console Shows Impressions But No Clicks',
    href: '/resources/search-console-impressions-no-clicks/',
    description: 'A practical guide for turning impression-heavy, zero-click pages into better snippets, stronger pages, and technical audit priorities.',
  },
  {
    title: 'Technical SEO Audit for Small Business Websites',
    href: '/resources/technical-seo-audit-for-small-business/',
    description: 'A small-business audit workflow for indexing, metadata, speed, broken links, schema, trust signals, and lead conversion.',
  },
  {
    title: 'Real Website Audit PDF Example',
    href: '/resources/website-audit-report-example/',
    description: 'See pages from a real SiteScan Pro PDF with scores, findings, and performance recommendations.',
  },
  {
    title: 'Local Business Website Audit: SEO, Speed, and Trust Checks',
    href: '/resources/local-business-website-audit/',
    description: 'A local-business audit checklist for service pages, contact paths, mobile speed, technical SEO, and trust signals.',
  },
  {
    title: 'Technical SEO Audit Cost for Small Business Websites',
    href: '/resources/technical-seo-audit-cost-small-business/',
    description: 'A high-value research guide for readers comparing audit pricing before using a free scan or hiring anyone.',
  },
  {
    title: 'Why an Old Website Stops Getting Traffic and What to Check First',
    href: '/resources/old-website-stops-getting-traffic/',
    description: 'A practical traffic-recovery guide for older sites dealing with stale content, indexing drift, redirects, and heavier templates.',
  },
  {
    title: 'Best Free Website Audit Tools for Small Websites (2026)',
    href: '/resources/best-free-website-audit-tools/',
    description: 'A practical comparison guide for choosing a free audit tool, crawler, Google tool, or speed checker without guessing.',
  },
  {
    title: 'Free Website Health Checker: What to Look For Before You Trust One',
    href: '/resources/free-website-health-checker/',
    description: 'A practical guide to what a real website health checker should test before you trust the score.',
  },
  {
    title: 'Free Website SEO Checker: What It Should Actually Test',
    href: '/resources/free-website-seo-checker/',
    description: 'A simple guide to what a free website SEO checker should really cover beyond a single score.',
  },
  {
    title: 'Technical SEO Audit Tool for Beginners: What to Check First',
    href: '/resources/technical-seo-audit-tool-beginners/',
    description: 'A beginner-friendly guide to reading technical SEO checks in the right order without getting overwhelmed.',
  },
  {
    title: 'Website Audit Tools for Small Business Websites: What Matters Most',
    href: '/resources/website-audit-tool-small-business/',
    description: 'A small-business guide to choosing an audit tool that is actually useful before paying for bigger SEO software.',
  },
  {
    title: 'How to Show Up in Google AI Overviews and AI Mode in 2026',
    href: '/resources/google-ai-overviews-ai-mode-2026/',
    description: 'A timely guide based on official Google AI search guidance for AI Overviews, AI Mode, indexing, and snippets.',
  },
  {
    title: "How to Use Google Search Console's AI-Powered Configuration in 2026",
    href: '/resources/search-console-ai-powered-configuration-2026/',
    description: 'A practical guide to using Google Search Console AI prompts to find visibility opportunities faster.',
  },
  {
    title: 'How to Use Google Trends in 2026 to Find Content Ideas',
    href: '/resources/google-trends-content-ideas-2026/',
    description: 'A content strategy guide for finding rising topics early and turning trends into useful landing pages or blog posts.',
  },
  {
    title: 'Earn With Smartlinks Without a Website (Beginner Guide)',
    href: '/resources/smartlinks-without-website/',
    description: 'A beginner guide to earning with smartlinks, including how to share sponsored links in social bios without a website.',
  },
  {
    title: 'How to Get Your Website Seen on Google in 2026',
    href: '/resources/how-to-get-seen-on-google-2026/',
    description: 'A March 18, 2026 guide based on official Google Search Central advice for indexing, internal links, Search Console, and AI search visibility.',
  },
  {
    title: 'Technical SEO Checklist for Small Websites',
    href: '/resources/technical-seo-checklist/',
    description: 'A practical checklist for canonicals, robots, sitemap, metadata, indexing, and structured data basics.',
  },
  {
    title: 'How to Get a Website Indexed on Google',
    href: '/resources/get-indexed-on-google/',
    description: 'A simple guide for getting a new site discovered, crawled, and indexed more reliably.',
  },
  {
    title: 'Website Audit Checklist for Small Business Sites',
    href: '/resources/website-audit-checklist-small-business/',
    description: 'A practical checklist for small business sites that need quick wins in SEO, speed, trust, and visibility.',
  },
  {
    title: 'How to Find and Fix Broken Links',
    href: '/resources/fix-broken-links/',
    description: 'A plain-English guide to prioritizing broken links, redirects, and restricted social URLs.',
  },
  {
    title: 'How to Choose a Website Audit Tool',
    href: '/resources/how-to-choose-a-website-audit-tool/',
    description: 'A buyer-friendly guide to choosing a website audit tool without getting lost in enterprise-level features.',
  },
  {
    title: 'Why Sitemap.xml Matters for Small Websites',
    href: '/resources/why-sitemap-matters/',
    description: 'A beginner-friendly guide to sitemap basics, discovery, and common submission mistakes.',
  },
  {
    title: 'How to Improve Core Web Vitals',
    href: '/resources/improve-core-web-vitals/',
    description: 'A simple guide to LCP, CLS, blocking time, page weight, and where performance wins usually come from.',
  },
  {
    title: 'How to Fix a Slow Website',
    href: '/resources/how-to-fix-slow-website/',
    description: 'Practical steps for finding heavy pages, reducing requests, and improving page speed without guesswork.',
  },
  {
    title: 'SEO Resources Hub',
    href: '/resources/',
    description: 'A growing section of website audit, technical SEO, broken-link, and performance guides.',
  },
];

const latestResourceHighlights = [
  {
    title: 'Website Audit Cost Calculator (2026)',
    href: '/resources/website-audit-cost-calculator/',
    dateLabel: 'June 20, 2026',
    category: 'Calculator',
    description: 'Estimate the cost and workload of a professional website audit in USD, GBP, CAD, or AUD.',
  },
  {
    title: 'Search Console Generative AI Performance Report: What It Shows',
    href: '/resources/search-console-generative-ai-performance-report/',
    dateLabel: 'June 20, 2026',
    category: 'Search Console',
    description: 'How to read the new dedicated visibility reports for AI Overviews, AI Mode, and generative AI in Discover.',
  },
  {
    title: "How to Optimize for Generative AI Search: Google's 2026 Guide",
    href: '/resources/optimize-for-generative-ai-search/',
    dateLabel: 'June 20, 2026',
    category: 'AI Search',
    description: 'What Google recommends for useful content, query fan-out, crawlability, AEO, GEO, and AI search myths.',
  },
  {
    title: "Googlebot's 2MB Crawl Limit: Does Your HTML Get Cut Off?",
    href: '/resources/googlebot-2mb-crawl-limit/',
    dateLabel: 'June 20, 2026',
    category: 'Technical SEO',
    description: 'What Googlebot fetches, what it ignores after the byte cutoff, and how to keep critical content visible.',
  },
  {
    title: 'AI Overviews Reduced My CTR: What To Fix in 2026',
    href: '/resources/ai-overviews-ctr-drop-2026/',
    dateLabel: 'July 5, 2026',
    category: 'AI Search',
    description: 'What to fix when impressions stay high but CTR drops in AI-heavy search results.',
  },
  {
    title: 'Topical Authority in 2026: Build Clusters That Actually Rank',
    href: '/resources/topical-authority-clusters-2026/',
    dateLabel: 'July 5, 2026',
    category: 'SEO Strategy',
    description: 'A practical cluster model for small sites that need sustainable growth and better session depth.',
  },
  {
    title: 'INP Optimization Playbook (2026): Improve Interaction Speed',
    href: '/resources/core-web-vitals-inp-playbook-2026/',
    dateLabel: 'July 5, 2026',
    category: 'Core Web Vitals',
    description: 'How to prioritize INP fixes for sluggish interactions and heavy third-party scripts.',
  },
  {
    title: 'Ad Revenue Calculator: Estimate Website Earnings',
    href: '/resources/ad-revenue-calculator/',
    dateLabel: 'June 16, 2026',
    category: 'Calculator',
    description: 'An interactive calculator that helps publishers estimate ad earnings from traffic, CPM, fill rate, and engagement.',
  },
  {
    title: 'Traffic Needed Calculator for Website Ad Revenue',
    href: '/resources/traffic-needed-calculator/',
    dateLabel: 'June 16, 2026',
    category: 'Calculator',
    description: 'A goal-based calculator for estimating the traffic needed to reach a target ad revenue amount.',
  },
  {
    title: 'Why Your Website Ads Are Not Earning Money',
    href: '/resources/why-website-ads-are-not-earning/',
    dateLabel: 'June 16, 2026',
    category: 'Ad Revenue',
    description: 'A practical guide for diagnosing low ad earnings and fixing the traffic, speed, content, and placement issues behind them.',
  },
  {
    title: 'How to Monetize a Website With Low Traffic',
    href: '/resources/how-to-monetize-website-with-low-traffic/',
    dateLabel: 'June 16, 2026',
    category: 'Monetization',
    description: 'A useful guide for earning from a small site without ruining readability or trust.',
  },
  {
    title: 'How Much Traffic Do You Need for Adsterra?',
    href: '/resources/how-much-traffic-for-adsterra/',
    dateLabel: 'June 16, 2026',
    category: 'Adsterra',
    description: 'A realistic guide to traffic volume, country mix, engagement, ad formats, and page quality.',
  },
  {
    title: 'How to Increase Website Ad Revenue Without Ruining UX',
    href: '/resources/how-to-increase-website-ad-revenue/',
    dateLabel: 'June 16, 2026',
    category: 'Ad Revenue',
    description: 'A practical guide to improving ad revenue with better pages, speed, engagement, internal links, and placement.',
  },
  {
    title: 'SEO Checklist Before Monetizing a Website With Ads',
    href: '/resources/seo-checklist-before-monetizing-website/',
    dateLabel: 'June 16, 2026',
    category: 'SEO Checklist',
    description: 'A pre-monetization checklist for fixing indexing, metadata, speed, content quality, and internal links.',
  },
  {
    title: 'How to Get Organic Traffic for a New Website',
    href: '/resources/how-to-get-organic-traffic-new-website/',
    dateLabel: 'June 16, 2026',
    category: 'SEO Growth',
    description: 'A practical plan for new sites using long-tail keywords, technical SEO, topic clusters, and Search Console feedback.',
  },
  {
    title: 'Google Search Console Shows Impressions But No Clicks',
    href: '/resources/search-console-impressions-no-clicks/',
    dateLabel: 'June 16, 2026',
    category: 'Search Console',
    description: 'A conversion-focused guide for pages that Google shows but users do not click yet.',
  },
  {
    title: 'Technical SEO Audit for Small Business Websites',
    href: '/resources/technical-seo-audit-for-small-business/',
    dateLabel: 'June 16, 2026',
    category: 'Small Business SEO',
    description: 'A practical audit workflow for small business websites that need more trust and better lead paths.',
  },
  {
    title: 'Real Website Audit PDF Example',
    href: '/resources/website-audit-report-example/',
    dateLabel: 'September 30, 2026',
    category: 'Audit Reports',
    description: 'Screenshots from a real PDF audit with scores, findings, and clear next steps.',
  },
  {
    title: 'Local Business Website Audit: SEO, Speed, and Trust Checks',
    href: '/resources/local-business-website-audit/',
    dateLabel: 'June 16, 2026',
    category: 'Local SEO',
    description: 'A local-business checklist for SEO, speed, contact paths, trust, and technical issues that affect leads.',
  },
  {
    title: 'Technical SEO Audit Cost for Small Business Websites',
    href: '/resources/technical-seo-audit-cost-small-business/',
    dateLabel: 'June 16, 2026',
    category: 'Buying Guide',
    description: 'A high-value research guide for readers comparing audit pricing before using a free scan or hiring anyone.',
  },
  {
    title: 'Why an Old Website Stops Getting Traffic and What to Check First',
    href: '/resources/old-website-stops-getting-traffic/',
    dateLabel: 'April 10, 2026',
    category: 'Traffic Recovery',
    description: 'A broad guide for older or legacy websites that lose traffic because of outdated content, indexing problems, redirect debt, or slow templates.',
  },
  {
    title: 'Earn With Smartlinks Without a Website (Beginner Guide)',
    href: '/resources/smartlinks-without-website/',
    dateLabel: 'April 2, 2026',
    category: 'Monetization',
    description: 'A beginner-friendly guide to using a smartlink in social bios and resource lists without needing a full website.',
  },
  {
    title: 'Best Free Website Audit Tools for Small Websites (2026)',
    href: '/resources/best-free-website-audit-tools/',
    dateLabel: 'March 31, 2026',
    category: 'Comparison',
    description: 'A practical comparison page built to target search intent around free website audit tools and related alternatives.',
  },
  {
    title: 'Free Website Health Checker: What to Look For Before You Trust One',
    href: '/resources/free-website-health-checker/',
    dateLabel: 'March 31, 2026',
    category: 'Website Health',
    description: 'A stronger search-intent guide for people looking for a free website health checker that is actually useful.',
  },
  {
    title: 'Free Website SEO Checker: What It Should Actually Test',
    href: '/resources/free-website-seo-checker/',
    dateLabel: 'March 31, 2026',
    category: 'SEO Checker',
    description: 'A clean search-intent page for people looking for a free website SEO checker without enterprise complexity.',
  },
  {
    title: 'Technical SEO Audit Tool for Beginners: What to Check First',
    href: '/resources/technical-seo-audit-tool-beginners/',
    dateLabel: 'March 31, 2026',
    category: 'Beginner SEO',
    description: 'A simple, readable guide for people searching technical SEO audit tool queries without wanting advanced jargon first.',
  },
  {
    title: 'How to Show Up in Google AI Overviews and AI Mode in 2026',
    href: '/resources/google-ai-overviews-ai-mode-2026/',
    dateLabel: 'March 31, 2026',
    category: 'AI Search',
    description: 'A timely guide to AI Overviews, AI Mode, snippets, and the SEO basics that still drive visibility.',
  },
  {
    title: "How to Use Google Search Console's AI-Powered Configuration in 2026",
    href: '/resources/search-console-ai-powered-configuration-2026/',
    dateLabel: 'March 31, 2026',
    category: 'Search Console',
    description: 'A practical walkthrough for using Google’s AI-powered Search Console workflow to spot opportunities faster.',
  },
  {
    title: 'How to Use Google Trends in 2026 to Find Content Ideas',
    href: '/resources/google-trends-content-ideas-2026/',
    dateLabel: 'March 31, 2026',
    category: 'Content Strategy',
    description: 'A fresh content-planning guide for finding rising topics early and turning trend data into pages that attract users.',
  },
];

const scanWaitTips = [
  {
    title: 'Visibility starts with indexability',
    description: 'Make sure important pages are crawlable, internally linked, and not blocked by weak canonical or noindex setup.',
    href: '/resources/get-indexed-on-google/',
    cta: 'Check more',
  },
  {
    title: 'Sitemaps help discovery',
    description: 'A clean sitemap and solid internal links help Google find important URLs faster, especially on small sites.',
    href: '/resources/why-sitemap-matters/',
    cta: 'Read sitemap guide',
  },
  {
    title: 'Technical SEO basics compound',
    description: 'Small fixes like headings, metadata, canonicals, and security headers often improve trust and visibility together.',
    href: '/resources/technical-seo-checklist/',
    cta: 'Open checklist',
  },
];

export default function App() {
  const [url, setUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLoadingEnrichment, setIsLoadingEnrichment] = useState(false);
  const [waitTipIndex, setWaitTipIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [siteData, setSiteData] = useState<SiteData | null>(null);
  const [scanId, setScanId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [socialTab, setSocialTab] = useState<'og' | 'twitter'>('og');
  const [deviceTab, setDeviceTab] = useState<'desktop' | 'mobile'>('desktop');
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const enrichmentAbortRef = React.useRef<AbortController | null>(null);
  const latestAnalyzeRequestRef = React.useRef(0);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const presetUrl = params.get('url');
    if (presetUrl) {
      setUrl(presetUrl);
    }
  }, []);

  React.useEffect(() => {
    return () => {
      enrichmentAbortRef.current?.abort();
    };
  }, []);

  React.useEffect(() => {
    if (!isAnalyzing) {
      setWaitTipIndex(0);
      return;
    }

    const intervalId = window.setInterval(() => {
      setWaitTipIndex((current) => (current + 1) % scanWaitTips.length);
    }, 3500);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isAnalyzing]);

  const calculateScore = (data: SiteData) => {
    if (data.pageSpeed.desktop) return data.pageSpeed.desktop.performance;

    let score = 100;
    if (data.stats.responseTime > 1000) score -= 15;
    else if (data.stats.responseTime > 500) score -= 5;
    if (data.stats.pageSize > 2 * 1024 * 1024) score -= 15;
    else if (data.stats.pageSize > 1024 * 1024) score -= 5;
    if (!data.checks.isHttps) score -= 20;
    if (!data.title) score -= 10;
    if (!data.metaDescription) score -= 10;
    if (data.headings.h1s.length !== 1) score -= 5;
    if (data.stats.imagesWithoutAlt > 0) score -= 5;
    return Math.max(0, score);
  };

  const calculateMobileScore = (data: SiteData) => {
    if (data.pageSpeed.mobile) return data.pageSpeed.mobile.performance;

    let score = calculateScore(data);
    if (!data.checks.hasViewport) score -= 30;
    if (data.stats.pageSize > 1024 * 1024) score -= 10;
    return Math.max(0, score);
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-emerald-600';
    if (score >= 70) return 'text-amber-600';
    return 'text-red-600';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return 'Excellent';
    if (score >= 70) return 'Good';
    if (score >= 50) return 'Needs Work';
    return 'Poor';
  };

  const getFriendlyApiError = (status: number, bodyText: string, parsedBody?: { error?: string } | null) => {
    if (parsedBody?.error) return parsedBody.error;

    if (status === 404 && bodyText.includes('NOT_FOUND')) {
      return 'The deployed API route was not found on Vercel. Redeploy the latest code from the project root and make sure the deployment includes both /api and vercel.json, not just the dist folder.';
    }

    if (status >= 500) {
      return 'The deployed API returned a server error. Check the Vercel function logs and your environment variables.';
    }

    return bodyText.slice(0, 180) || 'The API returned an unexpected response.';
  };

  const getFriendlyDeferredApiError = (status: number, strategy: DeferredStrategy, parsedBody?: { error?: string } | null) => {
    const deviceLabel = strategy === 'desktop' ? 'desktop' : 'mobile';
    const apiMessage = parsedBody?.error?.trim();

    if (status === 504) {
      return `The deeper ${deviceLabel} speed details were not ready for this scan.`;
    }

    if (status >= 500) {
      return `The deeper ${deviceLabel} speed details could not be loaded right now.`;
    }

    if (apiMessage) {
      return apiMessage;
    }

    return `The deeper ${deviceLabel} speed details could not be loaded right now.`;
  };

  const mergeDeferredPageSpeed = (current: SiteData['pageSpeed'], incoming?: SiteData['pageSpeed']) => {
    if (!incoming) return current;

    const resolveError = (strategy: DeferredStrategy) => {
      if (!incoming.errors || !Object.prototype.hasOwnProperty.call(incoming.errors, strategy)) {
        return current.errors?.[strategy] ?? null;
      }
      return incoming.errors[strategy] ?? null;
    };

    return {
      mobile: incoming.mobile ?? current.mobile,
      desktop: incoming.desktop ?? current.desktop,
      errors: {
        mobile: resolveError('mobile'),
        desktop: resolveError('desktop'),
      },
    };
  };

  const getMissingPerformanceStrategies = (pageSpeed: SiteData['pageSpeed']) =>
    (['desktop', 'mobile'] as DeferredStrategy[]).filter((strategy) => !pageSpeed[strategy]);

  const waitForRetry = (delayMs: number) =>
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, delayMs);
    });

  const requestDeferredEnrichment = async (
    data: SiteData,
    strategy: DeferredStrategy,
    options: DeferredRequestOptions,
    signal: AbortSignal
  ) => {
    const fetchResponse = await fetch('/api/analyze-enrichment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: data.url,
        title: data.title,
        metaDescription: data.metaDescription,
        h1s: data.headings.h1s,
        performanceStrategy: strategy,
        includePerformance: options.includePerformance,
        includeSeoSuggestions: options.includeSeoSuggestions,
      }),
      signal,
    });
    const responseText = await fetchResponse.text();
    let parsedBody: DeferredEnrichmentResponse | null = null;

    try {
      parsedBody = responseText ? JSON.parse(responseText) : null;
    } catch {
      parsedBody = null;
    }

    if (!fetchResponse.ok) {
      const failure = new Error(getFriendlyDeferredApiError(fetchResponse.status, strategy, parsedBody as { error?: string } | null)) as Error & {
        status?: number;
      };
      failure.status = fetchResponse.status;
      throw failure;
    }

    return parsedBody;
  };

  const loadDeferredEnrichment = async (data: SiteData, requestId: number, strategies: DeferredStrategy[]) => {
    if (strategies.length === 0) return;

    enrichmentAbortRef.current?.abort();
    const controller = new AbortController();
    enrichmentAbortRef.current = controller;
    setIsLoadingEnrichment(true);

    try {
      const loadStage = async (strategy: DeferredStrategy) => {
        const shouldRetry = (error: any) => {
          const message = String(error?.message || '').toLowerCase();
          return error?.status === 504 || message.includes('timed out');
        };

        for (let attempt = 1; attempt <= 2; attempt += 1) {
          try {
            const parsedBody = await requestDeferredEnrichment(
              data,
              strategy,
              { includePerformance: true, includeSeoSuggestions: false },
              controller.signal
            );

            if (!parsedBody || latestAnalyzeRequestRef.current !== requestId) {
              return;
            }

            setSiteData((current) => {
              if (!current || current.url !== data.url) return current;
              return {
                ...current,
                pageSpeed: mergeDeferredPageSpeed(current.pageSpeed, parsedBody.pageSpeed),
              };
            });
            return;
          } catch (err: any) {
            if (err?.name === 'AbortError') {
              throw err;
            }

            if (attempt < 2 && shouldRetry(err)) {
              await waitForRetry(1500);
              continue;
            }

            console.error(`Deferred ${strategy} enrichment failed`, err);

            if (latestAnalyzeRequestRef.current !== requestId) {
              return;
            }

            setSiteData((current) => {
              if (!current || current.url !== data.url) return current;
              return {
                ...current,
                pageSpeed: {
                  ...current.pageSpeed,
                  errors: {
                    mobile: strategy === 'mobile' ? err?.message || 'Deferred performance data could not be loaded.' : current.pageSpeed.errors?.mobile || null,
                    desktop: strategy === 'desktop' ? err?.message || 'Deferred performance data could not be loaded.' : current.pageSpeed.errors?.desktop || null,
                  },
                },
              };
            });
            return;
          }
        }
      };

      for (const strategy of strategies) {
        await loadStage(strategy);

        if (controller.signal.aborted || latestAnalyzeRequestRef.current !== requestId) {
          return;
        }
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      console.error('Deferred enrichment failed', err);
    } finally {
      if (latestAnalyzeRequestRef.current === requestId) {
        setIsLoadingEnrichment(false);
      }
    }
  };

  const analyzeWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;

    let formattedUrl = url.trim();
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = 'https://' + formattedUrl;
    }

    const currentScanId = createAnalyticsId();
    const scanStartedAt = performance.now();
    const scanHostname = getAnalyticsHostname(formattedUrl);
    setScanId(currentScanId);
    trackProductEvent('scan_started', {
      scan_id: currentScanId,
      scan_host: scanHostname,
    });

    setIsAnalyzing(true);
    setIsLoadingEnrichment(false);
    setError(null);
    setSiteData(null);
    enrichmentAbortRef.current?.abort();
    latestAnalyzeRequestRef.current += 1;
    const requestId = latestAnalyzeRequestRef.current;
    setProgress(10);
    setStatus('Connecting to website...');

    try {
      setProgress(20);
      setStatus('Running full site audit...');

      const fetchResponse = await fetch('/api/analyze-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: formattedUrl, includePerformance: true, includeSeoSuggestions: true }),
      });
      const responseText = await fetchResponse.text();
      let parsedBody: SiteData | { error?: string } | null = null;

      try {
        parsedBody = responseText ? JSON.parse(responseText) : null;
      } catch {
        parsedBody = null;
      }

      if (!fetchResponse.ok) {
        throw new Error(getFriendlyApiError(fetchResponse.status, responseText, parsedBody as { error?: string } | null));
      }

      if (!parsedBody) {
        throw new Error(getFriendlyApiError(fetchResponse.status, responseText));
      }

      setProgress(80);
      setStatus('Building the full report...');

      const data = parsedBody as SiteData;

      setProgress(100);
      setStatus('Full audit ready!');
      const missingStrategies = getMissingPerformanceStrategies(data.pageSpeed);
      const nextData =
        missingStrategies.length > 0
          ? {
              ...data,
              pageSpeed: {
                ...data.pageSpeed,
                errors: {
                  mobile: missingStrategies.includes('mobile') ? null : data.pageSpeed.errors?.mobile ?? null,
                  desktop: missingStrategies.includes('desktop') ? null : data.pageSpeed.errors?.desktop ?? null,
                },
              },
            }
          : data;

      setSiteData(nextData);

      // Save this audit to the signed-in user's private history. Public scans remain
      // available without an account and are not blocked if history saving fails.
      if (supabase) {
        void supabase.auth.getSession().then(async ({ data: sessionData }) => {
          const user = sessionData.session?.user;
          if (!user) return;
          const reportUrl = String((nextData as any).url || formattedUrl);
          const hostname = getAnalyticsHostname(reportUrl);
          const score = Number((nextData as any).score ?? (nextData as any).overallScore ?? NaN);
          const { error: saveError } = await supabase.from('sitescan_scans').upsert({
            user_id: user.id,
            scan_id: currentScanId,
            site_url: reportUrl,
            hostname,
            score: Number.isFinite(score) ? score : null,
            status: 'completed',
            report: nextData,
          }, { onConflict: 'user_id,scan_id' });
          if (saveError) console.error('Could not save this audit to account history:', saveError.message);
        }).catch((saveError) => console.error('Could not save this audit to account history:', saveError));
      }

      trackProductEvent('scan_completed', {
        scan_id: currentScanId,
        scan_host: scanHostname,
        duration_ms: Math.round(performance.now() - scanStartedAt),
        indexable: nextData.indexing.isIndexable,
      });
      setActiveTab('overview');
      setDeviceTab('desktop');
      setSocialTab('og');
      if (missingStrategies.length > 0) {
        void loadDeferredEnrichment(nextData, requestId, missingStrategies);
      }
    } catch (err: any) {
      console.error(err);
      trackProductEvent('scan_failed', {
        scan_id: currentScanId,
        scan_host: scanHostname,
        duration_ms: Math.round(performance.now() - scanStartedAt),
        failure_type: String(err?.message || '').toLowerCase().includes('invalid') ? 'invalid_url' : 'scan_error',
      });
      setError(err.message || 'An unexpected error occurred.');
      setIsLoadingEnrichment(false);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const currentScanTip = scanWaitTips[waitTipIndex];

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans selection:bg-emerald-100 selection:text-emerald-900">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
        <div className="mx-auto flex h-16 w-full max-w-none items-center justify-between px-4 xl:px-6 2xl:px-8">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
              <ShieldCheck className="text-white w-5 h-5" />
            </div>
            <span className="font-bold text-xl tracking-tight">SiteScan<span className="text-emerald-600">Pro</span></span>
          </div>
          <div className="flex flex-1 items-center justify-end pl-4 xl:pl-8">
            <div className="hidden xl:flex w-[468px] justify-end">
              <SponsoredAdBlock variant="directWide" eager />
            </div>
            <div className="text-xs font-bold text-gray-400 uppercase tracking-widest bg-gray-100 px-3 py-1 rounded-full xl:hidden">
              Free Audit Tool
            </div>
          </div>
        </div>
      </header>

      <main className={isAnalyzing ? 'px-4 py-6 md:py-8' : 'px-4 py-8 md:py-10'}>
        <div className="mx-auto max-w-5xl">
        <div className="text-center mb-8 md:mb-10">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`${isAnalyzing ? 'text-2xl md:text-3xl mb-3' : 'text-3xl md:text-5xl mb-4'} font-bold tracking-tight`}
          >
            Free Website Audit Tool for Small Business Sites <br />
            <span className="text-emerald-600">Technical SEO &amp; Website Health Checker</span>
          </motion.h1>
          {!isAnalyzing && (
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-gray-500 text-base md:text-lg max-w-2xl mx-auto mb-6 md:mb-8"
            >
              Scan any public URL for technical SEO issues, broken links, crawlability gaps, Google indexing signals, metadata, Core Web Vitals, and page speed
              in plain English. It is built for smaller sites, lean teams, and people who need clear next steps instead of bulky audit exports.
            </motion.p>
          )}

          <motion.form
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            onSubmit={analyzeWebsite}
            className="relative max-w-2xl mx-auto group"
          >
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
              <Globe className="text-gray-400 w-5 h-5 group-focus-within:text-emerald-500 transition-colors" />
            </div>
            <input
              type="text"
              placeholder="https://www.sitescanpro.org/"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={isAnalyzing}
              className="w-full pl-12 pr-32 py-4 bg-white border-2 border-gray-100 rounded-2xl shadow-xl focus:outline-none focus:border-emerald-500 transition-all text-base md:text-lg"
            />
            <button
              type="submit"
              disabled={isAnalyzing || !url}
              className="absolute right-2 top-2 bottom-2 bg-emerald-600 text-white px-5 rounded-lg font-bold text-sm md:text-base hover:bg-emerald-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all flex items-center gap-2"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  ...
                </>
              ) : (
                <>
                  Scan Site
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </motion.form>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl flex items-center gap-3 justify-center max-w-2xl mx-auto"
            >
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <p className="text-sm font-medium">{error}</p>
            </motion.div>
          )}

          {!siteData && !isAnalyzing && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm">
              <a href="/resources/website-audit-report-example/" className="rounded-full border border-emerald-200 bg-white px-4 py-2 font-semibold text-emerald-800 shadow-sm transition hover:bg-emerald-50">
                See a real audit PDF example
              </a>
              <a href="/seo-site-scan/" className="rounded-full border border-gray-200 bg-white px-4 py-2 font-semibold text-gray-700 shadow-sm transition hover:border-emerald-200 hover:text-emerald-800">
                What an SEO site scan checks
              </a>
            </div>
          )}
        </div>

        <AnimatePresence>
          {isAnalyzing && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="mx-auto max-w-3xl space-y-4"
            >
              <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-2xl">
                <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
                  <div className="text-center lg:text-left">
                    <div className="mb-4 relative inline-block">
                      <div className="w-16 h-16 border-4 border-emerald-100 border-t-emerald-600 rounded-full animate-spin" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Zap className="text-emerald-600 w-6 h-6" />
                      </div>
                    </div>
                    <p className="text-xs font-bold uppercase tracking-[0.24em] text-emerald-600">While we scan</p>
                    <h3 className="mt-2 text-xl font-bold text-gray-900">{status}</h3>
                    <div className="mt-3 w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                      <motion.div className="bg-emerald-600 h-full" initial={{ width: 0 }} animate={{ width: `${progress}%` }} />
                    </div>
                    <p className="mt-2 text-xs md:text-sm text-gray-500">
                      We are checking crawlability, metadata, visibility signals, links, and technical details.
                    </p>
                  </div>

                  <div className="rounded-[2rem] border border-emerald-100 bg-emerald-50/60 p-5">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm">
                        <Search className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">Visibility Tip</p>
                        <h4 className="mt-1.5 text-lg font-bold text-gray-900">{currentScanTip.title}</h4>
                        <p className="mt-2 text-xs leading-6 text-gray-600">{currentScanTip.description}</p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2.5">
                      <a
                        href={currentScanTip.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                      >
                        {currentScanTip.cta}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <a
                        href="/resources/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3.5 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
                      >
                        More resources
                        <ArrowRight className="h-3.5 w-3.5" />
                      </a>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      {scanWaitTips.map((tip, index) => (
                        <span
                          key={tip.href}
                          className={index === waitTipIndex ? 'h-2 w-5 rounded-full bg-emerald-600' : 'h-2 w-2 rounded-full bg-emerald-200'}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-white/95 px-4 py-3 shadow-lg">
                <p className="mb-2 text-center text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-600 sm:text-left">Sponsored</p>
                <SponsoredAdBlock variant="directWide" eager />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {siteData && (
          <React.Suspense
            fallback={
              <div className="rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-xl">
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-600">Preparing report</p>
                <p className="mt-3 text-base text-gray-600">Loading the detailed audit view and PDF tools...</p>
              </div>
            }
          >
            <AuditResults
              siteData={siteData}
              scanId={scanId}
              isLoadingEnrichment={isLoadingEnrichment}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              deviceTab={deviceTab}
              setDeviceTab={setDeviceTab}
              socialTab={socialTab}
              setSocialTab={setSocialTab}
              calculateScore={calculateScore}
              calculateMobileScore={calculateMobileScore}
              getScoreColor={getScoreColor}
              getScoreLabel={getScoreLabel}
            />
          </React.Suspense>
        )}

        {siteData && !isAnalyzing && <AgenticAudit siteData={siteData} />}

        {siteData && !isAnalyzing && (
          <div className="pointer-events-none fixed right-4 top-24 z-20 hidden origin-top rail-ad 2xl:block 3xl:right-8">
            <div className="pointer-events-auto w-[160px]">
              <SponsoredAdBlock variant="railDirect" eager />
            </div>
          </div>
        )}

        {!siteData && !isAnalyzing && (
          <>
          <div className="mx-auto max-w-5xl space-y-8">
              <section className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-xl">
              <div className="grid gap-8 lg:grid-cols-[0.92fr_1.08fr] lg:items-center">
                <div className="p-8 lg:p-10">
                  <p className="mb-3 text-xs font-bold uppercase tracking-[0.24em] text-emerald-600">See the report first</p>
                  <h2 className="text-3xl font-bold tracking-tight text-gray-900">One clear screen for performance, SEO, technical health, and next steps</h2>
                  <p className="mt-4 max-w-xl text-base leading-7 text-gray-600">
                    Before you scan your own site, you can see the kind of overview SiteScanPro gives back. It is built to help smaller teams spot issues
                    quickly without digging through multiple dashboards.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    {['Performance', 'SEO', 'Technical', 'Social', 'Issue summary'].map((label) => (
                      <span
                        key={label}
                        className="rounded-full border border-emerald-100 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="px-4 pb-4 lg:py-6 lg:pr-6">
                  <div className="rounded-[2rem] border border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-slate-50 p-3 shadow-inner">
                    <img
                      src="/visuals/free-website-audit-tool-overview.png"
                      alt="SiteScan Pro overview showing performance, SEO, technical, and social summary scores."
                      className="block w-full rounded-[1.35rem] border border-white/80 shadow-lg"
                    />
                  </div>
                </div>
              </div>
              </section>

              <section className="rounded-3xl border border-gray-100 bg-white p-8 shadow-xl">
              <div className="max-w-3xl">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.24em] text-emerald-600">What SiteScanPro checks</p>
                <h2 className="text-3xl font-bold tracking-tight text-gray-900">A free technical SEO audit, website health checker, and Google indexing report</h2>
                <p className="mt-4 text-base leading-7 text-gray-600">
                  SiteScanPro helps you review the technical basics that influence crawlability, Google indexing, performance, and user experience. It is
                  designed to turn complex audit data into one report that a small team can actually act on.
                </p>
              </div>
              <div className="mt-8 grid gap-4 md:grid-cols-2">
                {auditAreas.map((area) => (
                  <article key={area.title} className="rounded-2xl border border-gray-100 bg-gray-50 p-6">
                    <h3 className="text-xl font-bold text-gray-900">{area.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-gray-600">{area.description}</p>
                  </article>
                ))}
              </div>
              </section>

              <section className="rounded-3xl border border-gray-100 bg-white p-8 shadow-xl">
              <div className="max-w-3xl">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.24em] text-emerald-600">Who it helps</p>
                <h2 className="text-3xl font-bold tracking-tight text-gray-900">Built for teams that need a beginner-friendly technical SEO checker</h2>
              </div>
              <div className="mt-8 grid gap-4 md:grid-cols-3">
                {audienceCards.map((card) => (
                  <article key={card.title} className="rounded-2xl border border-gray-100 bg-gray-50 p-6">
                    <h3 className="text-lg font-bold text-gray-900">{card.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-gray-600">{card.description}</p>
                  </article>
                ))}
              </div>
              </section>

              <div className="flex justify-center">
                <SponsoredAdBlock variant="sideMiniDirect" eager />
              </div>

              <section className="rounded-3xl border border-gray-100 bg-white p-8 shadow-xl">
              <div className="max-w-3xl">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.24em] text-emerald-600">Explore pages</p>
                <h2 className="text-3xl font-bold tracking-tight text-gray-900">Landing pages built for more specific search intent</h2>
                <p className="mt-4 text-base leading-7 text-gray-600">
                  These focused pages help visitors choose the right scan for the problem they already have: audit basics, technical SEO, broken links, or
                  performance. They also give search engines clearer entry points than a single broad homepage.
                </p>
              </div>
              <div className="mt-8 grid gap-4 md:grid-cols-2">
                {landingPages.map((page) => (
                  <a key={page.href} href={page.href} className="rounded-2xl border border-gray-100 bg-gray-50 p-6 transition hover:border-emerald-200 hover:bg-emerald-50">
                    <h3 className="text-xl font-bold text-gray-900">{page.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-gray-600">{page.description}</p>
                    <span className="mt-4 inline-flex text-sm font-bold text-emerald-700">Open page</span>
                  </a>
                ))}
              </div>
              </section>

              <section className="rounded-3xl border border-gray-100 bg-white p-8 shadow-xl">
              <div className="max-w-3xl">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.24em] text-emerald-600">Latest</p>
                <h2 className="text-3xl font-bold tracking-tight text-gray-900">Fresh resources for current Google changes and traffic problems</h2>
                <p className="mt-4 text-base leading-7 text-gray-600">
                  These newer guides are meant to capture timely questions around AI search visibility, Search Console workflows, traffic recovery, and
                  trend-driven content planning.
                </p>
              </div>
              <div className="mt-8 grid gap-4 md:grid-cols-3">
                {latestResourceHighlights.map((post) => (
                  <a
                    key={post.href}
                    href={post.href}
                    className="group rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="rounded-full bg-emerald-600 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-white">{post.category}</span>
                      <span className="text-xs font-semibold text-gray-400">{post.dateLabel}</span>
                    </div>
                    <h3 className="mt-5 text-xl font-bold leading-tight text-gray-900 transition group-hover:text-emerald-700">{post.title}</h3>
                    <p className="mt-4 text-sm leading-7 text-gray-600">{post.description}</p>
                    <span className="mt-6 inline-flex text-sm font-bold text-emerald-700">Read latest guide</span>
                  </a>
                ))}
              </div>
              </section>

              <div className="flex justify-center">
                <SponsoredAdBlock variant="sideMiniDirect" eager />
              </div>

              <section className="rounded-3xl border border-gray-100 bg-white p-8 shadow-xl">
              <div className="max-w-3xl">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.24em] text-emerald-600">Learn SEO basics</p>
                <h2 className="text-3xl font-bold tracking-tight text-gray-900">Helpful pages that can rank for easier, longer-tail searches</h2>
                <p className="mt-4 text-base leading-7 text-gray-600">
                  These guides answer practical questions that site owners, marketers, and teams search when they are trying to fix visibility, traffic, speed,
                  indexing, and link-health problems.
                </p>
              </div>
              <div className="mt-8 grid gap-4 md:grid-cols-2">
                {resourcePages.map((page) => (
                  <a key={page.href} href={page.href} className="rounded-2xl border border-gray-100 bg-gray-50 p-6 transition hover:border-emerald-200 hover:bg-emerald-50">
                    <h3 className="text-xl font-bold text-gray-900">{page.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-gray-600">{page.description}</p>
                    <span className="mt-4 inline-flex text-sm font-bold text-emerald-700">Read guide</span>
                  </a>
                ))}
              </div>
              </section>

              <section className="rounded-3xl border border-gray-100 bg-white p-8 shadow-xl">
              <div className="max-w-3xl">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.24em] text-emerald-600">Why people choose it</p>
                <h2 className="text-3xl font-bold tracking-tight text-gray-900">A simple alternative when you need a fast technical SEO audit</h2>
              </div>
              <div className="mt-8 grid gap-4 md:grid-cols-2">
                <article className="rounded-2xl border border-gray-100 bg-gray-50 p-6">
                  <h3 className="text-xl font-bold text-gray-900">Free alternative to bulky desktop crawlers</h3>
                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    SiteScanPro is a fast, web-based alternative for quick technical SEO checks when you do not need a full desktop crawl. It helps surface the
                    essential website health data in seconds instead of making you export hundreds of rows before you can see what needs work.
                  </p>
                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    It is not a full replacement for enterprise suites or backlink databases, but it is a practical first pass if you want to review crawlability,
                    indexing, broken links, metadata, and page speed from one place.
                  </p>
                </article>
                <article className="rounded-2xl border border-gray-100 bg-gray-50 p-6">
                  <h3 className="text-xl font-bold text-gray-900">About SiteScanPro</h3>
                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    SiteScanPro is built for founders, marketers, developers, and small business teams that need a free website audit tool without the learning
                    curve of enterprise SEO software. The goal is to make technical SEO easier to understand by showing what is healthy, what needs attention,
                    and what to fix first.
                  </p>
                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    The report covers Google indexing signals, crawlability, robots.txt, XML sitemap checks, schema markup, Core Web Vitals, metadata, broken
                    links, and general website health so you can improve rankings, trust, and user experience with a clearer starting point.
                  </p>
                </article>
              </div>
              </section>

              <section className="rounded-3xl border border-gray-100 bg-white p-8 shadow-xl" id="faq">
              <div className="max-w-3xl">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.24em] text-emerald-600">FAQ</p>
                <h2 className="text-3xl font-bold tracking-tight text-gray-900">Common questions about SiteScanPro</h2>
              </div>
              <div className="mt-8 grid gap-4">
                {faqItems.map((item) => (
                  <article key={item.question} className="rounded-2xl border border-gray-100 bg-gray-50 p-6">
                    <h3 className="text-lg font-bold text-gray-900">{item.question}</h3>
                    <p className="mt-3 text-sm leading-7 text-gray-600">{item.answer}</p>
                  </article>
                ))}
              </div>
              </section>

              <div className="flex justify-center">
                <SponsoredAdBlock variant="sideMiniDirect" eager />
              </div>
          </div>
          <div className="pointer-events-none fixed right-4 top-[360px] z-20 hidden 2xl:block 3xl:right-8">
            <div className="pointer-events-auto w-[160px]">
              <SponsoredAdBlock variant="railDirect" eager />
            </div>
          </div>
          <div className="mx-auto mt-8 max-w-5xl">
            <div className="rounded-3xl border border-gray-100 bg-white px-6 py-8 shadow-xl">
              <div className="flex justify-center">
                <SponsoredAdBlock variant="desktopBanner" eager />
              </div>
            </div>
          </div>
          </>
        )}
        </div>
      </main>

      <footer className="bg-white border-t border-gray-200 py-12 mt-20">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-6">
            <div className="w-6 h-6 bg-emerald-600 rounded flex items-center justify-center">
              <ShieldCheck className="text-white w-4 h-4" />
            </div>
            <span className="font-bold text-gray-900 tracking-tight">SiteScan Pro</span>
          </div>
          <p className="text-gray-500 text-sm mb-8">
            Website audit, technical SEO, metadata, and performance checks in one simple report.
          </p>
          <div className="flex items-center justify-center gap-6 text-gray-400 text-sm">
            <a href="/website-audit-tool/" className="hover:text-emerald-600 transition-colors">Audit Tool</a>
            <a href="/technical-seo-checker/" className="hover:text-emerald-600 transition-colors">Technical SEO</a>
            <a href="/resources/" className="hover:text-emerald-600 transition-colors">Resources</a>
            <a href="/contact/" className="hover:text-emerald-600 transition-colors">Contact</a>
            <a href="/terms-of-service/" className="hover:text-emerald-600 transition-colors">Terms</a>
            <a href="/sitemap/" className="hover:text-emerald-600 transition-colors">Sitemap</a>
            <a href="#faq" className="hover:text-emerald-600 transition-colors">FAQ</a>
          </div>
          <div className="mt-5 flex justify-center">
            <div className="w-full max-w-[320px]">
              <SponsoredAdBlock variant="sideMiniDirect" />
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-gray-100 text-gray-300 text-xs">
            Copyright 2026 SiteScan Pro. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
