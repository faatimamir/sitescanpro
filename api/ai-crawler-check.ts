import axios from 'axios';
import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';

const MAX_ROBOTS_BYTES = 512 * 1024;
const BOT_AGENTS = [
  { name: 'GPTBot', agent: 'GPTBot', purpose: 'OpenAI crawler used to discover web content for model-related purposes.' },
  { name: 'ClaudeBot', agent: 'ClaudeBot', purpose: 'Anthropic crawler used to collect publicly available web content.' },
  { name: 'PerplexityBot', agent: 'PerplexityBot', purpose: 'Perplexity crawler used to discover and fetch web pages for search.' },
  { name: 'Googlebot', agent: 'Googlebot', purpose: 'Google Search crawler. This is the relevant Google token for Search crawling.' },
  { name: 'Bingbot', agent: 'bingbot', purpose: 'Microsoft Bing crawler.' },
  { name: 'Google-Extended', agent: 'Google-Extended', purpose: 'Controls certain Google AI uses of content; it is not the Google Search crawler.' },
];

function isPublicIp(address: string) {
  const family = net.isIP(address);
  if (family === 4) {
    const parts = address.split('.').map(Number);
    const [a, b, c] = parts;
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && (b === 168 || (b === 0 && c === 0) || (b === 0 && c === 2) || (b === 88 && c === 99) || (b === 2 && c === 0))) return false;
    if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
    if (a === 203 && b === 0 && c === 113) return false;
    return true;
  }
  if (family === 6) {
    const value = address.toLowerCase();
    if (value.startsWith('::ffff:') || value === '::' || value === '::1') return false;
    // Permit only globally-routable 2000::/3 addresses; exclude documentation space.
    if (!/^2[0-9a-f]{3}:/.test(value)) return false;
    if (value.startsWith('2001:db8:')) return false;
    return true;
  }
  return false;
}

async function resolvePublicHost(hostname: string) {
  if (net.isIP(hostname)) throw new Error('Enter a public domain name, not an IP address.');
  const records = await dns.lookup(hostname, { all: true, verbatim: true });
  if (!records.length || records.some((record) => !isPublicIp(record.address))) {
    throw new Error('This hostname does not resolve exclusively to public IP addresses.');
  }
  return records[0];
}

function parseRobots(text: string) {
  const groups: Array<{ agents: string[]; rules: Array<{ type: 'allow' | 'disallow'; path: string }> }> = [];
  let current: { agents: string[]; rules: Array<{ type: 'allow' | 'disallow'; path: string }> | null } = { agents: [], rules: [] };

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.split('#')[0].trim();
    if (!line) continue;
    const colon = line.indexOf(':');
    if (colon < 0) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    if (key === 'user-agent') {
      if (current.rules && current.agents.length && current.rules.length) {
        groups.push({ agents: current.agents, rules: current.rules });
        current = { agents: [], rules: [] };
      } else if (current.agents.length && current.rules && current.rules.length === 0) {
        // Consecutive user-agent lines belong to the same group.
      }
      current.agents.push(value.toLowerCase());
      if (!current.rules) current.rules = [];
    } else if ((key === 'allow' || key === 'disallow') && current.agents.length && value && current.rules) {
      current.rules.push({ type: key, path: value });
    }
  }
  if (current.agents.length && current.rules) groups.push({ agents: current.agents, rules: current.rules });
  return groups;
}

