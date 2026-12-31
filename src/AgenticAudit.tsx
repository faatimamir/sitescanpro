import React from 'react';
import { boot } from '../runtime/index.js';
import type { SiteData } from './types';

declare global {
  interface Window {
    __SITESCAN_AUDIT__?: SiteData;
    __SITESCAN_AGENT_BOOT__?: Promise<unknown>;
  }
}

export default function AgenticAudit({ siteData }: { siteData: SiteData }) {
  React.useEffect(() => {
    window.__SITESCAN_AUDIT__ = siteData;
    if (!window.__SITESCAN_AGENT_BOOT__) {
      window.__SITESCAN_AGENT_BOOT__ = boot('#sitescan-agent-app', {
        originUrl: window.location.origin,
      }).catch((error: unknown) => {
        const status = document.getElementById('sitescan-agent-status');
        if (status) status.textContent = error instanceof Error
          ? `Agent assistant unavailable: ${error.message}`
          : 'Agent assistant could not be loaded. Please refresh and try again.';
        window.__SITESCAN_AGENT_BOOT__ = undefined;
        return undefined;
      });
    }
  }, [siteData]);

  return (
    <section className="mx-auto mt-8 w-full max-w-7xl rounded-3xl border border-emerald-100 bg-white p-5 shadow-lg md:p-8" aria-labelledby="sitescan-agent-title">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">Browser-based AI audit assistant</p>
          <h2 id="sitescan-agent-title" className="mt-2 text-2xl font-bold text-slate-900">Explore this audit with AI</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Ask follow-up questions, search the scan findings, and get evidence-linked explanations. The assistant can only read this scan; it cannot change your website.
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">Read-only tools</span>
      </div>
      <p id="sitescan-agent-status" className="mb-3 text-xs text-slate-500" role="status">
        Loading the browser agent. Open AI model settings to select a provider and add your own API key.
      </p>
      <div id="sitescan-agent-app" className="min-h-[260px]">
        <div data-ns-slot="header"></div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div data-ns-slot="chat"></div>
          <div data-ns-slot="agents"></div>
        </div>
        <details className="mt-3 rounded-xl border border-slate-200 p-3">
          <summary className="cursor-pointer text-sm font-semibold text-slate-700">AI model settings</summary>
          <div data-ns-slot="settings" className="mt-3"></div>
        </details>
      </div>
    </section>
  );
}
