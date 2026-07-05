import axios from 'axios';

type CaptureBody = {
  email?: string;
  url?: string;
  scanId?: string;
  hostname?: string;
  desktopScore?: number;
  mobileScore?: number;
  seoScore?: number;
  technicalScore?: number;
  criticalIssues?: number;
  recommendedIssues?: number;
};

function parseBody(input: unknown): CaptureBody {
  if (typeof input === 'string') {
    try {
      return JSON.parse(input) as CaptureBody;
    } catch {
      return {};
    }
  }

  if (input && typeof input === 'object') {
    return input as CaptureBody;
  }

  return {};
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = parseBody(req.body);
  const email = String(body.email || '').trim().toLowerCase();
  const url = String(body.url || '').trim();

  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ error: 'A valid email address is required.' });
  }

  if (!url) {
    return res.status(400).json({ error: 'A scanned URL is required.' });
  }

  const capturePayload = {
    email,
    url,
    scanId: String(body.scanId || ''),
    hostname: String(body.hostname || ''),
    desktopScore: Number(body.desktopScore || 0),
    mobileScore: Number(body.mobileScore || 0),
    seoScore: Number(body.seoScore || 0),
    technicalScore: Number(body.technicalScore || 0),
    criticalIssues: Number(body.criticalIssues || 0),
    recommendedIssues: Number(body.recommendedIssues || 0),
    source: 'sitescanpro-report-capture',
    capturedAt: new Date().toISOString(),
  };

  const webhookUrl = process.env.REPORT_CAPTURE_WEBHOOK_URL;

  try {
    if (!webhookUrl) {
      console.info('report-email-capture received without webhook:', capturePayload);
      return res.status(200).json({ ok: true, delivery: 'disabled' });
    }

    const webhookResponse = await axios.post(webhookUrl, capturePayload, {
      timeout: 5000,
      validateStatus: () => true,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (webhookResponse.status < 200 || webhookResponse.status >= 300) {
      throw new Error(`Capture webhook failed with status ${webhookResponse.status}`);
    }

    return res.status(200).json({ ok: true, delivery: 'webhook' });
  } catch (error: any) {
    const message = error?.message || 'Email capture failed.';
    console.error('report-email-capture error:', message);
    return res.status(500).json({ error: 'Could not capture the email request right now.' });
  }
}
