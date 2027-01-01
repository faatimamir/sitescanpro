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
        .sitescan-chat-body{display:flex;flex:1;min-height:0;flex-direction:column;padding:14px;background:#f4f7f6}
        #sitescan-agent-status{margin:0 0 8px;padding:0 4px;font-size:11px;color:#64748b}
        #sitescan-agent-app{display:flex;flex:1;min-height:0;flex-direction:column;overflow:hidden;gap:12px}
        #sitescan-agent-app [data-ns-slot=header]{display:none}
        #sitescan-agent-app [data-ns-slot=chat]{display:flex;flex:1;min-height:0;overflow:hidden}
        #sitescan-agent-app[data-ready="false"] [data-ns-slot=chat]{display:none!important}
        #sitescan-agent-app [data-ns-slot=chat]>.ns-chat{height:100%;min-height:0;border:1px solid #e2e8f0;border-radius:17px;background:white;box-shadow:0 8px 26px rgba(15,23,42,.05)}
        #sitescan-agent-app [data-ns-slot=agents]{display:none}
        #sitescan-agent-app [data-ns-slot=settings]{flex:0 0 auto;overflow:auto}
        #sitescan-agent-app[data-ready="false"] [data-ns-slot=settings]{flex:1;min-height:0}
        #sitescan-agent-app .ns-settings{margin:0;border:1px solid #dce8e3;border-radius:18px;background:#fff;box-shadow:0 14px 38px rgba(15,23,42,.07);overflow:hidden}
        #sitescan-agent-app .ns-settings>summary{padding:13px 16px;border-bottom:1px solid #edf2ef;color:#334155;font-size:12px;font-weight:700;cursor:pointer;list-style:none}
        #sitescan-agent-app .ns-settings>summary::-webkit-details-marker{display:none}
        #sitescan-agent-app[data-ready="false"] .ns-settings>summary{display:none}
        #sitescan-agent-app .ns-settings-body{display:flex;flex-direction:column;gap:13px;padding:clamp(18px,4vw,30px);max-width:560px;margin:0 auto}
        #sitescan-agent-app .ns-settings-body>label{display:flex;flex-direction:column;gap:7px;color:#334155;font-size:12px;font-weight:700}
        #sitescan-agent-app .ns-settings-body input,#sitescan-agent-app .ns-settings-body select{box-sizing:border-box;width:100%;min-height:44px;padding:10px 12px;border:1px solid #d8e2dd;border-radius:10px;background:#fff;color:#0f172a;font:inherit;font-size:14px;outline:none}
        #sitescan-agent-app .ns-settings-body input:focus,#sitescan-agent-app .ns-settings-body select:focus{border-color:#059669;box-shadow:0 0 0 3px rgba(5,150,105,.12)}
        #sitescan-agent-app .ns-in-use{padding:10px 12px;border-radius:10px;background:#f0f7f3;color:#476456;font-size:12px}
        #sitescan-agent-app .ns-start-actions{display:flex;flex-direction:column;gap:9px;margin-top:4px}
        #sitescan-agent-app .ns-start-actions button{min-height:44px;border:0;border-radius:11px;background:#047857;color:#fff;font-size:13px;font-weight:750;cursor:pointer}
        #sitescan-agent-app .ns-start-actions button:hover{background:#065f46}
        #sitescan-agent-app .ns-start-actions .ns-or{text-align:center;color:#94a3b8;font-size:11px}
        #sitescan-agent-app .ns-start-actions button:not(#ns-apply){border:1px solid #d9e5df;background:#fff;color:#16634c}
        #sitescan-agent-app .ns-start-actions button:not(#ns-apply):hover{background:#f0fdf4}
        #sitescan-agent-app .ns-hint{font-size:11px;line-height:1.5;color:#64748b}
        @media(max-width:600px){#sitescan-agent-app .ns-settings-body{padding:18px 14px}}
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
            Choose your AI provider and add its API key to start chatting.
          </p>
          <div id="sitescan-agent-app" data-ready="false">
            <div data-ns-slot="header"></div>
            <div data-ns-slot="settings"></div>
            <div data-ns-slot="chat" className="min-w-0 flex-1"></div>
            <div data-ns-slot="agents"></div>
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
