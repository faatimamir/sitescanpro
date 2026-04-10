import axios from 'axios';

function getNs() {
  return process.env.COUNTAPI_NAMESPACE || 'sitescanpro';
}

function getKey() {
  return process.env.COUNTAPI_KEY || 'scan_clicks';
}

async function incrementCount() {
  const ns = getNs();
  const key = getKey();
  const url = `https://api.countapi.xyz/hit/${encodeURIComponent(ns)}/${encodeURIComponent(key)}`;
  const res = await axios.get(url, { timeout: 4000, validateStatus: () => true });
  const value = Number(res.data?.value);
  if (!Number.isFinite(value)) throw new Error('Bad counter response');
  return { namespace: ns, key, total: value } as const;
}

async function getCount() {
  const ns = getNs();
  const key = getKey();
  const url = `https://api.countapi.xyz/get/${encodeURIComponent(ns)}/${encodeURIComponent(key)}`;
  const res = await axios.get(url, { timeout: 4000, validateStatus: () => true });
  const value = Number(res.data?.value ?? 0);
  return { namespace: ns, key, total: Number.isFinite(value) ? value : 0 } as const;
}

export default async function handler(req: any, res: any) {
  try {
    if (req.method === 'POST') {
      const payload = await incrementCount();
      return res.status(200).json(payload);
    }

    if (req.method === 'GET') {
      const payload = await getCount();
      return res.status(200).json(payload);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err: any) {
    const message = err?.message || 'Failed to update counter';
    console.error('scan-clicks error:', message);
    return res.status(500).json({ error: message });
  }
}
