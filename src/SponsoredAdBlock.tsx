import React from 'react';

const auditBannerContainerId = 'container-3dbfab62c8a04b022a98b2058790f817';
const auditBannerScriptSrc = 'https://pl28932747.effectivegatecpm.com/3dbfab62c8a04b022a98b2058790f817/invoke.js';
const auditSocialBarScriptSrc = 'https://pl28932835.effectivegatecpm.com/03/26/6c/03266cadd5c23f680f43dbd3aa0445f1.js';
const auditDesktopBannerScriptSrc = 'https://www.highperformanceformat.com/559c9217d12903a1579318d7e2fefb6d/invoke.js';
const auditSmartLinkUrl = 'https://thrillingdeepcutlery.com/q3x34uxfn?key=6c6838a7163ee008995b2fcf7d2ade5e';
const auditSideMiniScriptSrc = 'https://thrillingdeepcutlery.com/e168e6a17a394ee80aaa171c811b55ad/invoke.js';
const auditSideRailScriptSrc = 'https://thrillingdeepcutlery.com/93efc7fa82794860391fa1c4704ee285/invoke.js';
const auditInlineMediumScriptSrc = 'https://thrillingdeepcutlery.com/6f37b8dd70ce3cda21f9ddc9ee04d4b1/invoke.js';

type SponsoredAdVariant =
  | 'full'
  | 'compact'
  | 'direct'
  | 'sidebar'
  | 'railDirect'
  | 'offer'
  | 'directWide'
  | 'sideMiniDirect'
  | 'desktopBanner';

type Props = {
  description?: string;
  title?: string;
  ctaLabel?: string;
  variant?: SponsoredAdVariant;
  loadSocialBar?: boolean;
  minimal?: boolean;
  eager?: boolean;
};

type IframeAdOptions = {
  key: string;
  format: string;
  height: number;
  width: number;
  params: Record<string, string>;
};

type DirectFallbackSize = 'wide' | 'mini' | 'rail';

let iframeAdQueue = Promise.resolve();

function injectIframeAd(
  mount: HTMLDivElement | null,
  dataAttr: string,
  options: IframeAdOptions,
  scriptSrc: string
) {
  if (!mount || mount.querySelector(`script[${dataAttr}="true"]`)) return;

  iframeAdQueue = iframeAdQueue.then(
    () =>
      new Promise<void>((resolve) => {
        if (!mount.isConnected) {
          resolve();
          return;
        }

        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          resolve();
        };

        const configScript = document.createElement('script');
        configScript.text = `atOptions = ${JSON.stringify(options)};`;

        const iframeScript = document.createElement('script');
        iframeScript.async = false;
        iframeScript.src = scriptSrc;
        iframeScript.setAttribute(dataAttr, 'true');
        iframeScript.onload = finish;
        iframeScript.onerror = finish;

        mount.appendChild(configScript);
        mount.appendChild(iframeScript);
        window.setTimeout(finish, 4000);
      })
  );
}

function mountHasIframeCreative(mount: HTMLDivElement | null) {
  if (!mount) return false;
  return Boolean(mount.querySelector('iframe, img, ins, object, embed, canvas'));
}

