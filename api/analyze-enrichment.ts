function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  return 'Unknown error';
}

function isBadUrl(error: unknown) {
  return error instanceof Error && /invalid url/i.test(error.message);
}

function normalizePerformanceStrategy(value: unknown) {
  if (value === 'desktop' || value === 'mobile' || value === 'all') {
    return value;
  }
  return 'desktop';
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body ?? {};
  const { url, title = '', metaDescription = '', h1s = [], bodyText = '', includeSeoSuggestions, includePerformance, performanceStrategy } = body;

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'URL is required' });
  }

  try {
    const { fetchDeferredAuditData } = await import('../lib/analyze-site.js');
    const data = await fetchDeferredAuditData({
      url,
      title: typeof title === 'string' ? title : '',
      metaDescription: typeof metaDescription === 'string' ? metaDescription : '',
      h1s: Array.isArray(h1s) ? h1s.filter((item) => typeof item === 'string') : [],
      bodyText: typeof bodyText === 'string' ? bodyText : '',
      includePerformance: includePerformance !== false,
      includeSeoSuggestions: includeSeoSuggestions !== false,
      performanceStrategy: normalizePerformanceStrategy(performanceStrategy),
    });
    return res.status(200).json(data);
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
}
