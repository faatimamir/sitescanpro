import 'dotenv/config';
import express from 'express';
import { existsSync, readFileSync } from 'node:fs';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { analyzeSite, fetchDeferredAuditData } from './lib/analyze-site.js';
import { handleCruxInsights } from './lib/crux.js';
import {
  handleSearchConsoleCallback,
  handleSearchConsoleConnect,
  handleSearchConsoleDisconnect,
  handleSearchConsoleSnapshot,
} from './lib/search-console.js';

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  return 'Unknown error';
}

function isBadUrl(error: unknown) {
  return error instanceof Error && /invalid url/i.test(error.message);
}

async function startServer() {
  const app = express();
  const PORT = 3000;
  const primaryHosts = new Set(['sitescanpro.org', 'www.sitescanpro.org', 'localhost', '127.0.0.1']);
  const publicPath = path.join(process.cwd(), 'public');
  const distPath = path.join(process.cwd(), 'dist');
  const inlineBannerContainerId = 'container-3dbfab62c8a04b022a98b2058790f817';
  const inlineBannerScriptUrl = 'https://pl28932747.effectivegatecpm.com/3dbfab62c8a04b022a98b2058790f817/invoke.js';
  const socialBarScriptUrl = 'https://pl28932835.effectivegatecpm.com/03/26/6c/03266cadd5c23f680f43dbd3aa0445f1.js';
  const smartLinkUrl = 'https://thrillingdeepcutlery.com/q3x34uxfn?key=6c6838a7163ee008995b2fcf7d2ade5e';
  const staticRoots = [publicPath, distPath];
  const autoAdSection = `        <section class="section ad-panel">
          <div class="card panel ad-slot">
            <div class="ad-stack">
              <div>
                <div id="${inlineBannerContainerId}"></div>
                <script async="async" data-cfasync="false" src="${inlineBannerScriptUrl}"></script>
              </div>
              <div class="desktop-banner-slot">
                <script>
                  atOptions = {
                    key: '559c9217d12903a1579318d7e2fefb6d',
                    format: 'iframe',
                    height: 90,
                    width: 728,
                    params: {},
                  };
                </script>
                <script src="https://www.highperformanceformat.com/559c9217d12903a1579318d7e2fefb6d/invoke.js"></script>
              </div>
            </div>
          </div>
        </section>
`;
  const socialBarScriptTag = `    <script src="${socialBarScriptUrl}"></script>\n`;
  const smartLinkMarkup = `        <div class="smartlink-footer">
          <a class="smartlink-chip" href="${smartLinkUrl}" target="_blank" rel="nofollow sponsored noopener noreferrer">Sponsored Offer</a>
        </div>
`;

  app.use(express.json({ limit: '1mb' }));

  app.use((req, res, next) => {
    const hostHeader = String(req.headers.host || '');
    const hostname = hostHeader.split(':')[0].toLowerCase();
    if (hostname && !primaryHosts.has(hostname)) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    next();
  });

  app.use((req, res, next) => {
    if ((req.method === 'GET' || req.method === 'HEAD') && !req.path.startsWith('/api/')) {
      res.setHeader('X-Robots-Tag', 'max-image-preview:large');
    }
    next();
  });

  const hasStaticIndexPage = (requestPath: string) => {
    const relativePath = requestPath.replace(/^\/+/, '');
    return staticRoots.some((root) => existsSync(path.join(root, relativePath, 'index.html')));
  };

  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (req.path.startsWith('/api/')) return next();

    const requestPath = decodeURIComponent(req.path);
    const query = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';

    if (requestPath === '/index.html') {
      res.redirect(308, `/${query}`);
      return;
    }

    if (requestPath.endsWith('/index.html')) {
      res.redirect(308, `${requestPath.slice(0, -'index.html'.length)}${query}`);
      return;
    }

    if (requestPath !== '/' && !requestPath.endsWith('/') && hasStaticIndexPage(requestPath)) {
      res.redirect(308, `${requestPath}/${query}`);
      return;
    }

    next();
  });

  app.post('/api/analyze-url', async (req, res) => {
    const { url, includePerformance, includeSeoSuggestions } = req.body ?? {};

    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'URL is required' });
    }

    try {
      const data = await analyzeSite(url, {
        includePerformance: includePerformance !== false,
        includeSeoSuggestions: includeSeoSuggestions !== false,
      });
      res.json(data);
    } catch (error) {
      const message = getErrorMessage(error);
      console.error('Error fetching URL:', message);

      if (isBadUrl(error)) {
        return res.status(400).json({ error: 'The URL appears to be invalid. Please enter a full website URL.' });
      }

      return res.status(500).json({
        error: 'Failed to fetch website content. Make sure the URL is correct and accessible.',
      });
    }
  });

  app.post('/api/analyze-enrichment', async (req, res) => {
    const { url, title = '', metaDescription = '', h1s = [], bodyText = '' } = req.body ?? {};

    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'URL is required' });
    }

    try {
      const data = await fetchDeferredAuditData({
        url,
        title: typeof title === 'string' ? title : '',
        metaDescription: typeof metaDescription === 'string' ? metaDescription : '',
        h1s: Array.isArray(h1s) ? h1s.filter((item) => typeof item === 'string') : [],
        bodyText: typeof bodyText === 'string' ? bodyText : '',
      });
      res.json(data);
    } catch (error) {
      const message = getErrorMessage(error);
      console.error('Error enriching URL:', message);

      if (isBadUrl(error)) {
        return res.status(400).json({ error: 'The URL appears to be invalid. Please enter a full website URL.' });
      }

      return res.status(500).json({
        error: 'Failed to load the deferred performance and SEO data.',
      });
    }
  });

  app.get('/api/search-console-connect', async (req, res) => handleSearchConsoleConnect(req, res));
  app.get('/api/search-console-callback', async (req, res) => handleSearchConsoleCallback(req, res));
  app.get('/api/search-console-snapshot', async (req, res) => handleSearchConsoleSnapshot(req, res));
  app.post('/api/search-console-disconnect', async (req, res) => handleSearchConsoleDisconnect(req, res));
  app.get('/api/crux-insights', async (req, res) => handleCruxInsights(req, res));

  if (process.env.NODE_ENV !== 'production') {
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();

      const requestedPath = decodeURIComponent(req.path);
      const candidatePaths = [
        path.join(publicPath, requestedPath, 'index.html'),
        path.join(publicPath, requestedPath),
      ];

      for (const candidatePath of candidatePaths) {
        if (!candidatePath.endsWith('.html') || !existsSync(candidatePath)) continue;

        let html = readFileSync(candidatePath, 'utf8');

        if (html.includes('class="shell"') && html.includes('</main>') && !html.includes(inlineBannerContainerId)) {
          html = html.replace('</main>', `${autoAdSection}</main>`);
        }

        if (html.includes('class="shell"') && !html.includes(smartLinkUrl)) {
          if (html.includes('</footer>')) {
            html = html.replace('</footer>', `${smartLinkMarkup}</footer>`);
          } else if (html.includes('</main>')) {
            html = html.replace('</main>', `${smartLinkMarkup}</main>`);
          }
        }

        if (html.includes('class="shell"') && html.includes('</body>') && !html.includes(socialBarScriptUrl)) {
          html = html.replace('</body>', `${socialBarScriptTag}</body>`);
        }

        res.type('html').send(html);
        return;
      }

      next();
    });

    app.use(express.static(publicPath));

    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(publicPath));
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
