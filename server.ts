import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import axios from "axios";
import * as cheerio from "cheerio";
import { GoogleGenAI, Type } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route to fetch website content
  app.post("/api/analyze-url", async (req, res) => {
    const { url } = req.body;
    if (!url) {
      return res.status(400).json({ error: "URL is required" });
    }

    const startTime = Date.now();
    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        },
        timeout: 15000,
        maxContentLength: 5 * 1024 * 1024 // 5MB limit
      });

      const responseTime = Date.now() - startTime;
      const html = response.data;
      const $ = cheerio.load(html);
      const headers = response.headers;

      // Technical Metadata
      const title = $("title").text();
      const metaDescription = $('meta[name="description"]').attr("content") || "";
      const h1s = $("h1").map((i, el) => $(el).text().trim()).get().filter(t => t.length > 0);
      const h2s = $("h2").map((i, el) => $(el).text().trim()).get().filter(t => t.length > 0);
      
      // Social & SEO Tags
      const ogTitle = $('meta[property="og:title"]').attr("content") || "";
      const ogImage = $('meta[property="og:image"]').attr("content") || "";
      const ogDescription = $('meta[property="og:description"]').attr("content") || "";
      const twitterCard = $('meta[name="twitter:card"]').attr("content") || "";
      const twitterTitle = $('meta[name="twitter:title"]').attr("content") || "";
      const twitterImage = $('meta[name="twitter:image"]').attr("content") || "";
      
      const canonical = $('link[rel="canonical"]').attr("href") || "";
      const lang = $("html").attr("lang") || "Not specified";
      const charset = $('meta[charset]').attr("charset") || $('meta[http-equiv="Content-Type"]').attr("content") || "Not specified";
      const hasViewport = $('meta[name="viewport"]').length > 0;
      const hasFavicon = $('link[rel="icon"], link[rel="shortcut icon"]').length > 0;

      // Check for robots.txt and sitemap.xml with validation
      let robotsInfo = { exists: false, isValid: false, content: "" };
      let hasSitemap = false;
      try {
        const baseUrl = new URL(url).origin;
        const robotsRes = await axios.get(`${baseUrl}/robots.txt`, { timeout: 3000 }).catch(() => null);
        if (robotsRes && robotsRes.status === 200) {
          robotsInfo.exists = true;
          robotsInfo.content = robotsRes.data;
          // Simple validation: check for User-agent directive
          robotsInfo.isValid = /User-agent:/i.test(robotsRes.data);
        }
        
        const sitemapRes = await axios.get(`${baseUrl}/sitemap.xml`, { timeout: 3000 }).catch(() => null);
        hasSitemap = !!(sitemapRes && sitemapRes.status === 200);
      } catch (e) {
        // Ignore errors for these optional files
      }

      // SEO Quality Checks
      let suggestedTitle = "";
      let suggestedDescription = "";

      if (process.env.GEMINI_API_KEY) {
        try {
          const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
          const model = ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: `Analyze this website content and suggest an optimal SEO meta title (30-60 chars) and meta description (120-160 chars).
            Current Title: ${title}
            Current Description: ${metaDescription}
            H1s: ${h1s.join(", ")}
            Body Snippet: ${$("body").text().slice(0, 1000)}
            
            Return the suggestions in JSON format with keys "title" and "description".`,
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING }
                },
                required: ["title", "description"]
              }
            }
          });
          const result = await model;
          const suggestions = JSON.parse(result.text);
          suggestedTitle = suggestions.title;
          suggestedDescription = suggestions.description;
        } catch (e) {
          console.error("Gemini SEO Suggestion Error:", e);
        }
      }

      const seoQuality = {
        titleLength: title.length,
        descriptionLength: metaDescription.length,
        isTitleOptimal: title.length >= 30 && title.length <= 60,
        isDescriptionOptimal: metaDescription.length >= 120 && metaDescription.length <= 160,
        hasH1: h1s.length > 0,
        hasMultipleH1: h1s.length > 1,
        suggestedTitle,
        suggestedDescription
      };

      // Security & Server Info
      const isHttps = url.startsWith("https://");
      const compression = headers['content-encoding'] || "None";
      const server = headers['server'] || "Unknown";
      const securityHeaders = {
        hsts: !!headers['strict-transport-security'],
        csp: !!headers['content-security-policy'],
        xFrameOptions: !!headers['x-frame-options'],
        xContentTypeOptions: !!headers['x-content-type-options']
      };

      // CMS & Analytics Detection
      const htmlString = html.toLowerCase();
      const cms = 
        htmlString.includes("wp-content") ? "WordPress" :
        htmlString.includes("shopify.com") ? "Shopify" :
        htmlString.includes("squarespace.com") ? "Squarespace" :
        htmlString.includes("wix.com") ? "Wix" :
        "Custom / Other";
      
      const analytics = {
        googleAnalytics: htmlString.includes("googletagmanager.com") || htmlString.includes("google-analytics.com"),
        facebookPixel: htmlString.includes("fbevents.js"),
        hotjar: htmlString.includes("static.hotjar.com")
      };

      const images = $("img").map((i, el) => ({
        src: $(el).attr("src"),
        alt: $(el).attr("alt") || ""
      })).get();
      const imagesWithoutAlt = images.filter(img => !img.alt).length;

      const links = $("a").map((i, el) => $(el).attr("href")).get();
      const internalLinks = links.filter(l => l && (l.startsWith("/") || l.includes(new URL(url).hostname)));
      const externalLinks = links.filter(l => l && !l.startsWith("/") && !l.includes(new URL(url).hostname));

      // Social Media Link Detection & Status Checking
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

      const socialLinksFound = links
        .filter(l => l && l.startsWith('http'))
        .map(l => {
          const platform = socialPlatforms.find(p => p.pattern.test(l));
          return platform ? { platform: platform.name, url: l } : null;
        })
        .filter((item): item is { platform: string; url: string } => item !== null);

      // Remove duplicates
      const uniqueSocialLinks = Array.from(new Map(socialLinksFound.map(item => [item.url, item])).values());

      // Check status of social links (limit to 10 to avoid excessive delay)
      const socialLinksWithStatus = await Promise.all(
        uniqueSocialLinks.slice(0, 10).map(async (link) => {
          try {
            const res = await axios.get(link.url, { 
              timeout: 5000, 
              headers: { 'User-Agent': 'Mozilla/5.0' },
              validateStatus: () => true // Don't throw on 404, etc.
            });
            return { ...link, status: res.status };
          } catch (e) {
            return { ...link, status: 'Error' };
          }
        })
      );

      const scripts = $("script").length;
      const styles = $("link[rel='stylesheet']").length;
      
      // Content analysis
      const bodyText = $("body").text().replace(/\s+/g, ' ').trim();
      const wordCount = bodyText.split(/\s+/).length;

      // Simple Keyword Density (Top 5 words > 3 chars, excluding common ones)
      const stopWords = new Set(['this', 'that', 'with', 'from', 'your', 'have', 'more', 'about', 'will', 'their', 'there', 'they', 'what', 'which']);
      const words = bodyText.toLowerCase().match(/\b[a-z]{4,}\b/g) || [];
      const wordFreq: { [key: string]: number } = {};
      words.forEach(w => {
        if (!stopWords.has(w)) {
          wordFreq[w] = (wordFreq[w] || 0) + 1;
        }
      });
      const topKeywords = Object.entries(wordFreq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([word, count]) => ({ word, count }));

      // PageSpeed Insights API Call
      const pageSpeedKey = process.env.PAGESPEED_API_KEY;
      let pageSpeedData = {
        mobile: null as any,
        desktop: null as any,
        errors: {
          mobile: null as string | null,
          desktop: null as string | null,
        }
      };

      if (pageSpeedKey) {
        const categoriesParam = "&category=performance&category=accessibility&category=best-practices&category=seo";
        const pageSpeedTimeoutMs = 90000;
        const pageSpeedBaseUrl = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";

        const getPageSpeedErrorMessage = (error: any) => {
          if (error?.code === 'ECONNABORTED') {
            return `Timed out after ${Math.round(pageSpeedTimeoutMs / 1000)}s`;
          }
          return error?.response?.data?.error?.message || error?.message || "Unknown PageSpeed error";
        };

        const fetchPageSpeed = async (strategy: 'mobile' | 'desktop') => {
          try {
            const response = await axios.get(
              `${pageSpeedBaseUrl}?url=${encodeURIComponent(url)}&strategy=${strategy}&key=${pageSpeedKey}${categoriesParam}`,
              { timeout: pageSpeedTimeoutMs }
            );
            return response;
          } catch (error: any) {
            const message = getPageSpeedErrorMessage(error);
            pageSpeedData.errors[strategy] = message;
            console.error(`PageSpeed ${strategy} Error:`, message);
            return null;
          }
        };

        const getScores = (res: any) => {
          const lighthouse = res.data?.lighthouseResult;
          if (!lighthouse) return null;

          const categories = lighthouse.categories || {};
          const audits = lighthouse.audits || {};
          
          // Extract Vitals
          const vitals = {
            lcp: audits['largest-contentful-paint']?.displayValue || "N/A",
            cls: audits['cumulative-layout-shift']?.displayValue || "N/A",
            tbt: audits['total-blocking-time']?.displayValue || "N/A",
            fcp: audits['first-contentful-paint']?.displayValue || "N/A",
            speedIndex: audits['speed-index']?.displayValue || "N/A",
          };

          const metrics = {
            interactive: audits['interactive']?.displayValue || "N/A",
            maxPotentialFid: audits['max-potential-fid']?.displayValue || "N/A",
            totalByteWeight: audits['total-byte-weight']?.displayValue || "N/A",
            domSize: audits['dom-size']?.displayValue || "N/A",
            networkRequests: audits['network-requests']?.details?.items
              ? `${audits['network-requests'].details.items.length} requests`
              : (audits['network-requests']?.displayValue || "N/A"),
            serverResponseTime: audits['server-response-time']?.displayValue || "N/A",
          };

          // Extract Opportunities
          const opportunities = Object.values(audits)
            .filter((audit: any) => audit && audit.details && audit.details.type === 'opportunity' && audit.score !== null && audit.score < 0.9)
            .map((audit: any) => ({
              title: audit.title,
              description: audit.description,
              score: audit.score,
              displayValue: audit.displayValue
            }))
            .slice(0, 5);

          // Extract Diagnostics
          const diagnostics = Object.values(audits)
            .filter((audit: any) => audit && audit.score === null && audit.displayValue && !audit.details?.type)
            .map((audit: any) => ({
              title: audit.title,
              description: audit.description,
              displayValue: audit.displayValue
            }))
            .slice(0, 5);

          // Extract Resource Summary
          const resourceSummary = audits['resource-summary']?.details?.items?.map((item: any) => ({
            label: item.label,
            requestCount: item.requestCount,
            size: item.transferSize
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
            resourceSummary
          };
        };

        const [mobileRes, desktopRes] = await Promise.all([
          fetchPageSpeed('mobile'),
          fetchPageSpeed('desktop')
        ]);

        if (mobileRes) {
          pageSpeedData.mobile = getScores(mobileRes);
        }
        if (desktopRes) {
          pageSpeedData.desktop = getScores(desktopRes);
        }
      }

      res.json({
        url,
        title,
        metaDescription,
        headings: { h1s, h2s },
        social: { ogTitle, ogImage, ogDescription, twitterCard, twitterTitle, twitterImage, canonical, lang, charset },
        seoQuality,
        checks: { 
          hasViewport, 
          hasFavicon, 
          hasRobots: robotsInfo.exists, 
          robotsValid: robotsInfo.isValid, 
          robotsContent: robotsInfo.content,
          hasSitemap, 
          isHttps, 
          compression, 
          server, 
          securityHeaders, 
          cms, 
          analytics 
        },
        socialLinks: socialLinksWithStatus,
        pageSpeed: pageSpeedData,
        stats: {
          responseTime,
          pageSize: Buffer.byteLength(html, 'utf8'),
          wordCount,
          topKeywords,
          imageCount: images.length,
          imagesWithoutAlt,
          linkCount: links.length,
          internalLinks: internalLinks.length,
          externalLinks: externalLinks.length,
          sampleLinks: externalLinks.slice(0, 10),
          scriptCount: scripts,
          styleCount: styles
        }
      });
    } catch (error: any) {
      console.error("Error fetching URL:", error.message);
      res.status(500).json({ error: "Failed to fetch website content. Make sure the URL is correct and accessible." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
