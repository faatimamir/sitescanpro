import 'dotenv/config';
import express from 'express';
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
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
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
