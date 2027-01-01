import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const TABLE = 'sitescan_provider_keys';
const EMPTY_STORE = { version: 1, selectedId: '', updatedAt: '', profiles: [] };

function json(res: any, status: number, payload: unknown) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json(payload);
}

function getConfig() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const encryptionHex = process.env.SITESCAN_PROVIDER_ENCRYPTION_KEY || process.env.PROVIDER_ENCRYPTION_KEY || '';
  if (!url || !publishableKey || !/^[a-f0-9]{64}$/i.test(encryptionHex)) {
    throw new Error('Provider credential storage is not configured.');
  }
  return { url: url.replace(/\/$/, ''), publishableKey, encryptionKey: Buffer.from(encryptionHex, 'hex') };
}

async function authenticate(req: any, config: ReturnType<typeof getConfig>) {
  const authorization = String(req.headers?.authorization || '');
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return null;
  const response = await fetch(`${config.url}/auth/v1/user`, {
    headers: { apikey: config.publishableKey, Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!response.ok) return null;
  const user = await response.json();
  return typeof user?.id === 'string' ? { id: user.id, token } : null;
}

function restHeaders(config: ReturnType<typeof getConfig>, token: string, extra: Record<string, string> = {}) {
  return {
    apikey: config.publishableKey,
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

function sanitizeStore(raw: any) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.profiles) || raw.profiles.length > 12) {
    throw new Error('Invalid provider settings.');
  }
  const profiles = raw.profiles.map((profile: any) => {
    if (!profile || typeof profile !== 'object') throw new Error('Invalid provider profile.');
    const key = typeof profile.key === 'string' ? profile.key : '';
    const id = typeof profile.id === 'string' ? profile.id.slice(0, 120) : '';
    const name = typeof profile.name === 'string' ? profile.name.slice(0, 80) : 'LLM setup';
    const model = typeof profile.model === 'string' ? profile.model.slice(0, 200) : '';
    const router = typeof profile.router === 'string' ? profile.router.slice(0, 2048) : '';
    if (!id || key.length > 8192 || !key) throw new Error('A provider profile is missing its API key.');
    return { id, name, key, model, router, runner: profile.runner === true, updatedAt: new Date().toISOString() };
  });
  const selectedId = typeof raw.selectedId === 'string' && profiles.some((p: any) => p.id === raw.selectedId)
    ? raw.selectedId
    : '';
  return { version: 1, selectedId, updatedAt: new Date().toISOString(), profiles };
}

function encrypt(value: unknown, key: Buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return {
    iv: iv.toString('base64url'),
    ciphertext: ciphertext.toString('base64url'),
    auth_tag: cipher.getAuthTag().toString('base64url'),
  };
}

function decrypt(row: any, key: Buffer) {
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(row.iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(row.auth_tag, 'base64url'));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(row.ciphertext, 'base64url')),
    decipher.final(),
  ]).toString('utf8');
  return sanitizeStore(JSON.parse(plaintext));
}

export default async function handler(req: any, res: any) {
  if (!['GET', 'PUT', 'DELETE'].includes(req.method)) {
    res.setHeader('Allow', 'GET, PUT, DELETE');
    return json(res, 405, { error: 'Method not allowed' });
  }

  try {
    const config = getConfig();
    const session = await authenticate(req, config);
    if (!session) return json(res, 401, { error: 'Please sign in again to manage saved provider keys.' });

    const endpoint = `${config.url}/rest/v1/${TABLE}`;
    const userFilter = `?select=ciphertext,iv,auth_tag&user_id=eq.${encodeURIComponent(session.id)}`;

    if (req.method === 'GET') {
      const response = await fetch(endpoint + userFilter, {
        headers: restHeaders(config, session.token),
        cache: 'no-store',
      });
      if (!response.ok) return json(res, 502, { error: 'Could not load saved provider settings.' });
      const rows = await response.json();
      if (!Array.isArray(rows) || !rows.length) return json(res, 200, EMPTY_STORE);
      try {
        return json(res, 200, decrypt(rows[0], config.encryptionKey));
      } catch {
        return json(res, 500, { error: 'Saved provider settings could not be decrypted. Please save your provider key again.' });
      }
    }

    if (req.method === 'DELETE') {
      const response = await fetch(endpoint + `?user_id=eq.${encodeURIComponent(session.id)}`, {
        method: 'DELETE',
        headers: restHeaders(config, session.token, { Prefer: 'return=minimal' }),
      });
      if (!response.ok) return json(res, 502, { error: 'Could not delete saved provider settings.' });
      return json(res, 200, EMPTY_STORE);
    }

    const rawBody = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    if (Buffer.byteLength(JSON.stringify(rawBody), 'utf8') > 65536) {
      return json(res, 413, { error: 'Provider settings are too large.' });
    }
    const store = sanitizeStore(rawBody);
    if (!store.profiles.length) {
      const response = await fetch(endpoint + `?user_id=eq.${encodeURIComponent(session.id)}`, {
        method: 'DELETE',
        headers: restHeaders(config, session.token, { Prefer: 'return=minimal' }),
      });
      if (!response.ok) return json(res, 502, { error: 'Could not remove saved provider settings.' });
      return json(res, 200, EMPTY_STORE);
    }

    const encrypted = encrypt(store, config.encryptionKey);
    const response = await fetch(endpoint + '?on_conflict=user_id', {
      method: 'POST',
      headers: restHeaders(config, session.token, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify({ user_id: session.id, ...encrypted, updated_at: new Date().toISOString() }),
    });
    if (!response.ok) return json(res, 502, { error: 'Could not securely save provider settings.' });
    return json(res, 200, { saved: true, updatedAt: store.updatedAt });
  } catch (error) {
    console.error('Provider key vault error:', error instanceof Error ? error.message : 'Unknown error');
    return json(res, 500, { error: error instanceof Error ? error.message : 'Provider key storage failed.' });
  }
}
