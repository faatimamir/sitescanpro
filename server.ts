import 'dotenv/config';
import express from 'express';
import { existsSync, readFileSync } from 'node:fs';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { analyzeSite } from './lib/analyze-site.js';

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
  const publicPath = path.join(process.cwd(), 'public');
  const adsterraScriptUrl = 'https://pl28932669.effectivegatecpm.com/c3/07/85/c30785c39ea7425699d6423fff302b85.js';
  const adsterraScriptTag = `    <script src="${adsterraScriptUrl}"></script>\n`;

  app.use(express.json({ limit: '1mb' }));

  app.post('/api/analyze-url', async (req, res) => {
    const { url } = req.body ?? {};

    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'URL is required' });
    }

    try {
      const data = await analyzeSite(url);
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
        if (!html.includes(adsterraScriptUrl) && html.includes('</body>')) {
          html = html.replace('</body>', `${adsterraScriptTag}</body>`);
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
    const distPath = path.join(process.cwd(), 'dist');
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
