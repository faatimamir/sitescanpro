import React from 'react';
import { MessageCircle, X, Minimize2 } from 'lucide-react';
import { boot } from '../runtime/index.js';
import type { SiteData } from './types';

declare global {
  interface Window {
    __SITESCAN_AUDIT__?: SiteData;
    __SITESCAN_AGENT_BOOT__?: Promise<unknown>;
  }
}

export default function AgenticAudit({ siteData }: { siteData: SiteData }) {
  const [isOpen, setIsOpen] = React.useState(false);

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
    <>
      <style>{`
        .sitescan-chat-launcher{position:fixed;right:24px;bottom:24px;z-index:80;display:flex;align-items:center;gap:10px;border:0;border-radius:999px;background:#059669;color:white;padding:14px 19px;font-weight:700;box-shadow:0 12px 35px rgba(15,23,42,.22);cursor:pointer;transition:transform .18s,background .18s}
        .sitescan-chat-launcher:hover{background:#047857;transform:translateY(-2px)}
        .sitescan-chat-window{position:fixed;right:24px;bottom:90px;z-index:79;width:min(760px,calc(100vw - 32px));height:min(700px,calc(100vh - 125px));display:flex;flex-direction:column;overflow:hidden;border:1px solid #dbe5e1;border-radius:22px;background:#fff;box-shadow:0 24px 70px rgba(15,23,42,.24)}
        .sitescan-chat-window[hidden]{display:none}
        .sitescan-chat-topbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 17px;background:#047857;color:#fff}
        .sitescan-chat-topbar h2{margin:0;font-size:15px;font-weight:750}
        .sitescan-chat-topbar p{margin:3px 0 0;font-size:11px;color:#d1fae5}
        .sitescan-chat-topbar button{display:grid;place-items:center;width:34px;height:34px;border:0;border-radius:9px;background:rgba(255,255,255,.13);color:white;cursor:pointer}
        .sitescan-chat-body{display:flex;flex:1;min-height:0;flex-direction:column;padding:12px;background:#f8fafc}
        #sitescan-agent-status{margin:0 0 8px;padding:0 4px;font-size:11px;color:#64748b}
        #sitescan-agent-app{display:flex;flex:1;min-height:0;flex-direction:column;overflow:hidden}
        #sitescan-agent-app [data-ns-slot=header]{display:none}
        #sitescan-agent-app [data-ns-slot=chat]{display:flex;flex:1;min-height:0;overflow:hidden}
        #sitescan-agent-app [data-ns-slot=chat]>.ns-chat{height:100%;min-height:0;border:1px solid #e2e8f0;border-radius:15px;background:white}
        #sitescan-agent-app [data-ns-slot=agents]{display:none}
        #sitescan-agent-app [data-ns-slot=settings]{flex:0 0 auto;max-height:42%;overflow:auto}
        @media(max-width:600px){.sitescan-chat-window{right:8px;bottom:78px;width:calc(100vw - 16px);height:calc(100vh - 100px);border-radius:18px}.sitescan-chat-launcher{right:14px;bottom:14px;padding:12px 16px}}
      `}</style>

      <section className="sitescan-chat-window" aria-label="SiteScan Pro AI assistant" hidden={!isOpen}>
        <header className="sitescan-chat-topbar">
          <div>
            <h2>SiteScan Pro assistant</h2>
            <p>Ask questions about your website audit</p>
          </div>
          <button type="button" onClick={() => setIsOpen(false)} aria-label="Close chat">
            <Minimize2 size={18} />
          </button>
        </header>
        <div className="sitescan-chat-body">
          <p id="sitescan-agent-status" role="status">
            Loading the browser agent. Choose your AI provider and add your API key in settings.
          </p>
          <div id="sitescan-agent-app">
            <div data-ns-slot="header"></div>
            <div className="flex min-h-0 flex-1">
              <div data-ns-slot="chat" className="min-w-0 flex-1"></div>
              <div data-ns-slot="agents"></div>
            </div>
            <div data-ns-slot="settings"></div>
          </div>
        </div>
      </section>

      <button
        type="button"
        className="sitescan-chat-launcher"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-controls="sitescan-agent-app"
      >
        {isOpen ? <X size={19} /> : <MessageCircle size={20} />}
        {isOpen ? 'Close chat' : 'Ask AI'}
      </button>
    </>
  );
}
