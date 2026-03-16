import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { 
  Search, 
  Globe, 
  Zap, 
  BarChart3, 
  Layout, 
  FileText, 
  TrendingUp, 
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowRight,
  ShieldCheck,
  ExternalLink,
  ChevronRight,
  Monitor,
  Smartphone,
  MousePointer2,
  Cpu,
  Image,
  Lock,
  Server,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function formatBytes(bytes: number, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

interface SiteData {
  url: string;
  title: string;
  metaDescription: string;
  headings: {
    h1s: string[];
    h2s: string[];
  };
  social: {
    ogTitle: string;
    ogImage: string;
    ogDescription: string;
    twitterCard: string;
    twitterTitle: string;
    twitterImage: string;
    canonical: string;
    lang: string;
    charset: string;
  };
  seoQuality: {
    titleLength: number;
    descriptionLength: number;
    isTitleOptimal: boolean;
    isDescriptionOptimal: boolean;
    hasH1: boolean;
    hasMultipleH1: boolean;
    suggestedTitle: string;
    suggestedDescription: string;
  };
  checks: {
    hasViewport: boolean;
    hasFavicon: boolean;
    hasRobots: boolean;
    hasSitemap: boolean;
    isHttps: boolean;
    compression: string;
    server: string;
    securityHeaders: {
      hsts: boolean;
      csp: boolean;
      xFrameOptions: boolean;
      xContentTypeOptions: boolean;
    };
    cms: string;
    analytics: {
      googleAnalytics: boolean;
      facebookPixel: boolean;
      hotjar: boolean;
    };
    robotsValid: boolean;
    robotsContent: string;
  };
  socialLinks: {
    platform: string;
    url: string;
    status: number | string;
  }[];
  pageSpeed: {
    mobile: {
      performance: number;
      accessibility: number;
      bestPractices: number;
      seo: number;
      vitals: {
        lcp: string;
        cls: string;
        tbt: string;
        fcp: string;
        speedIndex: string;
      };
      opportunities: {
        title: string;
        description: string;
        score: number;
        displayValue: string;
      }[];
      diagnostics: {
        title: string;
        description: string;
        displayValue: string;
      }[];
      resourceSummary: {
        label: string;
        requestCount: number;
        size: number;
      }[];
    } | null;
    desktop: {
      performance: number;
      accessibility: number;
      bestPractices: number;
      seo: number;
      vitals: {
        lcp: string;
        cls: string;
        tbt: string;
        fcp: string;
        speedIndex: string;
      };
      opportunities: {
        title: string;
        description: string;
        score: number;
        displayValue: string;
      }[];
      diagnostics: {
        title: string;
        description: string;
        displayValue: string;
      }[];
      resourceSummary: {
        label: string;
        requestCount: number;
        size: number;
      }[];
    } | null;
  };
  stats: {
    responseTime: number;
    pageSize: number;
    wordCount: number;
    topKeywords: { word: string; count: number }[];
    imageCount: number;
    imagesWithoutAlt: number;
    linkCount: number;
    internalLinks: number;
    externalLinks: number;
    sampleLinks: string[];
    scriptCount: number;
    styleCount: number;
  };
}

type TabType = 'overview' | 'performance' | 'seo' | 'technical' | 'social';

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

      if (!fetchResponse.ok) {
        const errData = await fetchResponse.json();
        throw new Error(errData.error || 'Failed to fetch website');
      }

      setProgress(50);
      setStatus('Extracting page details...');
      
      const data: SiteData = await fetchResponse.json();
      
      setProgress(100);
      setStatus('Analysis complete!');
      setSiteData(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* Header */}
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
        {/* Hero Section */}
        <div className="text-center mb-12">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-bold mb-6 tracking-tight"
          >
            Deep Website <br />
            <span className="text-emerald-600">Technical Audit</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-gray-500 text-lg max-w-2xl mx-auto mb-10"
          >
            Get a detailed breakdown of your website's speed, structure, and 
            technical health in plain English.
          </motion.p>

          {/* Search Bar */}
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

        {/* Progress State */}
        <AnimatePresence>
          {isAnalyzing && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="max-w-2xl mx-auto bg-white p-8 rounded-3xl shadow-2xl border border-gray-100 text-center"
            >
              <div className="mb-6 relative inline-block">
                <div className="w-20 h-20 border-4 border-emerald-100 border-t-emerald-600 rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Zap className="text-emerald-600 w-8 h-8" />
                </div>
              </div>
              <h3 className="text-xl font-bold mb-2">{status}</h3>
              <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden mb-4">
                <motion.div 
                  className="bg-emerald-600 h-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-gray-400 text-sm">We are checking every technical detail of your page.</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results Section */}
        {siteData && (
          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            {/* Tab Navigation */}
            <div className="flex flex-wrap justify-center gap-2 mb-8 sticky top-4 z-50">
              {[
                { id: 'overview', label: 'Overview', icon: Layout },
                { id: 'performance', label: 'Performance', icon: Zap },
                { id: 'seo', label: 'SEO & Content', icon: Search },
                { id: 'technical', label: 'Technical', icon: ShieldCheck },
                { id: 'social', label: 'Social & Links', icon: Globe },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={cn(
                    "flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all backdrop-blur-md",
                    activeTab === tab.id 
                      ? "bg-emerald-600 text-white shadow-lg shadow-emerald-200" 
                      : "bg-white/80 text-gray-500 hover:bg-white border border-gray-100"
                  )}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === 'overview' && (
              <>
                {/* Overall Score Card */}
                <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
                  <div className="flex flex-col md:flex-row items-center gap-8">
                    <div className="relative w-32 h-32 flex items-center justify-center">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle
                          cx="64"
                          cy="64"
                          r="58"
                          stroke="currentColor"
                          strokeWidth="8"
                          fill="transparent"
                          className="text-gray-100"
                        />
                        <motion.circle
                          cx="64"
                          cy="64"
                          r="58"
                          stroke="currentColor"
                          strokeWidth="8"
                          fill="transparent"
                          strokeDasharray={364.4}
                          initial={{ strokeDashoffset: 364.4 }}
                          animate={{ strokeDashoffset: 364.4 - (364.4 * (deviceTab === 'desktop' ? calculateScore(siteData) : calculateMobileScore(siteData))) / 100 }}
                          className={getScoreColor(deviceTab === 'desktop' ? calculateScore(siteData) : calculateMobileScore(siteData))}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className={cn("text-3xl font-black", getScoreColor(deviceTab === 'desktop' ? calculateScore(siteData) : calculateMobileScore(siteData)))}>
                          {deviceTab === 'desktop' ? calculateScore(siteData) : calculateMobileScore(siteData)}
                        </span>
                        <span className="text-[10px] font-bold text-gray-400 uppercase">Performance</span>
                      </div>
                    </div>
                    <div className="flex-1 text-center md:text-left">
                      <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                        <h2 className="text-2xl font-bold text-gray-900">Real-World Performance</h2>
                        <div className="flex bg-gray-100 p-1 rounded-xl">
                          <button 
                            onClick={() => setDeviceTab('desktop')}
                            className={cn("px-3 py-1 text-xs font-bold rounded-lg transition-all flex items-center gap-2", deviceTab === 'desktop' ? "bg-white text-gray-900 shadow-sm" : "text-gray-400")}
                          >
                            <Monitor className="w-3 h-3" />
                            Desktop
                          </button>
                          <button 
                            onClick={() => setDeviceTab('mobile')}
                            className={cn("px-3 py-1 text-xs font-bold rounded-lg transition-all flex items-center gap-2", deviceTab === 'mobile' ? "bg-white text-gray-900 shadow-sm" : "text-gray-400")}
                          >
                            <Smartphone className="w-3 h-3" />
                            Mobile
                          </button>
                        </div>
                      </div>
                      <p className="text-gray-500 max-w-xl">
                        {siteData.pageSpeed.desktop ? (
                          "We've pulled real data from Google PageSpeed Insights to give you an accurate picture of how users experience your site."
                        ) : (
                          "Showing estimated scores. To see real Google PageSpeed data, please configure your API key in the settings."
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Speed & Size Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-8 rounded-3xl shadow-xl border border-gray-100 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Zap className="w-12 h-12 text-emerald-600" />
                </div>
                <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Page Speed</h4>
                <div className="text-4xl font-bold text-emerald-600 mb-2">{siteData.stats.responseTime}ms</div>
                <p className="text-sm text-gray-600 font-medium">How fast your server responds.</p>
                <div className="mt-4 pt-4 border-t border-gray-50 text-xs text-gray-400 italic">
                  "Anything under 500ms is great. Over 2 seconds might make users leave."
                </div>
              </div>

              <div className="bg-white p-8 rounded-3xl shadow-xl border border-gray-100 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Layout className="w-12 h-12 text-blue-600" />
                </div>
                <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Page Weight</h4>
                <div className="text-4xl font-bold text-blue-600 mb-2">{formatBytes(siteData.stats.pageSize)}</div>
                <p className="text-sm text-gray-600 font-medium">The total size of your page.</p>
                <div className="mt-4 pt-4 border-t border-gray-50 text-xs text-gray-400 italic">
                  "Smaller is better. Heavy pages take longer to load on mobile phones."
                </div>
              </div>

              <div className="bg-white p-8 rounded-3xl shadow-xl border border-gray-100 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <FileText className="w-12 h-12 text-purple-600" />
                </div>
                <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Content Density</h4>
                <div className="text-4xl font-bold text-purple-600 mb-2">{siteData.stats.wordCount}</div>
                <p className="text-sm text-gray-600 font-medium">Total words on the page.</p>
                <div className="mt-4 pt-4 border-t border-gray-50 text-xs text-gray-400 italic">
                  "More words usually help with SEO, but too many can overwhelm readers."
                </div>
              </div>
            </div>

            {/* Detailed Breakdown */}
            <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
              <div className="p-8 md:p-12">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                  
                  {/* Left Column: Structure */}
                  <div className="space-y-10">
                    <div>
                      <h3 className="text-2xl font-bold mb-6 flex items-center gap-3">
                        <Monitor className="text-emerald-600 w-6 h-6" />
                        Page Structure
                      </h3>
                      <div className="space-y-6">
                        <div className="p-5 bg-gray-50 rounded-2xl">
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-bold text-gray-800">Main Heading (H1)</span>
                            <span className={cn(
                              "text-xs font-bold px-2 py-1 rounded-md",
                              siteData.headings.h1s.length === 1 ? "bg-emerald-100 text-emerald-700" : "bg-orange-100 text-orange-700"
                            )}>
                              {siteData.headings.h1s.length} Found
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mb-3">The "Title" of your page. You should ideally have exactly one.</p>
                          <div className="bg-white p-3 rounded-xl border border-gray-100 text-sm font-medium text-gray-700">
                            {siteData.headings.h1s[0] || "No H1 tag found!"}
                          </div>
                        </div>

                        <div className="p-5 bg-gray-50 rounded-2xl">
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-bold text-gray-800">Sub-Headings (H2)</span>
                            <span className="text-xs font-bold px-2 py-1 rounded-md bg-blue-100 text-blue-700">
                              {siteData.headings.h2s.length} Found
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mb-3">These break your page into sections. Great for readability.</p>
                          <div className="max-h-32 overflow-y-auto space-y-2 pr-2">
                            {siteData.headings.h2s.slice(0, 5).map((h, i) => (
                              <div key={i} className="bg-white p-2 rounded-lg border border-gray-100 text-xs text-gray-500">• {h}</div>
                            ))}
                            {siteData.headings.h2s.length > 5 && <p className="text-[10px] text-gray-400 text-center">+{siteData.headings.h2s.length - 5} more headings</p>}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-2xl font-bold mb-6 flex items-center gap-3">
                        <ShieldCheck className="text-emerald-600 w-6 h-6" />
                        Health & Security
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className={cn(
                          "p-4 rounded-2xl border flex flex-col items-center text-center gap-2",
                          siteData.checks.isHttps ? "bg-emerald-50 border-emerald-100" : "bg-red-50 border-red-100"
                        )}>
                          <Lock className={siteData.checks.isHttps ? "text-emerald-600" : "text-red-600"} />
                          <span className="text-xs font-bold">HTTPS Secure</span>
                          <p className="text-[10px] text-gray-500">Is your data encrypted?</p>
                        </div>
                        <div className={cn(
                          "p-4 rounded-2xl border flex flex-col items-center text-center gap-2",
                          siteData.checks.hasViewport ? "bg-emerald-50 border-emerald-100" : "bg-red-50 border-red-100"
                        )}>
                          <Smartphone className={siteData.checks.hasViewport ? "text-emerald-600" : "text-red-600"} />
                          <span className="text-xs font-bold">Mobile Ready</span>
                          <p className="text-[10px] text-gray-500">Tells phones how to display the site.</p>
                        </div>
                        <div className={cn(
                          "p-4 rounded-2xl border flex flex-col items-center text-center gap-2",
                          siteData.checks.compression !== "None" ? "bg-emerald-50 border-emerald-100" : "bg-amber-50 border-amber-100"
                        )}>
                          <Zap className={siteData.checks.compression !== "None" ? "text-emerald-600" : "text-amber-600"} />
                          <span className="text-xs font-bold">Compression</span>
                          <p className="text-[10px] text-gray-500">{siteData.checks.compression} enabled.</p>
                        </div>
                        <div className={cn(
                          "p-4 rounded-2xl border flex flex-col items-center text-center gap-2",
                          siteData.checks.hasFavicon ? "bg-emerald-50 border-emerald-100" : "bg-orange-50 border-orange-100"
                        )}>
                          <Globe className={siteData.checks.hasFavicon ? "text-emerald-600" : "text-orange-600"} />
                          <span className="text-xs font-bold">Site Icon</span>
                          <p className="text-[10px] text-gray-500">The little icon in browser tabs.</p>
                        </div>
                      </div>
                      
                      {/* Security Header Checklist */}
                      <div className="mt-6 p-5 bg-gray-50 rounded-2xl">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Security Header Checklist</h4>
                          <div className="flex items-center gap-1 text-[9px] text-gray-400">
                            <Info className="w-3 h-3" />
                            Hover for details
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {[
                            { 
                              label: 'HSTS', 
                              status: siteData.checks.securityHeaders.hsts,
                              desc: 'Strict-Transport-Security: Forces browsers to use HTTPS only, preventing man-in-the-middle attacks.',
                              impact: 'High'
                            },
                            { 
                              label: 'CSP', 
                              status: siteData.checks.securityHeaders.csp,
                              desc: 'Content-Security-Policy: Prevents Cross-Site Scripting (XSS) by controlling which resources can be loaded.',
                              impact: 'Critical'
                            },
                            { 
                              label: 'X-Frame', 
                              status: siteData.checks.securityHeaders.xFrameOptions,
                              desc: 'X-Frame-Options: Protects against Clickjacking by preventing your site from being embedded in iframes.',
                              impact: 'Medium'
                            },
                            { 
                              label: 'X-Content', 
                              status: siteData.checks.securityHeaders.xContentTypeOptions,
                              desc: 'X-Content-Type-Options: Prevents browsers from "sniffing" MIME types, stopping certain types of attacks.',
                              impact: 'Low'
                            },
                          ].map((header, i) => (
                            <div key={i} className="group relative">
                              <div className={cn(
                                "flex items-center justify-between p-3 rounded-xl border transition-all",
                                header.status 
                                  ? "bg-white border-emerald-100 text-emerald-700 shadow-sm" 
                                  : "bg-white border-red-100 text-red-600 shadow-sm"
                              )}>
                                <div className="flex items-center gap-2">
                                  {header.status ? (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  ) : (
                                    <AlertCircle className="w-3.5 h-3.5" />
                                  )}
                                  <span className="text-xs font-bold">{header.label}</span>
                                </div>
                                <span className={cn(
                                  "text-[9px] font-black uppercase px-1.5 py-0.5 rounded",
                                  header.status ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
                                )}>
                                  {header.status ? 'Good' : 'Bad'}
                                </span>
                              </div>
                              
                              {/* Tooltip */}
                              <div className="absolute bottom-full left-0 mb-2 w-48 p-3 bg-gray-900 text-white text-[10px] rounded-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-10 shadow-xl">
                                <p className="font-bold mb-1 text-emerald-400">{header.label}</p>
                                <p className="leading-relaxed opacity-90">{header.desc}</p>
                                <div className="mt-2 pt-2 border-t border-white/10 flex justify-between items-center">
                                  <span className="opacity-50 uppercase font-bold text-[8px]">Impact</span>
                                  <span className={cn(
                                    "font-bold px-1 rounded",
                                    header.impact === 'Critical' ? "text-red-400" : 
                                    header.impact === 'High' ? "text-orange-400" : "text-blue-400"
                                  )}>{header.impact}</span>
                                </div>
                                <div className="absolute top-full left-4 border-8 border-transparent border-t-gray-900" />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-2xl font-bold mb-6 flex items-center gap-3">
                        <Cpu className="text-emerald-600 w-6 h-6" />
                        Platform & Tools
                      </h3>
                      <div className="space-y-4">
                        <div className="p-4 bg-gray-50 rounded-2xl flex justify-between items-center">
                          <div>
                            <p className="text-[10px] text-gray-400 uppercase font-bold">CMS / Platform</p>
                            <p className="text-sm font-bold text-gray-700">{siteData.checks.cms}</p>
                          </div>
                          <Server className="text-gray-300 w-5 h-5" />
                        </div>
                        <div className="p-4 bg-gray-50 rounded-2xl">
                          <p className="text-[10px] text-gray-400 uppercase font-bold mb-2">Tracking Detected</p>
                          <div className="flex flex-wrap gap-2">
                            {siteData.checks.analytics.googleAnalytics && (
                              <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-1 rounded">Google Analytics</span>
                            )}
                            {siteData.checks.analytics.facebookPixel && (
                              <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-1 rounded">FB Pixel</span>
                            )}
                            {siteData.checks.analytics.hotjar && (
                              <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-2 py-1 rounded">Hotjar</span>
                            )}
                            {!siteData.checks.analytics.googleAnalytics && !siteData.checks.analytics.facebookPixel && !siteData.checks.analytics.hotjar && (
                              <span className="text-[10px] font-bold bg-gray-100 text-gray-500 px-2 py-1 rounded">None Detected</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Social Media Links Audit */}
                    <div>
                      <h3 className="text-2xl font-bold mb-6 flex items-center gap-3">
                        <Globe className="text-emerald-600 w-6 h-6" />
                        Social Media Audit
                      </h3>
                      <div className="bg-gray-50 rounded-2xl p-6">
                        <p className="text-xs text-gray-500 mb-4">
                          We found {siteData.socialLinks.length} social media links. Checking if they lead to active pages (Status 200 OK).
                        </p>
                        <div className="space-y-3">
                          {siteData.socialLinks.length > 0 ? (
                            siteData.socialLinks.map((link, i) => (
                              <div key={i} className="bg-white p-4 rounded-xl border border-gray-100 flex items-center justify-between group hover:border-emerald-200 transition-colors">
                                <div className="flex items-center gap-3 overflow-hidden">
                                  <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center flex-shrink-0">
                                    {link.platform === 'Facebook' && <span className="text-blue-600 font-bold text-xs">F</span>}
                                    {link.platform === 'Twitter' && <span className="text-gray-900 font-bold text-xs">X</span>}
                                    {link.platform === 'Instagram' && <span className="text-pink-600 font-bold text-xs">I</span>}
                                    {link.platform === 'LinkedIn' && <span className="text-blue-700 font-bold text-xs">L</span>}
                                    {link.platform === 'YouTube' && <span className="text-red-600 font-bold text-xs">Y</span>}
                                    {link.platform === 'TikTok' && <span className="text-black font-bold text-xs">T</span>}
                                    {link.platform === 'Pinterest' && <span className="text-red-700 font-bold text-xs">P</span>}
                                    {link.platform === 'GitHub' && <span className="text-gray-800 font-bold text-xs">G</span>}
                                    {!['Facebook', 'Twitter', 'Instagram', 'LinkedIn', 'YouTube', 'TikTok', 'Pinterest', 'GitHub'].includes(link.platform) && <Globe className="w-4 h-4 text-gray-400" />}
                                  </div>
                                  <div className="overflow-hidden">
                                    <p className="text-xs font-bold text-gray-700 truncate">{link.platform}</p>
                                    <p className="text-[10px] text-gray-400 truncate max-w-[150px]">{link.url}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-3">
                                  <div className={cn(
                                    "text-[10px] font-bold px-2 py-1 rounded-md flex items-center gap-1",
                                    link.status === 200 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                                  )}>
                                    {link.status === 200 ? (
                                      <>
                                        <CheckCircle2 className="w-3 h-3" />
                                        200 OK
                                      </>
                                    ) : (
                                      <>
                                        <AlertCircle className="w-3 h-3" />
                                        {link.status === 'Error' ? 'Failed' : link.status}
                                      </>
                                    )}
                                  </div>
                                  <a 
                                    href={link.url} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-emerald-600 transition-colors"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-2xl">
                              <Globe className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                              <p className="text-xs font-medium text-gray-400">No social media links detected.</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Assets & SEO */}
                  <div className="space-y-10">
                    <div>
                      <h3 className="text-2xl font-bold mb-6 flex items-center gap-3">
                        <TrendingUp className="text-emerald-600 w-6 h-6" />
                        SEO & Social
                      </h3>
                      <div className="space-y-4">
                        <div className="p-5 border border-gray-100 rounded-2xl">
                          <div className="flex justify-between items-center mb-4">
                            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">SEO Quality</label>
                            <div className="flex gap-2">
                              {siteData.seoQuality.hasH1 && !siteData.seoQuality.hasMultipleH1 && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
                              {siteData.checks.hasRobots && <Globe className="w-3 h-3 text-blue-500" />}
                            </div>
                          </div>
                          
                          <div className="space-y-4">
                            <div>
                              <div className="flex justify-between text-[10px] mb-1">
                                <span className="font-bold text-gray-600">Title Length</span>
                                <span className={siteData.seoQuality.isTitleOptimal ? "text-emerald-600" : "text-amber-600"}>
                                  {siteData.seoQuality.titleLength} chars
                                </span>
                              </div>
                              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                <div 
                                  className={cn("h-full transition-all", siteData.seoQuality.isTitleOptimal ? "bg-emerald-500" : "bg-amber-500")}
                                  style={{ width: `${Math.min(100, (siteData.seoQuality.titleLength / 60) * 100)}%` }}
                                />
                              </div>
                              <p className="text-[9px] text-gray-400 mt-1">Optimal: 30-60 characters</p>
                              {!siteData.seoQuality.isTitleOptimal && siteData.seoQuality.suggestedTitle && (
                                <div className="mt-2 p-2 bg-indigo-50 rounded-lg border border-indigo-100">
                                  <p className="text-[8px] font-bold text-indigo-700 uppercase mb-0.5">AI Suggestion</p>
                                  <p className="text-[9px] text-indigo-900 italic leading-tight">"{siteData.seoQuality.suggestedTitle}"</p>
                                </div>
                              )}
                            </div>

                            <div>
                              <div className="flex justify-between text-[10px] mb-1">
                                <span className="font-bold text-gray-600">Description Length</span>
                                <span className={siteData.seoQuality.isDescriptionOptimal ? "text-emerald-600" : "text-amber-600"}>
                                  {siteData.seoQuality.descriptionLength} chars
                                </span>
                              </div>
                              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                <div 
                                  className={cn("h-full transition-all", siteData.seoQuality.isDescriptionOptimal ? "bg-emerald-500" : "bg-amber-500")}
                                  style={{ width: `${Math.min(100, (siteData.seoQuality.descriptionLength / 160) * 100)}%` }}
                                />
                              </div>
                              <p className="text-[9px] text-gray-400 mt-1">Optimal: 120-160 characters</p>
                              {!siteData.seoQuality.isDescriptionOptimal && siteData.seoQuality.suggestedDescription && (
                                <div className="mt-2 p-2 bg-indigo-50 rounded-lg border border-indigo-100">
                                  <p className="text-[8px] font-bold text-indigo-700 uppercase mb-0.5">AI Suggestion</p>
                                  <p className="text-[9px] text-indigo-900 italic leading-tight">"{siteData.seoQuality.suggestedDescription}"</p>
                                </div>
                              )}
                            </div>

                            <div className="grid grid-cols-2 gap-2 pt-2">
                              <div className={cn("p-2 rounded-lg border text-[9px] font-bold flex items-center gap-2", siteData.checks.hasRobots ? "bg-emerald-50 border-emerald-100 text-emerald-700" : "bg-gray-50 border-gray-100 text-gray-400")}>
                                <div className={cn("w-1.5 h-1.5 rounded-full", siteData.checks.hasRobots ? "bg-emerald-500" : "bg-gray-300")} />
                                Robots.txt
                              </div>
                              <div className={cn("p-2 rounded-lg border text-[9px] font-bold flex items-center gap-2", siteData.checks.hasSitemap ? "bg-emerald-50 border-emerald-100 text-emerald-700" : "bg-gray-50 border-gray-100 text-gray-400")}>
                                <div className={cn("w-1.5 h-1.5 rounded-full", siteData.checks.hasSitemap ? "bg-emerald-500" : "bg-gray-300")} />
                                Sitemap.xml
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="p-5 bg-gray-50 rounded-2xl">
                          <div className="flex justify-between items-center mb-4">
                            <h4 className="text-sm font-bold text-gray-800">Social Media Preview</h4>
                            <div className="flex bg-gray-200 p-0.5 rounded-lg">
                              <button 
                                onClick={() => setSocialTab('og')}
                                className={cn("px-2 py-1 text-[9px] font-bold rounded-md transition-all", socialTab === 'og' ? "bg-white text-gray-900 shadow-sm" : "text-gray-500")}
                              >
                                Facebook
                              </button>
                              <button 
                                onClick={() => setSocialTab('twitter')}
                                className={cn("px-2 py-1 text-[9px] font-bold rounded-md transition-all", socialTab === 'twitter' ? "bg-white text-gray-900 shadow-sm" : "text-gray-500")}
                              >
                                Twitter
                              </button>
                            </div>
                          </div>

                          {socialTab === 'og' ? (
                            <div className="space-y-3">
                              {siteData.social.ogImage ? (
                                <div className="relative group">
                                  <img 
                                    src={siteData.social.ogImage} 
                                    alt="OG Preview" 
                                    className="w-full h-40 object-cover rounded-xl border border-gray-200 shadow-sm"
                                    referrerPolicy="no-referrer"
                                  />
                                </div>
                              ) : (
                                <div className="w-full h-40 bg-gray-200 rounded-xl flex items-center justify-center text-gray-400 text-xs italic">
                                  No OG image found
                                </div>
                              )}
                              <div className="px-1">
                                <p className="text-xs font-bold text-gray-800 line-clamp-1">{siteData.social.ogTitle || siteData.title}</p>
                                <p className="text-[10px] text-gray-500 line-clamp-2 mt-1">{siteData.social.ogDescription || siteData.metaDescription}</p>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {siteData.social.twitterImage ? (
                                <div className="relative group">
                                  <img 
                                    src={siteData.social.twitterImage} 
                                    alt="Twitter Preview" 
                                    className="w-full h-40 object-cover rounded-xl border border-gray-200 shadow-sm"
                                    referrerPolicy="no-referrer"
                                  />
                                </div>
                              ) : (
                                <div className="w-full h-40 bg-gray-200 rounded-xl flex items-center justify-center text-gray-400 text-xs italic">
                                  No Twitter image found
                                </div>
                              )}
                              <div className="px-1">
                                <p className="text-xs font-bold text-gray-800 line-clamp-1">{siteData.social.twitterTitle || siteData.title}</p>
                                <p className="text-[10px] text-gray-400 font-medium mt-1 uppercase tracking-tighter">Card: {siteData.social.twitterCard || "Summary"}</p>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="p-4 bg-gray-50 rounded-2xl">
                            <div className="flex items-center justify-between mb-1">
                              <div className="text-xl font-bold text-gray-800">{siteData.stats.imageCount}</div>
                              <Image className="w-4 h-4 text-gray-300" />
                            </div>
                            <div className="text-[10px] text-gray-400 uppercase font-bold">Images</div>
                            <p className={cn(
                              "text-[9px] mt-1 font-bold",
                              siteData.stats.imagesWithoutAlt > 0 ? "text-amber-600" : "text-emerald-600"
                            )}>
                              {siteData.stats.imagesWithoutAlt > 0 ? `${siteData.stats.imagesWithoutAlt} missing alt tags` : "All have alt tags!"}
                            </p>
                          </div>
                          <div className="p-4 bg-gray-50 rounded-2xl">
                            <div className="flex items-center justify-between mb-1">
                              <div className="text-xl font-bold text-gray-800">{siteData.stats.linkCount}</div>
                              <ExternalLink className="w-4 h-4 text-gray-300" />
                            </div>
                            <div className="text-[10px] text-gray-400 uppercase font-bold">Total Links</div>
                            <div className="flex items-center gap-2 mt-1">
                              <p className="text-[9px] text-gray-400">{siteData.stats.internalLinks} internal / {siteData.stats.externalLinks} external</p>
                              {siteData.stats.externalLinks > 0 && (
                                <span className="text-[8px] font-bold px-1 bg-blue-50 text-blue-600 rounded">Detected</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-2xl font-bold mb-6 flex items-center gap-3">
                        <BarChart3 className="text-emerald-600 w-6 h-6" />
                        Content & Links
                      </h3>
                      <div className="space-y-6">
                        <div className="p-5 bg-gray-50 rounded-2xl">
                          <div className="flex items-center justify-between mb-3">
                            <p className="text-[10px] text-gray-400 uppercase font-bold">Top Keywords</p>
                            <span className="text-[9px] text-gray-400">By Frequency</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {siteData.stats.topKeywords.map((k, i) => (
                              <div key={i} className="bg-white px-3 py-1.5 rounded-xl border border-gray-100 flex items-center gap-2 shadow-sm group hover:border-emerald-200 transition-colors">
                                <span className="text-xs font-bold text-gray-700">{k.word}</span>
                                <div className="w-px h-3 bg-gray-100" />
                                <span className="text-[10px] font-mono text-emerald-600">{k.count}</span>
                              </div>
                            ))}
                            {siteData.stats.topKeywords.length === 0 && (
                              <p className="text-xs text-gray-400 italic">No significant keywords found.</p>
                            )}
                          </div>
                        </div>

                        <div className="p-5 bg-gray-50 rounded-2xl">
                          <div className="flex items-center justify-between mb-3">
                            <p className="text-[10px] text-gray-400 uppercase font-bold">Sample External Links</p>
                            {siteData.stats.externalLinks > 0 && (
                              <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                                {siteData.stats.externalLinks} Total
                              </span>
                            )}
                          </div>
                          <div className="space-y-2">
                            {siteData.stats.sampleLinks.length > 0 ? (
                              siteData.stats.sampleLinks.slice(0, 5).map((link, i) => (
                                <div key={i} className="bg-white p-2.5 rounded-xl border border-gray-100 text-[10px] text-gray-500 truncate flex items-center gap-3 hover:border-emerald-100 transition-colors group">
                                  <div className="w-5 h-5 rounded-lg bg-gray-50 flex items-center justify-center group-hover:bg-emerald-50 transition-colors">
                                    <ExternalLink className="w-3 h-3 text-gray-300 group-hover:text-emerald-500" />
                                  </div>
                                  <span className="truncate flex-1">{link}</span>
                                  <a href={link} target="_blank" rel="noopener noreferrer" className="opacity-0 group-hover:opacity-100 transition-opacity">
                                    <ChevronRight className="w-3 h-3 text-emerald-500" />
                                  </a>
                                </div>
                              ))
                            ) : (
                              <div className="text-center py-6 border-2 border-dashed border-gray-200 rounded-2xl">
                                <ExternalLink className="w-6 h-6 text-gray-200 mx-auto mb-2" />
                                <p className="text-xs font-medium text-gray-400">
                                  {siteData.stats.externalLinks > 0 
                                    ? "Links detected but could not be sampled." 
                                    : "No external links detected."}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-6 bg-emerald-900 text-white rounded-3xl relative overflow-hidden">
                      <div className="relative z-10">
                        <h4 className="font-bold mb-2 flex items-center gap-2">
                          <Zap className="w-4 h-4 text-emerald-400" />
                          Quick Tip
                        </h4>
                        <p className="text-sm text-emerald-100 leading-relaxed">
                          {siteData.stats.pageSize > 1.5 * 1024 * 1024 ? (
                            <>Your page is heavy ({formatBytes(siteData.stats.pageSize)}). This makes it slow for mobile users. Try compressing your images!</>
                          ) : siteData.stats.responseTime > 800 ? (
                            <>Your server took {siteData.stats.responseTime}ms to respond. This "lag" can make your site feel sluggish to visitors.</>
                          ) : siteData.stats.imagesWithoutAlt > 0 ? (
                            <>You have {siteData.stats.imagesWithoutAlt} images without descriptions. Adding "alt" text helps search engines and blind users.</>
                          ) : !siteData.checks.isHttps ? (
                            <>Your site isn't using a secure (HTTPS) connection. This is a major security risk and hurts your Google ranking.</>
                          ) : (
                            <>Technically, your site is in great shape! It's fast, secure, and well-structured. Great job!</>
                          )}
                        </p>
                      </div>
                      <div className="absolute -bottom-4 -right-4 opacity-10">
                        <BarChart3 className="w-24 h-24" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </motion.div>
    )}
  </main>

      {/* Footer */}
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
            No AI fluff, just the data you need to improve.
          </p>
          <div className="flex items-center justify-center gap-6 text-gray-400 text-sm">
            <a href="#" className="hover:text-emerald-600 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-emerald-600 transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-emerald-600 transition-colors">Contact Us</a>
          </div>
          <div className="mt-12 pt-8 border-t border-gray-100 text-gray-300 text-xs">
            © 2026 SiteScan Pro. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
