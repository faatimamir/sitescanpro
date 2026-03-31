import axios from 'axios';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

type SearchConsoleTokens = {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
};

type SearchConsoleSummary = {
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};

type SearchConsoleQueryRow = SearchConsoleSummary & {
  query: string;
};

type SearchConsoleInspection = {
  verdict: 'PASS' | 'FAIL' | 'NEUTRAL' | 'PARTIAL' | 'VERDICT_UNSPECIFIED' | null;
  coverageState: string | null;
  indexingState: string | null;
  robotsTxtState: string | null;
  pageFetchState: string | null;
  lastCrawlTime: string | null;
  googleCanonical: string | null;
  userCanonical: string | null;
  crawledAs: 'DESKTOP' | 'MOBILE' | 'CRAWLING_USER_AGENT_UNSPECIFIED' | null;
  inspectionResultLink: string | null;
};

type SearchConsoleSnapshot = {
  configured: boolean;
  connected: boolean;
  matched: boolean;
  property: string | null;
  propertyType: 'domain' | 'url-prefix' | null;
  dateRange: {
    startDate: string;
    endDate: string;
  } | null;
  summary: SearchConsoleSummary | null;
  topQueries: SearchConsoleQueryRow[];
  pageQueries: SearchConsoleQueryRow[];
  inspection: SearchConsoleInspection | null;
  error: string | null;
};

const SEARCH_CONSOLE_SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';
const SEARCH_CONSOLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SEARCH_CONSOLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const SEARCH_CONSOLE_SITES_URL = 'https://www.googleapis.com/webmasters/v3/sites';
const SEARCH_CONSOLE_INSPECTION_URL = 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect';
const SESSION_COOKIE_NAME = 'ssp_sc_session';
const STATE_COOKIE_NAME = 'ssp_sc_state';

function getSearchConsoleConfig() {
  const clientId = process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_ID || '';
  const clientSecret = process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_SECRET || '';
  const redirectUri = process.env.GOOGLE_SEARCH_CONSOLE_REDIRECT_URI || '';
  const sessionSecret = process.env.GOOGLE_SEARCH_CONSOLE_SESSION_SECRET || clientSecret;

  return {
    clientId,
    clientSecret,
    redirectUri,
    sessionSecret,
    configured: Boolean(clientId && clientSecret && redirectUri && sessionSecret),
  };
}

function buildCookie(name: string, value: string, options?: { maxAge?: number; httpOnly?: boolean }) {
  const parts = [`${name}=${value}`, 'Path=/', 'SameSite=Lax'];
  const secure = process.env.NODE_ENV === 'production';

  if (secure) parts.push('Secure');
  if (options?.httpOnly !== false) parts.push('HttpOnly');
  if (typeof options?.maxAge === 'number') {
    parts.push(`Max-Age=${Math.max(0, Math.floor(options.maxAge))}`);
  }

  return parts.join('; ');
}

function readCookies(req: any) {
  const rawCookie = String(req?.headers?.cookie || '');
  return rawCookie
    .split(';')
    .map((item) => item.trim())
    .filter(Boolean)
    .reduce<Record<string, string>>((acc, item) => {
      const separatorIndex = item.indexOf('=');
      if (separatorIndex === -1) return acc;
      const key = item.slice(0, separatorIndex).trim();
      const value = item.slice(separatorIndex + 1).trim();
      acc[key] = decodeURIComponent(value);
      return acc;
    }, {});
}

function appendCookies(res: any, cookies: string[]) {
  const existing = res.getHeader?.('Set-Cookie');
  const list = Array.isArray(existing) ? existing : existing ? [existing] : [];
  res.setHeader('Set-Cookie', [...list, ...cookies]);
}

function createEncryptionKey(secret: string) {
  return createHash('sha256').update(secret).digest();
}

function sealTokens(tokens: SearchConsoleTokens, secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', createEncryptionKey(secret), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(tokens), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [iv.toString('base64url'), tag.toString('base64url'), encrypted.toString('base64url')].join('.');
}

