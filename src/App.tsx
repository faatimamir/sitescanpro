import React, { useState } from 'react';
import { AlertCircle, ArrowRight, Globe, Loader2, ShieldCheck, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import AuditResults from './AuditResults.tsx';
import type { SiteData, TabType } from './types.ts';
export type { SiteData, TabType } from './types.ts';

export default function App() {
  const [url, setUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [siteData, setSiteData] = useState<SiteData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [socialTab, setSocialTab] = useState<'og' | 'twitter'>('og');
  const [deviceTab, setDeviceTab] = useState<'desktop' | 'mobile'>('desktop');
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  const calculateScore = (data: SiteData) => {
    if (data.pageSpeed.desktop) return data.pageSpeed.desktop.performance;

    let score = 100;
    if (data.stats.responseTime > 1000) score -= 15;
    else if (data.stats.responseTime > 500) score -= 5;
    if (data.stats.pageSize > 2 * 1024 * 1024) score -= 15;
    else if (data.stats.pageSize > 1024 * 1024) score -= 5;
    if (!data.checks.isHttps) score -= 20;
    if (!data.title) score -= 10;
    if (!data.metaDescription) score -= 10;
    if (data.headings.h1s.length !== 1) score -= 5;
    if (data.stats.imagesWithoutAlt > 0) score -= 5;
    return Math.max(0, score);
  };

  const calculateMobileScore = (data: SiteData) => {
    if (data.pageSpeed.mobile) return data.pageSpeed.mobile.performance;

    let score = calculateScore(data);
    if (!data.checks.hasViewport) score -= 30;
    if (data.stats.pageSize > 1024 * 1024) score -= 10;
    return Math.max(0, score);
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-emerald-600';
    if (score >= 70) return 'text-amber-600';
    return 'text-red-600';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return 'Excellent';
    if (score >= 70) return 'Good';
    if (score >= 50) return 'Needs Work';
    return 'Poor';
  };

  const getFriendlyApiError = (status: number, bodyText: string, parsedBody?: { error?: string } | null) => {
    if (parsedBody?.error) return parsedBody.error;

    if (status === 404 && bodyText.includes('NOT_FOUND')) {
      return 'The deployed API route was not found on Vercel. Redeploy the latest code from the project root and make sure the deployment includes both /api and vercel.json, not just the dist folder.';
    }

    if (status >= 500) {
      return 'The deployed API returned a server error. Check the Vercel function logs and your environment variables.';
    }

    return bodyText.slice(0, 180) || 'The API returned an unexpected response.';
  };

  const analyzeWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;

    let formattedUrl = url.trim();
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = 'https://' + formattedUrl;
    }

    setIsAnalyzing(true);
    setError(null);
    setSiteData(null);
    setProgress(10);
    setStatus('Connecting to website...');

    try {
      const fetchResponse = await fetch('/api/analyze-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: formattedUrl }),
      });
      const responseText = await fetchResponse.text();
      let parsedBody: SiteData | { error?: string } | null = null;

      try {
        parsedBody = responseText ? JSON.parse(responseText) : null;
      } catch {
        parsedBody = null;
      }

      if (!fetchResponse.ok) {
        throw new Error(getFriendlyApiError(fetchResponse.status, responseText, parsedBody as { error?: string } | null));
      }

      if (!parsedBody) {
        throw new Error(getFriendlyApiError(fetchResponse.status, responseText));
      }

      setProgress(50);
      setStatus('Extracting page details...');

      const data = parsedBody as SiteData;

      setProgress(100);
      setStatus('Analysis complete!');
      setSiteData(data);
      setActiveTab('overview');
      setDeviceTab('desktop');
      setSocialTab('og');
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans selection:bg-emerald-100 selection:text-emerald-900">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
              <ShieldCheck className="text-white w-5 h-5" />
            </div>
            <span className="font-bold text-xl tracking-tight">SiteScan<span className="text-emerald-600">Pro</span></span>
          </div>
          <div className="text-xs font-bold text-gray-400 uppercase tracking-widest bg-gray-100 px-3 py-1 rounded-full">
            Technical Mode
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-4xl md:text-6xl font-bold mb-6 tracking-tight">
            Deep Website <br />
            <span className="text-emerald-600">Technical Audit</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-gray-500 text-lg max-w-2xl mx-auto mb-10"
          >
            Get a detailed breakdown of your website&apos;s speed, structure, and technical health in plain English.
          </motion.p>

          <motion.form
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            onSubmit={analyzeWebsite}
            className="relative max-w-2xl mx-auto group"
          >
            <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none">
              <Globe className="text-gray-400 w-5 h-5 group-focus-within:text-emerald-500 transition-colors" />
            </div>
            <input
              type="text"
              placeholder="https://example.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={isAnalyzing}
              className="w-full pl-14 pr-36 py-5 bg-white border-2 border-gray-100 rounded-2xl shadow-xl focus:outline-none focus:border-emerald-500 transition-all text-lg"
            />
            <button
              type="submit"
              disabled={isAnalyzing || !url}
              className="absolute right-3 top-3 bottom-3 bg-emerald-600 text-white px-6 rounded-xl font-bold hover:bg-emerald-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all flex items-center gap-2"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Scanning...
                </>
              ) : (
                <>
                  Scan Site
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </motion.form>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl flex items-center gap-3 justify-center max-w-2xl mx-auto"
            >
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <p className="text-sm font-medium">{error}</p>
            </motion.div>
          )}
        </div>

        <AnimatePresence>
          {isAnalyzing && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="max-w-2xl mx-auto bg-white p-8 rounded-3xl shadow-2xl border border-gray-100 text-center"
            >
              <div className="mb-6 relative inline-block">
                <div className="w-20 h-20 border-4 border-emerald-100 border-t-emerald-600 rounded-full animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Zap className="text-emerald-600 w-8 h-8" />
                </div>
              </div>
              <h3 className="text-xl font-bold mb-2">{status}</h3>
              <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden mb-4">
                <motion.div className="bg-emerald-600 h-full" initial={{ width: 0 }} animate={{ width: `${progress}%` }} />
              </div>
              <p className="text-gray-400 text-sm">We are checking every technical detail of your page.</p>
            </motion.div>
          )}
        </AnimatePresence>

        {siteData && (
          <AuditResults
            siteData={siteData}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            deviceTab={deviceTab}
            setDeviceTab={setDeviceTab}
            socialTab={socialTab}
            setSocialTab={setSocialTab}
            calculateScore={calculateScore}
            calculateMobileScore={calculateMobileScore}
            getScoreColor={getScoreColor}
            getScoreLabel={getScoreLabel}
          />
        )}
      </main>

      <footer className="bg-white border-t border-gray-200 py-12 mt-20">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-6">
            <div className="w-6 h-6 bg-emerald-600 rounded flex items-center justify-center">
              <ShieldCheck className="text-white w-4 h-4" />
            </div>
            <span className="font-bold text-gray-900 tracking-tight">SiteScan Pro</span>
          </div>
          <p className="text-gray-500 text-sm mb-8">
            Deep technical website analysis simplified for everyone. <br />
           
          </p>
          <div className="flex items-center justify-center gap-6 text-gray-400 text-sm">
            <a href="#" className="hover:text-emerald-600 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-emerald-600 transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-emerald-600 transition-colors">Contact Us</a>
          </div>
          <div className="mt-12 pt-8 border-t border-gray-100 text-gray-300 text-xs">
            Copyright 2026 SiteScan Pro. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
