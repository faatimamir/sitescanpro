import React from 'react';
import { Bot } from 'lucide-react';
import SiteScanDashboard from './SiteScanDashboard';

export default function AgenticAudit({ siteData, scanId, auditUrl, auditScore }: { siteData: unknown; scanId: string; auditUrl: string; auditScore: number }) {
  return (
    <>
      <style>{`
        .sitescan-chat-launcher{position:fixed;right:24px;bottom:24px;z-index:80;display:flex;align-items:center;gap:10px;border:0;border-radius:999px;background:#059669;color:white;padding:14px 19px;font-weight:700;box-shadow:0 12px 35px rgba(15,23,42,.22);cursor:pointer;transition:transform .18s,background .18s}
        .sitescan-chat-launcher:hover{background:#047857;transform:translateY(-2px)}
        #sitescan-agent-app [data-ns-slot=header]{display:none}
        #sitescan-agent-app [data-ns-slot=agents]{display:none}
        #sitescan-agent-app .ns-settings{margin:0;border:1px solid #dce8e3;border-radius:16px;background:#fff;overflow:hidden}
        #sitescan-agent-app .ns-settings-body{display:flex;flex-direction:column;gap:13px;padding:clamp(18px,4vw,30px);max-width:560px;margin:0 auto}
        #sitescan-agent-app .ns-settings-body>label{display:flex;flex-direction:column;gap:7px;color:#334155;font-size:12px;font-weight:700}
        #sitescan-agent-app .ns-settings-body input,#sitescan-agent-app .ns-settings-body select{box-sizing:border-box;width:100%;min-height:44px;padding:10px 12px;border:1px solid #d8e2dd;border-radius:10px;background:#fff;color:#0f172a;font:inherit;font-size:14px}
        @media(max-width:600px){.sitescan-chat-launcher{right:14px;bottom:14px;padding:12px 16px}}
      `}</style>
      <SiteScanDashboard siteData={siteData} scanId={scanId} auditUrl={auditUrl} auditScore={auditScore} />
    </>
  );
}
