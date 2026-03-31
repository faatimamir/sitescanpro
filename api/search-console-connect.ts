export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { handleSearchConsoleConnect } = await import('../lib/search-console.js');
  return handleSearchConsoleConnect(req, res);
}