function evaluateAgent(groups: ReturnType<typeof parseRobots>, agent: string, targetPath: string) {
  const matching = groups
    .map((group) => ({
      ...group,
      specificity: Math.max(0, ...group.agents.filter((token) => token === '*' || agent.toLowerCase().includes(token)).map((token) => token === '*' ? 0 : token.length)),
    }))
    .filter((group) => group.specificity >= 0 && group.agents.some((token) => token === '*' || agent.toLowerCase().includes(token)))
    .sort((a, b) => b.specificity - a.specificity);

  if (!matching.length) return { status: 'allowed' as const, matchedRule: 'No matching rule; no robots.txt restriction found.' };
  const bestSpecificity = matching[0].specificity;
  const rules = matching.filter((group) => group.specificity === bestSpecificity).flatMap((group) => group.rules);
  const applicable = rules
    .filter((rule) => targetPath.startsWith(rule.path))
    .sort((a, b) => b.path.length - a.path.length || (a.type === 'allow' ? -1 : 1));
  if (!applicable.length) return { status: 'allowed' as const, matchedRule: 'No matching Disallow rule.' };
  const winner = applicable[0];
  return {
    status: winner.type === 'allow' ? 'allowed' as const : 'blocked' as const,
    matchedRule: `${winner.type.toUpperCase()}: ${winner.path}`,
  };
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body ?? {};
    const input = typeof body.url === 'string' ? body.url.trim() : '';
    if (!input || input.length > 2048) return res.status(400).json({ error: 'Enter a valid website URL.' });

    let target: URL;
    try {
      target = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
    } catch {
      return res.status(400).json({ error: 'Enter a valid website URL, such as https://example.com/page.' });
    }
    if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password || !target.hostname || target.hostname === 'localhost') {
      return res.status(400).json({ error: 'Only public HTTP and HTTPS website URLs are supported.' });
    }
    if ((target.protocol === 'https:' && target.port && target.port !== '443') || (target.protocol === 'http:' && target.port && target.port !== '80')) {
      return res.status(400).json({ error: 'Custom ports are not supported.' });
    }

    const resolved = await resolvePublicHost(target.hostname);
    const lookup = (_hostname: string, _options: unknown, callback: (error: NodeJS.ErrnoException | null, address: string, family: number) => void) => {
      callback(null, resolved.address, net.isIP(resolved.address));
    };
    const protocolAgent = target.protocol === 'https:'
      ? new https.Agent({ lookup: lookup as any, keepAlive: false })
      : new http.Agent({ lookup: lookup as any, keepAlive: false });
    const robotsUrl = `${target.origin}/robots.txt`;

    let response;
    try {
      response = await axios.get(robotsUrl, {
        timeout: 9000,
        maxRedirects: 0,
        maxContentLength: MAX_ROBOTS_BYTES,
        maxBodyLength: MAX_ROBOTS_BYTES,
        responseType: 'text',
        validateStatus: () => true,
        httpAgent: target.protocol === 'http:' ? protocolAgent : undefined,
        httpsAgent: target.protocol === 'https:' ? protocolAgent : undefined,
        headers: { 'User-Agent': 'SiteScanPro-AICrawlerChecker/1.0' },
      });
    } finally {
      protocolAgent.destroy();
    }

    const statusCode = response.status;
    if (statusCode >= 300 && statusCode < 400) {
      return res.status(200).json({
        url: target.toString(),
        robotsUrl,
        robotsStatus: statusCode,
        robotsState: 'redirect',
        message: 'robots.txt redirects. Check the final canonical host manually; this checker does not follow redirects.',
        results: BOT_AGENTS.map((bot) => ({ ...bot, status: 'unknown', matchedRule: 'Redirect not followed.' })),
      });
    }
    if (statusCode === 401 || statusCode === 403) {
      return res.status(200).json({
        url: target.toString(),
        robotsUrl,
        robotsStatus: statusCode,
        robotsState: 'unavailable',
        message: 'robots.txt could not be read because the server returned an access-denied response.',
        results: BOT_AGENTS.map((bot) => ({ ...bot, status: 'unknown', matchedRule: 'robots.txt is not publicly readable.' })),
      });
    }
    if (statusCode === 404 || statusCode === 410) {
      return res.status(200).json({
        url: target.toString(),
        robotsUrl,
        robotsStatus: statusCode,
        robotsState: 'missing',
        message: 'No robots.txt file was found. No robots.txt restrictions were detected for these agents.',
        results: BOT_AGENTS.map((bot) => ({ ...bot, status: 'allowed', matchedRule: 'No robots.txt file found.' })),
      });
    }
    if (statusCode < 200 || statusCode >= 300) {
      return res.status(200).json({
        url: target.toString(),
        robotsUrl,
        robotsStatus: statusCode,
        robotsState: 'error',
        message: `The server returned HTTP ${statusCode} for robots.txt. Bot access could not be determined.`,
        results: BOT_AGENTS.map((bot) => ({ ...bot, status: 'unknown', matchedRule: 'Could not read robots.txt.' })),
      });
    }

    const robotsText = typeof response.data === 'string' ? response.data : String(response.data ?? '');
    const groups = parseRobots(robotsText);
    const targetPath = `${target.pathname || '/'}${target.search}`;
    return res.status(200).json({
      url: target.toString(),
      robotsUrl,
      robotsStatus: statusCode,
      robotsState: 'found',
      message: 'Results show how the published robots.txt rules apply to the requested URL path.',
      results: BOT_AGENTS.map((bot) => ({
        ...bot,
        ...evaluateAgent(groups, bot.agent, targetPath),
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'The crawler check could not be completed.';
    const status = /public IP|public domain|custom ports|valid website|supported/i.test(message) ? 400 : 502;
    return res.status(status).json({ error: message });
  }
}
