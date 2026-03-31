export interface SiteData {
  url: string;
  title: string;
  metaDescription: string;
  headings: {
    h1s: string[];
    h2s: string[];
  };
  social: {
    ogTitle: string;
    ogImage: string;
    ogDescription: string;
    twitterCard: string;
    twitterTitle: string;
    twitterImage: string;
    canonical: string;
    lang: string;
    charset: string;
    faviconUrl: string;
  };
  preview: {
    screenshotUrl: string;
  };
  hosting: {
    ip: string;
    city: string;
    region: string;
    country: string;
    countryCode: string;
    org: string;
    asn: string;
    asDomain: string;
  };
  authority: {
    openPageRank: {
      configured: boolean;
      available: boolean;
      domain: string;
      pageRankInteger: number | null;
      pageRankDecimal: number | null;
      rank: number | null;
      lastUpdated: string | null;
      error: string | null;
      attributionUrl: string;
    };
  };
  indexing: {
    metaRobots: string;
    xRobotsTag: string;
    isIndexable: boolean;
    canonicalStatus: 'missing' | 'self' | 'different' | 'cross-domain' | 'invalid';
    hreflang: {
      lang: string;
      href: string;
    }[];
    schemaTypes: string[];
    schemaCount: number;
    hasManifest: boolean;
    manifestUrl: string;
  };
  sitemap: {
    detected: boolean;
    url: string;
    source: 'robots' | 'default' | 'missing';
    type: 'urlset' | 'sitemapindex' | 'unknown' | 'missing';
    urlCount: number;
    nestedSitemaps: number;
    sampleUrls: string[];
  };
  seoQuality: {
    titleLength: number;
    descriptionLength: number;
    isTitleOptimal: boolean;
    isDescriptionOptimal: boolean;
    hasH1: boolean;
    hasMultipleH1: boolean;
    suggestedTitle: string;
    suggestedDescription: string;
  };
  checks: {
    hasViewport: boolean;
    hasFavicon: boolean;
    hasRobots: boolean;
    hasSitemap: boolean;
    isHttps: boolean;
    compression: string;
    server: string;
    cacheControl: string;
    expiresHeader: string;
    etag: string;
    httpToHttpsRedirect: boolean | null;
    hostRedirectAligned: boolean | null;
    securityHeaders: {
      hsts: boolean;
      csp: boolean;
      xFrameOptions: boolean;
      xContentTypeOptions: boolean;
    };
    cms: string;
    analytics: {
      googleAnalytics: boolean;
      facebookPixel: boolean;
      hotjar: boolean;
    };
    robotsValid: boolean;
    robotsContent: string;
  };
  socialLinks: {
    platform: string;
    url: string;
    status: number | string;
  }[];
  pageSpeed: {
    mobile: {
      performance: number;
      accessibility: number;
      bestPractices: number;
      seo: number;
      vitals: {
        lcp: string;
        cls: string;
        tbt: string;
        fcp: string;
        speedIndex: string;
      };
      metrics: {
        interactive: string;
        maxPotentialFid: string;
        totalByteWeight: string;
        domSize: string;
        networkRequests: string;
        serverResponseTime: string;
      };
      opportunities: {
        title: string;
        description: string;
        score: number;
        displayValue: string;
      }[];
      diagnostics: {
        title: string;
        description: string;
        displayValue: string;
      }[];
      resourceSummary: {
        label: string;
        requestCount: number;
        size: number;
      }[];
    } | null;
    desktop: {
      performance: number;
      accessibility: number;
      bestPractices: number;
      seo: number;
      vitals: {
        lcp: string;
        cls: string;
        tbt: string;
        fcp: string;
        speedIndex: string;
      };
      metrics: {
        interactive: string;
        maxPotentialFid: string;
        totalByteWeight: string;
        domSize: string;
        networkRequests: string;
        serverResponseTime: string;
      };
      opportunities: {
        title: string;
        description: string;
        score: number;
        displayValue: string;
      }[];
      diagnostics: {
        title: string;
        description: string;
        displayValue: string;
      }[];
      resourceSummary: {
        label: string;
        requestCount: number;
        size: number;
      }[];
    } | null;
    errors?: {
      mobile: string | null;
      desktop: string | null;
    };
  };
  linkHealth: {
    internalChecked: number;
    internalOk: number;
    internalRedirects: number;
    internalBroken: number;
    externalChecked: number;
    externalOk: number;
    externalRedirects: number;
    externalBroken: number;
    samples: {
      url: string;
      type: 'internal' | 'external';
      status: number | string;
    }[];
  };
  stats: {
    responseTime: number;
    pageSize: number;
    wordCount: number;
    readingTimeMinutes: number;
    textHtmlRatio: number;
    topKeywords: { word: string; count: number }[];
    imageCount: number;
    imagesWithoutAlt: number;
    imagesMissingDimensions: number;
    modernImageFormats: number;
    linkCount: number;
    internalLinks: number;
    externalLinks: number;
    distinctExternalDomains: number;
    externalDomains: { domain: string; count: number }[];
    sampleLinks: string[];
    scriptCount: number;
    styleCount: number;
    externalScriptCount: number;
    minifiedJsAssets: number;
    unminifiedJsAssets: number;
    minifiedCssAssets: number;
    unminifiedCssAssets: number;
    sampledImagesChecked: number;
    sampledImagesWithCaching: number;
  };
}

export type TabType = 'overview' | 'performance' | 'seo' | 'technical' | 'social';