function openTokens(sealed: string, secret: string): SearchConsoleTokens | null {
  try {
    const [ivText, tagText, encryptedText] = sealed.split('.');
    if (!ivText || !tagText || !encryptedText) return null;

    const decipher = createDecipheriv(
      'aes-256-gcm',
      createEncryptionKey(secret),
      Buffer.from(ivText, 'base64url')
    );
    decipher.setAuthTag(Buffer.from(tagText, 'base64url'));

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedText, 'base64url')),
      decipher.final(),
    ]).toString('utf8');

    const parsed = JSON.parse(decrypted);
    if (
      typeof parsed?.accessToken !== 'string' ||
      typeof parsed?.refreshToken !== 'string' ||
      typeof parsed?.expiresAt !== 'number'
    ) {
      return null;
    }

    return parsed as SearchConsoleTokens;
  } catch {
    return null;
  }
}

function normalizeUrl(input: string) {
  const parsed = new URL(input);
  parsed.hash = '';
  return parsed.toString();
}

function normalizePrefixProperty(siteUrl: string) {
  const parsed = new URL(siteUrl);
  parsed.hash = '';
  if (!parsed.pathname.endsWith('/')) {
    parsed.pathname = `${parsed.pathname}/`;
  }
  return parsed.toString();
}

function getQueryParam(req: any, key: string) {
  const value = req?.query?.[key];
  if (Array.isArray(value)) return value[0] || '';
  return typeof value === 'string' ? value : '';
}

function redirect(res: any, statusCode: number, location: string) {
  if (typeof res.redirect === 'function') {
    return res.redirect(statusCode, location);
  }
  res.statusCode = statusCode;
  res.setHeader('Location', location);
  res.end();
}

function json(res: any, statusCode: number, payload: unknown) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(statusCode).json(payload);
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function html(res: any, statusCode: number, body: string) {
  if (typeof res.status === 'function' && typeof res.send === 'function') {
    return res.status(statusCode).send(body);
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(body);
}

async function exchangeCodeForTokens(code: string) {
  const config = getSearchConsoleConfig();
  const response = await axios.post(
    SEARCH_CONSOLE_TOKEN_URL,
    new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: 'authorization_code',
    }).toString(),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      timeout: 15000,
    }
  );

  return response.data || {};
}

async function refreshAccessToken(refreshToken: string) {
  const config = getSearchConsoleConfig();
  const response = await axios.post(
    SEARCH_CONSOLE_TOKEN_URL,
    new URLSearchParams({
      refresh_token: refreshToken,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      grant_type: 'refresh_token',
    }).toString(),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      timeout: 15000,
    }
  );

  return response.data || {};
}

