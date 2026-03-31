import axios from 'axios';

type CruxDevice = 'desktop' | 'mobile';
type CruxScope = 'url' | 'origin';
type CruxMetricKey = 'lcp' | 'inp' | 'cls' | 'ttfb';
type CruxStatus = 'good' | 'needs-improvement' | 'poor' | 'unknown';

type CruxApiHistogramBin = {
  start?: number;
  end?: number;
  density?: number;
};

type CruxApiMetric = {
  histogram?: CruxApiHistogramBin[];
  percentiles?: {
    p75?: number;
  };
};

type CruxApiMetricHistory = {
  percentilesTimeseries?: {
    p75s?: Array<number | null>;
  };
};

type CruxSnapshot = {
  configured: boolean;
  found: boolean;
  device: CruxDevice;
  scope: CruxScope | null;
  scopeLabel: string | null;
  periodLabel: string | null;
  metrics: Record<CruxMetricKey, CruxMetricSnapshot | null>;
  error: string | null;
};

type CruxMetricSnapshot = {
  id: CruxMetricKey;
  label: string;
  unit: 'ms' | 'score';
  p75: number | null;
  status: CruxStatus;
  goodShare: number | null;
  needsShare: number | null;
  poorShare: number | null;
  trend: 'improving' | 'stable' | 'worsening' | 'unknown';
  history: Array<{
    label: string;
    p75: number | null;
  }>;
};

type CruxMetricDefinition = {
  id: CruxMetricKey;
  apiName: string;
  label: string;
  unit: 'ms' | 'score';
  goodMax: number;
  needsMax: number;
  trendTolerance: number;
  higherIsBetter: false;
};

const CRUX_QUERY_ENDPOINT = 'https://chromeuxreport.googleapis.com/v1/records:queryRecord';
const CRUX_HISTORY_ENDPOINT = 'https://chromeuxreport.googleapis.com/v1/records:queryHistoryRecord';

const CRUX_METRICS: CruxMetricDefinition[] = [
  {
    id: 'lcp',
    apiName: 'largest_contentful_paint',
    label: 'LCP',
    unit: 'ms',
    goodMax: 2500,
    needsMax: 4000,
    trendTolerance: 150,
    higherIsBetter: false,
  },
  {
    id: 'inp',
    apiName: 'interaction_to_next_paint',
    label: 'INP',
    unit: 'ms',
    goodMax: 200,
    needsMax: 500,
    trendTolerance: 20,
    higherIsBetter: false,
  },
  {
    id: 'cls',
    apiName: 'cumulative_layout_shift',
    label: 'CLS',
    unit: 'score',
    goodMax: 0.1,
    needsMax: 0.25,
    trendTolerance: 0.02,
    higherIsBetter: false,
  },
  {
    id: 'ttfb',
    apiName: 'experimental_time_to_first_byte',
    label: 'TTFB',
    unit: 'ms',
    goodMax: 800,
    needsMax: 1800,
    trendTolerance: 100,
    higherIsBetter: false,
  },
];

function getCruxConfig() {
  const apiKey = process.env.CRUX_API_KEY || process.env.CHROME_UX_REPORT_API_KEY || process.env.PAGESPEED_API_KEY || '';
  return {
    apiKey,
    configured: Boolean(apiKey),
  };
}

function getQueryParam(req: any, key: string) {
  const value = req?.query?.[key];
  if (Array.isArray(value)) return value[0] || '';
  return typeof value === 'string' ? value : '';
}

function json(res: any, statusCode: number, payload: unknown) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(statusCode).json(payload);
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function normalizeUrl(input: string) {
  const parsed = new URL(input);
  parsed.hash = '';
  return parsed.toString();
}

function getOrigin(input: string) {
  return new URL(input).origin;
}

function getFormFactor(device: CruxDevice) {
  return device === 'desktop' ? 'DESKTOP' : 'PHONE';
}

function getLatestPeriodLabel(collectionPeriods: Array<{ firstDate?: any; lastDate?: any }> | undefined) {
  const latest = collectionPeriods?.[collectionPeriods.length - 1]?.lastDate;
  if (!latest?.year || !latest?.month || !latest?.day) return null;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(Date.UTC(latest.year, latest.month - 1, latest.day)));
}

