import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const publicDir = path.join(rootDir, 'public');
const rootIndexPath = path.join(rootDir, 'index.html');
const sitemapPath = path.join(publicDir, 'sitemap.xml');
const siteOrigin = (process.env.SITE_ORIGIN || 'https://www.sitescanpro.org').replace(/\/+$/, '');

function walkIndexFiles(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const entryPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      files.push(...walkIndexFiles(entryPath));
      continue;
    }

    if (entry.isFile() && entry.name === 'index.html') {
      files.push(entryPath);
    }
  }

  return files;
}

function readRobotsContent(html) {
  const nameFirstMatch = html.match(/<meta[^>]*name=["']robots["'][^>]*content=["']([^"']+)["'][^>]*>/i);
  if (nameFirstMatch) return nameFirstMatch[1].toLowerCase();

  const contentFirstMatch = html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']robots["'][^>]*>/i);
  if (contentFirstMatch) return contentFirstMatch[1].toLowerCase();

  return '';
}

function isIndexableHtml(filePath) {
  const html = readFileSync(filePath, 'utf8');
  const robotsContent = readRobotsContent(html);
  return !robotsContent.includes('noindex');
}

function toRoute(filePath) {
  if (filePath === rootIndexPath) return '/';

  const relativeDir = path.relative(publicDir, path.dirname(filePath)).split(path.sep).join('/');
  return relativeDir ? `/${relativeDir}/` : '/';
}

function getPriority(route) {
  if (route === '/') return '1.0';
  if (route === '/website-audit-tool/' || route === '/technical-seo-checker/' || route === '/broken-link-checker/' || route === '/website-performance-audit/') {
    return '0.9';
  }
  if (route === '/resources/' || route.startsWith('/resources/')) return '0.8';
  if (route === '/free-audit/') return '0.7';
  if (route === '/contact/') return '0.6';
  if (route === '/terms-of-service/') return '0.5';
  return '0.7';
}

function getChangefreq(route) {
  if (route === '/terms-of-service/' || route === '/contact/') return 'monthly';
  return 'weekly';
}

function toLastMod(filePath) {
  return statSync(filePath).mtime.toISOString().slice(0, 10);
}

function buildSitemapXml(pages) {
  const urlEntries = pages
    .map((page) => `  <url>
    <loc>${siteOrigin}${page.route}</loc>
    <lastmod>${page.lastmod}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`)
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries}
</urlset>
`;
}

if (!existsSync(publicDir) || !existsSync(rootIndexPath)) {
  process.exit(0);
}

const pageFiles = [rootIndexPath, ...walkIndexFiles(publicDir)];
const pages = pageFiles
  .filter((filePath) => isIndexableHtml(filePath))
  .map((filePath) => ({
    route: toRoute(filePath),
    lastmod: toLastMod(filePath),
    changefreq: getChangefreq(toRoute(filePath)),
    priority: getPriority(toRoute(filePath)),
  }))
  .sort((a, b) => {
    if (a.route === '/') return -1;
    if (b.route === '/') return 1;
    return a.route.localeCompare(b.route);
  });

writeFileSync(sitemapPath, buildSitemapXml(pages), 'utf8');
console.log(`Generated sitemap with ${pages.length} URLs at ${sitemapPath}`);