async function listAccessibleSites(accessToken: string) {
  const response = await axios.get(SEARCH_CONSOLE_SITES_URL, {
    timeout: 15000,
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return Array.isArray(response.data?.siteEntry) ? response.data.siteEntry : [];
}

function matchProperty(siteEntries: Array<{ siteUrl?: string }>, scannedUrl: string) {
  const normalized = normalizeUrl(scannedUrl);
  const parsedUrl = new URL(normalized);

  const prefixMatches = siteEntries
    .map((entry) => String(entry.siteUrl || ''))
    .filter((siteUrl) => siteUrl.startsWith('http'))
    .map((siteUrl) => normalizePrefixProperty(siteUrl))
    .filter((siteUrl) => normalized.startsWith(siteUrl))
    .sort((a, b) => b.length - a.length);

  if (prefixMatches.length > 0) {
    return {
      property: prefixMatches[0],
      propertyType: 'url-prefix' as const,
    };
  }

  const domainMatches = siteEntries
    .map((entry) => String(entry.siteUrl || ''))
    .filter((siteUrl) => siteUrl.startsWith('sc-domain:'))
    .filter((siteUrl) => {
      const domain = siteUrl.replace(/^sc-domain:/, '').toLowerCase();
      const hostname = parsedUrl.hostname.toLowerCase();
      return hostname === domain || hostname.endsWith(`.${domain}`);
    })
    .sort((a, b) => b.length - a.length);

  if (domainMatches.length > 0) {
    return {
      property: domainMatches[0],
      propertyType: 'domain' as const,
    };
  }

  return {
    property: null,
    propertyType: null,
  };
}

function formatSearchConsoleDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function getDefaultDateRange() {
  const end = new Date();
  end.setDate(end.getDate() - 1);
  const start = new Date(end);
  start.setDate(start.getDate() - 27);

  return {
    startDate: formatSearchConsoleDate(start),
    endDate: formatSearchConsoleDate(end),
  };
}

async function querySearchAnalytics(accessToken: string, property: string, body: Record<string, unknown>) {
  const response = await axios.post(
    `${SEARCH_CONSOLE_SITES_URL}/${encodeURIComponent(property)}/searchAnalytics/query`,
    body,
    {
      timeout: 20000,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    }
  );

  return response.data || {};
}

async function inspectUrl(accessToken: string, property: string, inspectionUrl: string) {
  const response = await axios.post(
    SEARCH_CONSOLE_INSPECTION_URL,
    {
      inspectionUrl,
      siteUrl: property,
      languageCode: 'en-US',
    },
    {
      timeout: 20000,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    }
  );

  return response.data || {};
}

function toSummary(row: any): SearchConsoleSummary {
  return {
    clicks: typeof row?.clicks === 'number' ? row.clicks : 0,
    impressions: typeof row?.impressions === 'number' ? row.impressions : 0,
    ctr: typeof row?.ctr === 'number' ? row.ctr : 0,
    position: typeof row?.position === 'number' ? row.position : 0,
  };
}

function toQueryRows(rows: any[]): SearchConsoleQueryRow[] {
  return rows
    .filter((row) => Array.isArray(row?.keys) && typeof row.keys[0] === 'string')
    .map((row) => ({
      query: row.keys[0],
      clicks: typeof row?.clicks === 'number' ? row.clicks : 0,
      impressions: typeof row?.impressions === 'number' ? row.impressions : 0,
      ctr: typeof row?.ctr === 'number' ? row.ctr : 0,
      position: typeof row?.position === 'number' ? row.position : 0,
    }));
}

function toInspection(result: any): SearchConsoleInspection | null {
  const inspection = result?.inspectionResult;
  const indexStatus = inspection?.indexStatusResult;

  if (!inspection && !indexStatus) return null;

  return {
    verdict: typeof indexStatus?.verdict === 'string' ? indexStatus.verdict : null,
    coverageState: typeof indexStatus?.coverageState === 'string' ? indexStatus.coverageState : null,
    indexingState: typeof indexStatus?.indexingState === 'string' ? indexStatus.indexingState : null,
    robotsTxtState: typeof indexStatus?.robotsTxtState === 'string' ? indexStatus.robotsTxtState : null,
    pageFetchState: typeof indexStatus?.pageFetchState === 'string' ? indexStatus.pageFetchState : null,
    lastCrawlTime: typeof indexStatus?.lastCrawlTime === 'string' ? indexStatus.lastCrawlTime : null,
    googleCanonical: typeof indexStatus?.googleCanonical === 'string' ? indexStatus.googleCanonical : null,
    userCanonical: typeof indexStatus?.userCanonical === 'string' ? indexStatus.userCanonical : null,
    crawledAs: typeof indexStatus?.crawledAs === 'string' ? indexStatus.crawledAs : null,
    inspectionResultLink: typeof inspection?.inspectionResultLink === 'string' ? inspection.inspectionResultLink : null,
  };
}

async function buildSnapshot(accessToken: string, scannedUrl: string): Promise<SearchConsoleSnapshot> {
  const dateRange = getDefaultDateRange();
  const siteEntries = await listAccessibleSites(accessToken);
  const matched = matchProperty(siteEntries, scannedUrl);

  if (!matched.property) {
    return {
      configured: true,
      connected: true,
      matched: false,
      property: null,
      propertyType: null,
      dateRange,
      summary: null,
      topQueries: [],
      pageQueries: [],
      inspection: null,
      error: 'No verified Search Console property matched this scanned URL.',
    };
  }

  const normalizedUrl = normalizeUrl(scannedUrl);
  const [summaryResponse, topQueriesResponse, pageQueriesResponse, inspectionResponse] = await Promise.all([
    querySearchAnalytics(accessToken, matched.property, {
      ...dateRange,
      rowLimit: 1,
    }),
    querySearchAnalytics(accessToken, matched.property, {
      ...dateRange,
      dimensions: ['query'],
      rowLimit: 10,
    }),
    querySearchAnalytics(accessToken, matched.property, {
      ...dateRange,
      dimensions: ['query'],
      rowLimit: 10,
      dimensionFilterGroups: [
        {
          filters: [
            {
              dimension: 'page',
              operator: 'equals',
              expression: normalizedUrl,
            },
          ],
        },
      ],
    }).catch(() => ({ rows: [] })),
    inspectUrl(accessToken, matched.property, normalizedUrl).catch(() => null),
  ]);

  return {
    configured: true,
    connected: true,
    matched: true,
    property: matched.property,
    propertyType: matched.propertyType,
    dateRange,
    summary: Array.isArray(summaryResponse?.rows) && summaryResponse.rows[0] ? toSummary(summaryResponse.rows[0]) : {
      clicks: 0,
      impressions: 0,
      ctr: 0,
      position: 0,
    },
    topQueries: toQueryRows(Array.isArray(topQueriesResponse?.rows) ? topQueriesResponse.rows : []),
    pageQueries: toQueryRows(Array.isArray(pageQueriesResponse?.rows) ? pageQueriesResponse.rows : []),
    inspection: toInspection(inspectionResponse),
    error: null,
  };
}

async function getSessionFromRequest(req: any) {
  const config = getSearchConsoleConfig();
  if (!config.configured) {
    return {
      configured: false,
      tokens: null as SearchConsoleTokens | null,
      cookiesToSet: [] as string[],
    };
  }

  const cookies = readCookies(req);
  const sealedSession = cookies[SESSION_COOKIE_NAME];
  const existing = sealedSession ? openTokens(sealedSession, config.sessionSecret) : null;

  if (!existing) {
    return {
      configured: true,
      tokens: null as SearchConsoleTokens | null,
      cookiesToSet: sealedSession ? [buildCookie(SESSION_COOKIE_NAME, '', { maxAge: 0 })] : [],
    };
  }

  if (existing.expiresAt > Date.now() + 60_000) {
    return {
      configured: true,
      tokens: existing,
      cookiesToSet: [] as string[],
    };
  }

  try {
    const refreshed = await refreshAccessToken(existing.refreshToken);
    const nextTokens: SearchConsoleTokens = {
      accessToken: String(refreshed.access_token || ''),
      refreshToken: existing.refreshToken,
      expiresAt: Date.now() + (Number(refreshed.expires_in) || 3600) * 1000,
    };

    return {
      configured: true,
      tokens: nextTokens,
      cookiesToSet: [buildCookie(SESSION_COOKIE_NAME, encodeURIComponent(sealTokens(nextTokens, config.sessionSecret)), { maxAge: 60 * 60 * 24 * 30 })],
    };
  } catch {
    return {
      configured: true,
      tokens: null as SearchConsoleTokens | null,
      cookiesToSet: [buildCookie(SESSION_COOKIE_NAME, '', { maxAge: 0 })],
    };
  }
}

function renderCallbackHtml(type: 'search-console-connected' | 'search-console-error', message: string) {
  const safeMessage = message.replace(/[<>&]/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[char] || char));
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Search Console Connection</title>
    <style>
      body { font-family: Arial, sans-serif; background: #f8fafc; color: #0f172a; display: grid; place-items: center; min-height: 100vh; margin: 0; }
      .card { background: white; border-radius: 18px; padding: 28px; max-width: 420px; box-shadow: 0 20px 50px rgba(15, 23, 42, 0.08); text-align: center; }
      h1 { margin: 0 0 12px; font-size: 24px; }
      p { margin: 0; line-height: 1.6; color: #475569; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>${type === 'search-console-connected' ? 'Connection complete' : 'Connection failed'}</h1>
      <p>${safeMessage}</p>
    </div>
    <script>
      if (window.opener) {
        window.opener.postMessage({ type: '${type}' }, window.location.origin);
      }
      window.setTimeout(() => window.close(), 500);
    </script>
  </body>
</html>`;
}

export async function handleSearchConsoleConnect(req: any, res: any) {
  const config = getSearchConsoleConfig();
  if (!config.configured) {
    return html(res, 503, renderCallbackHtml('search-console-error', 'Search Console is not enabled for this app yet.'));
  }

  const state = randomBytes(18).toString('base64url');
  appendCookies(res, [buildCookie(STATE_COOKIE_NAME, encodeURIComponent(state), { maxAge: 600 })]);

  const authUrl = new URL(SEARCH_CONSOLE_AUTH_URL);
  authUrl.searchParams.set('client_id', config.clientId);
  authUrl.searchParams.set('redirect_uri', config.redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', SEARCH_CONSOLE_SCOPE);
  authUrl.searchParams.set('access_type', 'offline');
  authUrl.searchParams.set('include_granted_scopes', 'true');
  authUrl.searchParams.set('prompt', 'consent');
  authUrl.searchParams.set('state', state);

  return redirect(res, 302, authUrl.toString());
}

export async function handleSearchConsoleCallback(req: any, res: any) {
  const config = getSearchConsoleConfig();
  const cookies = readCookies(req);
  const state = getQueryParam(req, 'state');
  const code = getQueryParam(req, 'code');
  const error = getQueryParam(req, 'error');

  appendCookies(res, [buildCookie(STATE_COOKIE_NAME, '', { maxAge: 0 })]);

  if (!config.configured) {
    return html(res, 503, renderCallbackHtml('search-console-error', 'Search Console is not enabled for this app yet.'));
  }

  if (error) {
    return html(res, 400, renderCallbackHtml('search-console-error', 'The Search Console connection was canceled or denied.'));
  }

  if (!state || !cookies[STATE_COOKIE_NAME] || cookies[STATE_COOKIE_NAME] !== state || !code) {
    return html(res, 400, renderCallbackHtml('search-console-error', 'The Search Console connection could not be verified.'));
  }

  try {
    const tokens = await exchangeCodeForTokens(code);
    const refreshToken = String(tokens.refresh_token || '');
    const accessToken = String(tokens.access_token || '');

    if (!accessToken || !refreshToken) {
      return html(res, 400, renderCallbackHtml('search-console-error', 'Google did not return the access needed to finish the connection.'));
    }

    const session: SearchConsoleTokens = {
      accessToken,
      refreshToken,
      expiresAt: Date.now() + (Number(tokens.expires_in) || 3600) * 1000,
    };

    appendCookies(res, [
      buildCookie(
        SESSION_COOKIE_NAME,
        encodeURIComponent(sealTokens(session, config.sessionSecret)),
        { maxAge: 60 * 60 * 24 * 30 }
      ),
    ]);

    return html(res, 200, renderCallbackHtml('search-console-connected', 'Search Console is now connected. This window will close automatically.'));
  } catch {
    return html(res, 500, renderCallbackHtml('search-console-error', 'The Search Console connection could not be completed right now.'));
  }
}

export async function handleSearchConsoleSnapshot(req: any, res: any) {
  const url = getQueryParam(req, 'url');

  if (!url) {
    return json(res, 400, { error: 'URL is required.' });
  }

  try {
    const normalizedUrl = normalizeUrl(url);
    const session = await getSessionFromRequest(req);

    if (session.cookiesToSet.length > 0) {
      appendCookies(res, session.cookiesToSet);
    }

    if (!session.configured) {
      return json(res, 200, {
        configured: false,
        connected: false,
        matched: false,
        property: null,
        propertyType: null,
        dateRange: null,
        summary: null,
        topQueries: [],
        pageQueries: [],
        inspection: null,
        error: null,
      } satisfies SearchConsoleSnapshot);
    }

    if (!session.tokens) {
      return json(res, 200, {
        configured: true,
        connected: false,
        matched: false,
        property: null,
        propertyType: null,
        dateRange: null,
        summary: null,
        topQueries: [],
        pageQueries: [],
        inspection: null,
        error: null,
      } satisfies SearchConsoleSnapshot);
    }

    const snapshot = await buildSnapshot(session.tokens.accessToken, normalizedUrl);
    return json(res, 200, snapshot);
  } catch {
    return json(res, 500, {
      configured: true,
      connected: true,
      matched: false,
      property: null,
      propertyType: null,
      dateRange: null,
      summary: null,
      topQueries: [],
      pageQueries: [],
      inspection: null,
      error: 'Traffic insights could not be loaded right now.',
    } satisfies SearchConsoleSnapshot);
  }
}

export async function handleSearchConsoleDisconnect(_req: any, res: any) {
  appendCookies(res, [buildCookie(SESSION_COOKIE_NAME, '', { maxAge: 0 })]);
  return json(res, 200, { ok: true });
}
