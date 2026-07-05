export type ProductAnalyticsEvent =
  | 'scan_started'
  | 'scan_completed'
  | 'scan_failed'
  | 'report_email_capture_started'
  | 'report_email_capture_succeeded'
  | 'report_email_capture_failed'
  | 'pdf_download_started'
  | 'pdf_downloaded'
  | 'pdf_download_failed'
  | 'audit_shared'
  | 'audit_summary_copied'
  | 'audit_badge_copied';

type AnalyticsValue = string | number | boolean | null | undefined;

export function createAnalyticsId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `scan-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getAnalyticsHostname(input: string) {
  try {
    return new URL(input).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return 'invalid-url';
  }
}

export function trackProductEvent(event: ProductAnalyticsEvent, parameters: Record<string, AnalyticsValue> = {}) {
  if (typeof window === 'undefined') return;

  const safeParameters = Object.fromEntries(Object.entries(parameters).filter(([, value]) => value !== undefined && value !== null));
  const payload = { event, ...safeParameters };

  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
  } catch {
    // Analytics must never interrupt a scan or report download.
  }

  try {
    window.plausible?.(event, { props: safeParameters });
  } catch {
    // Plausible is optional.
  }
}