function DirectAdFallback({ size }: { size: DirectFallbackSize }) {
  if (size === 'rail') {
    return (
      <a
        href={auditSmartLinkUrl}
        target="_blank"
        rel="nofollow sponsored noopener noreferrer"
        className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[24px] border border-emerald-100 bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.2),_transparent_42%),linear-gradient(180deg,_#f7fffb_0%,_#ecfdf5_55%,_#d1fae5_100%)] p-5 text-left shadow-[0_18px_44px_rgba(15,23,42,0.08)]"
      >
        <span className="inline-flex w-fit rounded-full border border-emerald-200 bg-white/90 px-3 py-1 text-[10px] font-black uppercase tracking-[0.22em] text-emerald-700">
          Partner
        </span>
        <div>
          <p className="text-2xl font-black leading-tight text-slate-900">Open this featured offer</p>
          <p className="mt-3 text-sm leading-6 text-slate-600">If the banner does not load, this backup link keeps the ad space working.</p>
        </div>
        <span className="inline-flex w-fit items-center rounded-full bg-emerald-600 px-4 py-2 text-sm font-black text-white shadow-sm transition hover:bg-emerald-700">
          Open now
        </span>
      </a>
    );
  }

  if (size === 'wide') {
    return (
      <a
        href={auditSmartLinkUrl}
        target="_blank"
        rel="nofollow sponsored noopener noreferrer"
        className="absolute inset-0 flex items-center justify-between gap-3 overflow-hidden rounded-[18px] border border-emerald-100 bg-[linear-gradient(90deg,_#f0fdf4_0%,_#ffffff_45%,_#d1fae5_100%)] px-4 text-left shadow-[0_14px_34px_rgba(15,23,42,0.06)]"
      >
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-700">Partner</p>
          <p className="mt-1 truncate text-sm font-black text-slate-900">Open the featured sponsor offer</p>
        </div>
        <span className="inline-flex shrink-0 items-center rounded-full bg-emerald-600 px-3 py-2 text-xs font-black text-white">
          Visit
        </span>
      </a>
    );
  }

  return (
    <a
      href={auditSmartLinkUrl}
      target="_blank"
      rel="nofollow sponsored noopener noreferrer"
      className="absolute inset-0 flex items-center justify-between gap-3 overflow-hidden rounded-[18px] border border-emerald-100 bg-[linear-gradient(90deg,_#f0fdf4_0%,_#ffffff_45%,_#d1fae5_100%)] px-4 text-left shadow-[0_14px_34px_rgba(15,23,42,0.06)]"
    >
      <div className="min-w-0">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-700">Partner</p>
        <p className="mt-1 truncate text-xs font-black text-slate-900">Open sponsored offer</p>
      </div>
      <span className="inline-flex shrink-0 items-center rounded-full bg-emerald-600 px-3 py-2 text-[11px] font-black text-white">Open</span>
    </a>
  );
}