function getHistoryLabel(lastDate?: { year?: number; month?: number; day?: number }) {
  if (!lastDate?.year || !lastDate?.month || !lastDate?.day) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(Date.UTC(lastDate.year, lastDate.month - 1, lastDate.day)));
}

function getMetricStatus(value: number | null, definition: CruxMetricDefinition): CruxStatus {
  if (value == null || Number.isNaN(value)) return 'unknown';
  if (value <= definition.goodMax) return 'good';
  if (value <= definition.needsMax) return 'needs-improvement';
  return 'poor';
}

function summarizeHistogram(histogram: CruxApiHistogramBin[] | undefined, definition: CruxMetricDefinition) {
  if (!histogram?.length) {
    return {
      goodShare: null,
      needsShare: null,
      poorShare: null,
    };
  }

  let goodShare = 0;
  let needsShare = 0;
  let poorShare = 0;

  histogram.forEach((bin) => {
    const density = typeof bin.density === 'number' ? bin.density : 0;
    const start = typeof bin.start === 'number' ? bin.start : 0;
    const end = typeof bin.end === 'number' ? bin.end : Number.POSITIVE_INFINITY;

    if (end <= definition.goodMax) {
      goodShare += density;
      return;
    }

    if (start >= definition.needsMax) {
      poorShare += density;
      return;
    }

    needsShare += density;
  });

  return {
    goodShare: Math.max(0, Math.min(1, goodShare)),
    needsShare: Math.max(0, Math.min(1, needsShare)),
    poorShare: Math.max(0, Math.min(1, poorShare)),
  };
}

function getTrend(values: Array<number | null>, definition: CruxMetricDefinition) {
  const filtered = values.filter((value): value is number => typeof value === 'number');
  if (filtered.length < 2) return 'unknown';

  const first = filtered[0];
  const last = filtered[filtered.length - 1];
  const delta = last - first;

  if (Math.abs(delta) <= definition.trendTolerance) return 'stable';
  return delta < 0 ? 'improving' : 'worsening';
}

function buildMetricSnapshot(
  definition: CruxMetricDefinition,
  currentMetric?: CruxApiMetric,
  historyMetric?: CruxApiMetricHistory,
  historyPeriods?: Array<{ lastDate?: { year?: number; month?: number; day?: number } }>
): CruxMetricSnapshot | null {
  const currentP75 = typeof currentMetric?.percentiles?.p75 === 'number' ? currentMetric.percentiles.p75 : null;
  const historyValues = historyMetric?.percentilesTimeseries?.p75s ?? [];
  const history = historyValues
    .map((value, index) => ({
      label: getHistoryLabel(historyPeriods?.[index]?.lastDate),
      p75: typeof value === 'number' ? value : null,
    }))
    .filter((item) => item.label);

  if (currentP75 == null && history.length === 0) {
    return null;
  }

  const histogramSummary = summarizeHistogram(currentMetric?.histogram, definition);

  return {
    id: definition.id,
    label: definition.label,
    unit: definition.unit,
    p75: currentP75,
    status: getMetricStatus(currentP75, definition),
    goodShare: histogramSummary.goodShare,
    needsShare: histogramSummary.needsShare,
    poorShare: histogramSummary.poorShare,
    trend: getTrend(history.map((item) => item.p75), definition),
    history,
  };
}

function createEmptySnapshot(device: CruxDevice, configured: boolean, error: string | null): CruxSnapshot {
  return {
    configured,
    found: false,
    device,
    scope: null,
    scopeLabel: null,
    periodLabel: null,
    metrics: {
      lcp: null,
      inp: null,
      cls: null,
      ttfb: null,
    },
    error,
  };
}

