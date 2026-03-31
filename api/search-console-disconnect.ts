export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { handleSearchConsoleDisconnect } = await import('../lib/search-console.js');
  return handleSearchConsoleDisconnect(req, res);
}
