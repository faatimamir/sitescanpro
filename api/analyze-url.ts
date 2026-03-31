function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  return 'Unknown error';
}

function isBadUrl(error: unknown) {
  return error instanceof Error && /invalid url/i.test(error.message);
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body ?? {};
  const { url, includePerformance, includeSeoSuggestions } = body;

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'URL is required' });
  }

  try {
    const { analyzeSite } = await import('../lib/analyze-site.js');
    const data = await analyzeSite(url, {
      includePerformance: includePerformance !== false,
      includeSeoSuggestions: includeSeoSuggestions !== false,
    });
    return res.status(200).json(data);
  } catch (error) {
    const message = getErrorMessage(error);
    console.error('Error fetching URL:', message);
    const detailSuffix = message && message !== 'Unknown error' ? ` Reason: ${message.slice(0, 180)}` : '';

    if (isBadUrl(error)) {
      return res.status(400).json({ error: 'The URL appears to be invalid. Please enter a full website URL.' });
    }

    return res.status(500).json({
      error: `Failed to fetch website content. Make sure the URL is correct and accessible.${detailSuffix}`,
    });
  }
}