async function postCrux<T>(endpoint: string, apiKey: string, body: Record<string, unknown>) {
  try {
    const response = await axios.post<T>(`${endpoint}?key=${encodeURIComponent(apiKey)}`, body, {
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 20000,
    });
    return response.data;
  } catch (error: any) {
    const status = error?.response?.status;
    const message = error?.response?.data?.error?.message || error?.message || 'Unknown error';

    if (status === 404) {
      return null;
    }

    const wrapped = new Error(message) as Error & { status?: number };
    wrapped.status = status;
    throw wrapped;
  }
}

async function queryCurrent(apiKey: string, scope: CruxScope, value: string, device: CruxDevice) {
  return postCrux<any>(CRUX_QUERY_ENDPOINT, apiKey, {
    [scope]: value,
    formFactor: getFormFactor(device),
    metrics: CRUX_METRICS.map((metric) => metric.apiName),
  });
}

async function queryHistory(apiKey: string, scope: CruxScope, value: string, device: CruxDevice) {
  return postCrux<any>(CRUX_HISTORY_ENDPOINT, apiKey, {
    [scope]: value,
    formFactor: getFormFactor(device),
    metrics: CRUX_METRICS.map((metric) => metric.apiName),
    collectionPeriodCount: 12,
  });
}

function getFriendlyCruxError(error: Error & { status?: number }) {
  const status = error?.status;
  const message = String(error?.message || '').toLowerCase();

  if (status === 401 || status === 403 || message.includes('accessnotconfigured') || message.includes('permission')) {
    return 'Chrome visitor data is not enabled for this app yet.';
  }

  if (status === 429 || message.includes('quota')) {
    return 'Chrome visitor data is temporarily rate-limited right now.';
  }

  if (message.includes('timeout')) {
    return 'Chrome visitor data took too long to load for this page.';
  }

  return 'Chrome visitor data could not be loaded right now.';
}

async function buildSnapshotForScope(apiKey: string, scope: CruxScope, value: string, device: CruxDevice) {
  const current = await queryCurrent(apiKey, scope, value, device);
  if (!current?.record?.metrics) {
    return null;
  }

  let history: any = null;
  try {
    history = await queryHistory(apiKey, scope, value, device);
  } catch {
    history = null;
  }

  const historyPeriods = Array.isArray(history?.record?.collectionPeriods) ? history.record.collectionPeriods : [];

  return {
    configured: true,
    found: true,
    device,
    scope,
    scopeLabel: value,
    periodLabel: getLatestPeriodLabel(historyPeriods),
    metrics: CRUX_METRICS.reduce<Record<CruxMetricKey, CruxMetricSnapshot | null>>((acc, definition) => {
      acc[definition.id] = buildMetricSnapshot(
        definition,
        current.record.metrics?.[definition.apiName],
        history?.record?.metrics?.[definition.apiName],
        historyPeriods
      );
      return acc;
    }, {
      lcp: null,
      inp: null,
      cls: null,
      ttfb: null,
    }),
    error: null,
  } satisfies CruxSnapshot;
}

export async function getCruxSnapshot(url: string, device: CruxDevice): Promise<CruxSnapshot> {
  const config = getCruxConfig();
  if (!config.configured) {
    return createEmptySnapshot(device, false, null);
  }

  const normalizedUrl = normalizeUrl(url);
  const origin = getOrigin(normalizedUrl);

  try {
    const urlSnapshot = await buildSnapshotForScope(config.apiKey, 'url', normalizedUrl, device);
    if (urlSnapshot) return urlSnapshot;

    const originSnapshot = await buildSnapshotForScope(config.apiKey, 'origin', origin, device);
    if (originSnapshot) return originSnapshot;

    return createEmptySnapshot(device, true, 'No real Chrome visitor data is available for this page yet.');
  } catch (error) {
    return createEmptySnapshot(device, true, getFriendlyCruxError(error as Error & { status?: number }));
  }
}

export async function handleCruxInsights(req: any, res: any) {
  const url = getQueryParam(req, 'url');
  const device = getQueryParam(req, 'device') === 'mobile' ? 'mobile' : 'desktop';

  if (!url) {
    return json(res, 400, { error: 'URL is required' });
  }

  try {
    const snapshot = await getCruxSnapshot(url, device);
    return json(res, 200, snapshot);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return json(res, 500, { error: message });
  }
}
