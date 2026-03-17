import React from 'react';

const auditBannerContainerId = 'container-3dbfab62c8a04b022a98b2058790f817';
const auditBannerScriptSrc = 'https://pl28932747.effectivegatecpm.com/3dbfab62c8a04b022a98b2058790f817/invoke.js';
const auditSocialBarScriptSrc = 'https://pl28932835.effectivegatecpm.com/03/26/6c/03266cadd5c23f680f43dbd3aa0445f1.js';
const auditDesktopBannerScriptSrc = 'https://www.highperformanceformat.com/559c9217d12903a1579318d7e2fefb6d/invoke.js';

type Props = {
  description?: string;
};

export default function SponsoredAdBlock({
  description = 'Extra website-growth offers placed at the end of the page so the main experience stays easy to read.',
}: Props) {
  const inlineBannerRef = React.useRef<HTMLDivElement | null>(null);
  const desktopBannerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const inlineBannerMount = inlineBannerRef.current;
    if (inlineBannerMount && !inlineBannerMount.querySelector(`script[src="${auditBannerScriptSrc}"]`)) {
      const inlineScript = document.createElement('script');
      inlineScript.async = true;
      inlineScript.setAttribute('data-cfasync', 'false');
      inlineScript.src = auditBannerScriptSrc;
      inlineBannerMount.appendChild(inlineScript);
    }

    const desktopBannerMount = desktopBannerRef.current;
    if (desktopBannerMount && !desktopBannerMount.querySelector('script[data-sitescan-inline-banner="true"]')) {
      const adWindow = window as Window & {
        atOptions?: {
          key: string;
          format: string;
          height: number;
          width: number;
          params: Record<string, string>;
        };
      };

      adWindow.atOptions = {
        key: '559c9217d12903a1579318d7e2fefb6d',
        format: 'iframe',
        height: 90,
        width: 728,
        params: {},
      };

      const iframeScript = document.createElement('script');
      iframeScript.async = true;
      iframeScript.src = auditDesktopBannerScriptSrc;
      iframeScript.dataset.sitescanInlineBanner = 'true';
      desktopBannerMount.appendChild(iframeScript);
    }

    if (!document.querySelector(`script[src="${auditSocialBarScriptSrc}"]`)) {
      const socialScript = document.createElement('script');
      socialScript.src = auditSocialBarScriptSrc;
      socialScript.dataset.sitescanSocialBar = 'true';
      document.body.appendChild(socialScript);
    }
  }, []);

  return (
    <div className="rounded-[2rem] border border-gray-100 bg-white p-6 shadow-xl">
      <div className="mb-4">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-gray-400">Sponsored</p>
        <p className="mt-2 text-sm text-gray-500">{description}</p>
      </div>
      <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
        <div ref={inlineBannerRef} className="flex min-h-[140px] items-center justify-center">
          <div id={auditBannerContainerId} className="flex w-full justify-center" />
        </div>
        <div ref={desktopBannerRef} className="mt-4 hidden min-h-[90px] items-center justify-center overflow-hidden md:flex" />
      </div>
    </div>
  );
}