export default function SponsoredAdBlock({
  title = 'Recommended tools',
  description = '',
  ctaLabel = 'Learn more',
  variant = 'full',
  loadSocialBar = false,
  minimal = false,
  eager = false,
}: Props) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const inlineBannerRef = React.useRef<HTMLDivElement | null>(null);
  const desktopBannerRef = React.useRef<HTMLDivElement | null>(null);
  const usesIframeFallback =
    variant === 'railDirect' || variant === 'sideMiniDirect' || variant === 'directWide' || variant === 'desktopBanner';
  const [shouldLoadScripts, setShouldLoadScripts] = React.useState(
    variant === 'compact' || variant === 'sidebar' || variant === 'offer' || eager
  );
  const [showIframeFallback, setShowIframeFallback] = React.useState(false);

  React.useEffect(() => {
    if (variant === 'compact' || variant === 'sidebar' || variant === 'offer' || eager) return;

    const adContainer = containerRef.current;
    if (!adContainer || typeof IntersectionObserver === 'undefined') {
      setShouldLoadScripts(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoadScripts(true);
          observer.disconnect();
        }
      },
      { rootMargin: '240px 0px' }
    );

    observer.observe(adContainer);
    return () => observer.disconnect();
  }, [eager, variant]);

  React.useEffect(() => {
    if (!usesIframeFallback || !shouldLoadScripts) {
      setShowIframeFallback(false);
      return;
    }

    const mount = desktopBannerRef.current;
    if (!mount) return;

    const syncCreativeState = () => {
      const hasCreative = mountHasIframeCreative(mount);
      if (hasCreative) {
        setShowIframeFallback(false);
      }
      return hasCreative;
    };

    if (syncCreativeState()) return;

    const observer = new MutationObserver(() => {
      if (syncCreativeState()) {
        observer.disconnect();
      }
    });
    observer.observe(mount, { childList: true, subtree: true });

    const timeoutId = window.setTimeout(() => {
      if (!syncCreativeState()) {
        setShowIframeFallback(true);
      }
    }, 5000);

    return () => {
      observer.disconnect();
      window.clearTimeout(timeoutId);
    };
  }, [shouldLoadScripts, usesIframeFallback]);

  React.useEffect(() => {
    if (variant === 'compact' || variant === 'sidebar' || variant === 'offer' || !shouldLoadScripts) return;

    if (variant === 'sideMiniDirect') {
      injectIframeAd(
        desktopBannerRef.current,
        'data-sitescan-side-mini',
        {
          key: 'e168e6a17a394ee80aaa171c811b55ad',
          format: 'iframe',
          height: 50,
          width: 320,
          params: {},
        },
        auditSideMiniScriptSrc
      );
      return;
    }

    if (variant === 'railDirect') {
      injectIframeAd(
        desktopBannerRef.current,
        'data-sitescan-side-rail',
        {
          key: '93efc7fa82794860391fa1c4704ee285',
          format: 'iframe',
          height: 600,
          width: 160,
          params: {},
        },
        auditSideRailScriptSrc
      );
      return;
    }

    if (variant === 'desktopBanner') {
      injectIframeAd(
        desktopBannerRef.current,
        'data-sitescan-desktop-banner',
        {
          key: '559c9217d12903a1579318d7e2fefb6d',
          format: 'iframe',
          height: 90,
          width: 728,
          params: {},
        },
        auditDesktopBannerScriptSrc
      );
      return;
    }

    if (variant === 'directWide') {
      injectIframeAd(
        desktopBannerRef.current,
        'data-sitescan-inline-medium',
        {
          key: '6f37b8dd70ce3cda21f9ddc9ee04d4b1',
          format: 'iframe',
          height: 60,
          width: 468,
          params: {},
        },
        auditInlineMediumScriptSrc
      );
      return;
    }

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
      injectIframeAd(
        desktopBannerMount,
        'data-sitescan-inline-banner',
        {
          key: '559c9217d12903a1579318d7e2fefb6d',
          format: 'iframe',
          height: 90,
          width: 728,
          params: {},
        },
        auditDesktopBannerScriptSrc
      );
    }

    if (loadSocialBar && !document.querySelector(`script[src="${auditSocialBarScriptSrc}"]`)) {
      const socialScript = document.createElement('script');
      socialScript.src = auditSocialBarScriptSrc;
      socialScript.dataset.sitescanSocialBar = 'true';
      document.body.appendChild(socialScript);
    }
  }, [loadSocialBar, shouldLoadScripts, variant]);

  if (variant === 'compact') {
    return (
      <div className="rounded-[2rem] border border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-emerald-700">Sponsored</p>
            {title ? <h3 className="mt-3 text-xl font-bold text-gray-900">{title}</h3> : null}
            {description ? <p className="mt-3 text-sm leading-7 text-gray-600">{description}</p> : null}
          </div>
          <div className="flex flex-shrink-0 items-center">
            <a
              href={auditSmartLinkUrl}
              target="_blank"
              rel="nofollow sponsored noopener noreferrer"
              className="inline-flex items-center justify-center rounded-full border border-emerald-200 bg-white px-5 py-3 text-sm font-bold text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-100"
            >
              {ctaLabel}
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'sidebar') {
    return (
      <div className="rounded-[2rem] border border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-white p-5 shadow-sm">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-700">Sponsored</p>
        {title ? <h3 className="mt-3 text-lg font-bold leading-tight text-gray-900">{title}</h3> : null}
        {description ? <p className="mt-3 text-sm leading-6 text-gray-600">{description}</p> : null}
        <a
          href={auditSmartLinkUrl}
          target="_blank"
          rel="nofollow sponsored noopener noreferrer"
          className="mt-5 inline-flex w-full items-center justify-center rounded-full border border-emerald-200 bg-white px-4 py-3 text-sm font-bold text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-100"
        >
          {ctaLabel}
        </a>
      </div>
    );
  }

  if (variant === 'offer') {
    return (
      <a
        href={auditSmartLinkUrl}
        target="_blank"
        rel="nofollow sponsored noopener noreferrer"
        className="group block rounded-[2rem] border border-emerald-100 bg-gradient-to-br from-white via-emerald-50/70 to-emerald-100/40 p-5 shadow-sm transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl"
      >
        {title ? <h3 className="text-lg font-bold leading-tight text-gray-900 transition group-hover:text-emerald-700">{title}</h3> : null}
        {description ? <p className="mt-3 text-sm leading-6 text-gray-600">{description}</p> : null}
        <span className="mt-5 inline-flex items-center justify-center rounded-full border border-emerald-200 bg-white px-4 py-2 text-sm font-bold text-emerald-700 transition group-hover:bg-emerald-100">
          {ctaLabel}
        </span>
      </a>
    );
  }

  if (variant === 'railDirect') {
    return (
      <div ref={containerRef} className="flex w-full justify-end overflow-hidden">
        <div className="relative h-[600px] w-[160px] overflow-hidden rounded-[24px]">
          <div ref={desktopBannerRef} className="flex min-h-[600px] w-[160px] items-start justify-center overflow-hidden" />
          {showIframeFallback ? <DirectAdFallback size="rail" /> : null}
        </div>
      </div>
    );
  }

  if (variant === 'sideMiniDirect') {
    return (
      <div ref={containerRef} className="flex w-full justify-center overflow-hidden">
        <div className="relative h-[50px] w-[320px] overflow-hidden rounded-[18px]">
          <div ref={desktopBannerRef} className="flex min-h-[50px] w-[320px] items-center justify-center overflow-hidden" />
          {showIframeFallback ? <DirectAdFallback size="mini" /> : null}
        </div>
      </div>
    );
  }

  if (variant === 'directWide') {
    return (
      <div ref={containerRef} className="flex w-full justify-center overflow-hidden">
        <div className="relative h-[60px] w-full max-w-[468px] overflow-hidden rounded-[18px]">
          <div ref={desktopBannerRef} className="flex min-h-[60px] w-full max-w-[468px] items-center justify-center overflow-hidden" />
          {showIframeFallback ? <DirectAdFallback size="wide" /> : null}
        </div>
      </div>
    );
  }

  if (variant === 'desktopBanner') {
    return (
      <div ref={containerRef} className="flex w-full justify-center overflow-hidden">
        <div className="relative h-[90px] w-full max-w-[728px] overflow-hidden rounded-[18px]">
          <div ref={desktopBannerRef} className="flex min-h-[90px] w-full max-w-[728px] items-center justify-center overflow-hidden" />
          {showIframeFallback ? <DirectAdFallback size="wide" /> : null}
        </div>
      </div>
    );
  }

  if (variant === 'direct' || minimal) {
    return (
      <div ref={containerRef} className="flex flex-col items-center justify-center">
        <div ref={inlineBannerRef} className="flex min-h-[140px] w-full items-center justify-center overflow-hidden">
          <div id={auditBannerContainerId} className="flex w-full justify-center" />
        </div>
        <div ref={desktopBannerRef} className="mt-4 hidden min-h-[90px] w-full items-center justify-center overflow-hidden md:flex" />
      </div>
    );
  }

  return (
    <div ref={containerRef} className="rounded-[2rem] border border-gray-100 bg-white p-6 shadow-xl">
      {(title || description) && (
        <div className="mb-4">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-gray-400">Sponsored</p>
          {title ? <h3 className="mt-2 text-lg font-bold text-gray-900">{title}</h3> : null}
          {description ? <p className="mt-2 text-sm text-gray-500">{description}</p> : null}
        </div>
      )}
      <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
        <div ref={inlineBannerRef} className="flex min-h-[140px] items-center justify-center">
          <div id={auditBannerContainerId} className="flex w-full justify-center" />
        </div>
        <div ref={desktopBannerRef} className="mt-4 hidden min-h-[90px] items-center justify-center overflow-hidden md:flex" />
      </div>
      <div className="mt-4 flex justify-end">
        <a
          href={auditSmartLinkUrl}
          target="_blank"
          rel="nofollow sponsored noopener noreferrer"
          className="inline-flex items-center justify-center rounded-full border border-emerald-100 bg-emerald-50 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-emerald-700 transition hover:bg-emerald-100"
        >
          {ctaLabel}
        </a>
      </div>
    </div>
  );
}
