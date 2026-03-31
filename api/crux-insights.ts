export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { handleCruxInsights } = await import('../lib/crux.js');
  return handleCruxInsights(req, res);
}
