// Read-only browser capabilities for the current SiteScan Pro audit.
const getAudit = () => {
  const audit = window.__SITESCAN_AUDIT__;
  if (!audit) throw new Error("Run a website scan before asking the agent about audit data.");
  return audit;
};

const issue = (id, category, severity, title, evidence, recommendation) => ({
  id, category, severity, title, evidence, recommendation,
});

function collectFindings(a) {
  const findings = [];
  if (!a.title) findings.push(issue("missing-title", "seo", "high", "Page title is missing", "The scanned page has no document title.", "Add a unique, descriptive title that matches the page content."));
  if (!a.metaDescription) findings.push(issue("missing-description", "seo", "medium", "Meta description is missing", "No meta description was detected.", "Write a concise description that accurately summarizes the page."));
  if (!a.headings?.h1s?.length) findings.push(issue("missing-h1", "seo", "medium", "No H1 heading detected", "The scan found zero H1 headings.", "Add one clear primary heading that describes the page."));
  if (a.headings?.h1s?.length > 1) findings.push(issue("multiple-h1", "seo", "low", "Multiple H1 headings detected", `Found ${a.headings.h1s.length} H1 headings.`, "Review the heading hierarchy and keep one primary page heading where appropriate."));
  if (!a.checks?.isHttps) findings.push(issue("not-https", "security", "high", "HTTPS is not confirmed", "The scan reports that the page is not using HTTPS.", "Configure HTTPS and redirect HTTP traffic to the secure canonical host."));
  if (!a.checks?.hasRobots) findings.push(issue("robots-missing", "indexing", "low", "robots.txt was not detected", "The scanner did not find a robots.txt file.", "Add a valid robots.txt if you need to publish crawler guidance."));
  if (!a.checks?.hasSitemap) findings.push(issue("sitemap-missing", "indexing", "medium", "XML sitemap was not detected", "The scanner did not detect a sitemap.", "Publish an XML sitemap and reference it from robots.txt."));
  if (a.indexing?.isIndexable === false) findings.push(issue("not-indexable", "indexing", "high", "Page is marked non-indexable", `meta robots: ${a.indexing.metaRobots || "not reported"}; X-Robots-Tag: ${a.indexing.xRobotsTag || "not reported"}`, "Review noindex directives and confirm that the page should be available in search."));
  if (a.indexing?.canonicalStatus && !["self"].includes(a.indexing.canonicalStatus)) findings.push(issue("canonical-review", "indexing", a.indexing.canonicalStatus === "missing" ? "medium" : "high", "Canonical URL needs review", `Canonical status: ${a.indexing.canonicalStatus}; canonical URL: ${a.social?.canonical || "not detected"}.`, "Set a valid canonical URL that reflects the preferred version of this page."));
  if ((a.stats?.imagesWithoutAlt || 0) > 0) findings.push(issue("images-alt", "accessibility", "medium", "Images are missing alternative text", `${a.stats.imagesWithoutAlt} image(s) were reported without alt text.`, "Add meaningful alt text to informative images; use empty alt text for decorative images."));
  if ((a.linkHealth?.internalBroken || 0) > 0) findings.push(issue("broken-internal-links", "links", "high", "Broken internal links found", `${a.linkHealth.internalBroken} of ${a.linkHealth.internalChecked} checked internal links were reported broken.`, "Fix or remove broken internal links and update destinations where pages have moved."));
  if ((a.linkHealth?.externalBroken || 0) > 0) findings.push(issue("broken-external-links", "links", "medium", "Broken external links found", `${a.linkHealth.externalBroken} of ${a.linkHealth.externalChecked} checked external links were reported broken.`, "Review broken external destinations and replace or remove dead links."));
  const headers = a.checks?.securityHeaders || {};
  for (const [key, label] of [["hsts","HTTP Strict Transport Security"],["csp","Content Security Policy"],["xFrameOptions","X-Frame-Options"],["xContentTypeOptions","X-Content-Type-Options"]]) {
    if (headers[key] === false) findings.push(issue(`header-${key}`, "security", "low", `${label} header not detected`, `The scan reports ${label} as absent.`, "Review whether this response header is appropriate for the site and configure it at the server or CDN."));
  }
  for (const device of ["mobile", "desktop"]) {
    const perf = a.pageSpeed?.[device];
    if (perf && Number.isFinite(perf.performance) && perf.performance < 50) findings.push(issue(`performance-${device}`, "performance", "high", `${device} performance score is low`, `The reported Lighthouse performance score is ${perf.performance}/100.`, "Review the measured opportunities and diagnostics for this device."));
  }
  return findings;
}

export function registerActions(actions) {
  actions.register({
    name: "get_current_audit",
    description: "Read a compact, factual summary of the currently displayed SiteScan Pro audit. Use this before answering audit questions.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => {
      const a = getAudit();
      return {
        url: a.url, title: a.title, metaDescription: a.metaDescription,
        h1: a.headings?.h1s || [], h2Count: a.headings?.h2s?.length || 0,
        indexable: a.indexing?.isIndexable, canonicalStatus: a.indexing?.canonicalStatus,
        robots: a.checks?.hasRobots, sitemap: a.checks?.hasSitemap,
        https: a.checks?.isHttps, sitemapUrl: a.sitemap?.url,
        linkHealth: a.linkHealth, stats: {
          responseTimeMs: a.stats?.responseTime, pageSizeBytes: a.stats?.pageSize,
          imageCount: a.stats?.imageCount, imagesWithoutAlt: a.stats?.imagesWithoutAlt,
          internalLinks: a.stats?.internalLinks, externalLinks: a.stats?.externalLinks,
        },
        performance: {
          mobile: a.pageSpeed?.mobile?.performance ?? null,
          desktop: a.pageSpeed?.desktop?.performance ?? null,
        },
        findingCount: collectFindings(a).length,
      };
    }
  });
  actions.register({
    name: "search_audit_findings",
    description: "Search structured issues detected from the current audit. Returns only findings supported by scanner data.",
    effect: "read",
    inputSchema: {
      type: "object", additionalProperties: false,
      properties: {
        query: { type: "string", maxLength: 160, description: "Optional words to match in finding titles, evidence or recommendations." },
        category: { type: "string", enum: ["seo", "indexing", "performance", "links", "security", "accessibility"], description: "Optional finding category." }
      }
    },
    execute: ({ query = "", category } = {}) => {
      const q = String(query).toLowerCase();
      return collectFindings(getAudit())
        .filter(f => (!category || f.category === category) && (!q || JSON.stringify(f).toLowerCase().includes(q)))
        .slice(0, 30);
    }
  });
  actions.register({
    name: "get_performance_details",
    description: "Read Lighthouse performance metrics, Core Web Vitals, opportunities and diagnostics for one device from the current audit.",
    effect: "read",
    inputSchema: {
      type: "object", additionalProperties: false, required: ["device"],
      properties: { device: { type: "string", enum: ["mobile", "desktop"] } }
    },
    execute: ({ device }) => {
      const a = getAudit();
      const p = a.pageSpeed?.[device];
      if (!p) return { device, available: false, message: "Performance data for this device is not available in this scan." };
      return {
        device, available: true,
        scores: { performance: p.performance, accessibility: p.accessibility, bestPractices: p.bestPractices, seo: p.seo },
        vitals: p.vitals, metrics: p.metrics,
        opportunities: (p.opportunities || []).slice(0, 12),
        diagnostics: (p.diagnostics || []).slice(0, 12),
      };
    }
  });
}
