(function () {
  const auditSmartLinkUrl = 'https://thrillingdeepcutlery.com/q3x34uxfn?key=6c6838a7163ee008995b2fcf7d2ade5e';
  const blogBannerWideScriptSrc = 'https://thrillingdeepcutlery.com/6f37b8dd70ce3cda21f9ddc9ee04d4b1/invoke.js';
  const blogBannerMiniScriptSrc = 'https://thrillingdeepcutlery.com/e168e6a17a394ee80aaa171c811b55ad/invoke.js';
  const blogRailScriptSrc = 'https://thrillingdeepcutlery.com/93efc7fa82794860391fa1c4704ee285/invoke.js';
  const publisherReferralUrl = 'https://beta.publishers.adsterra.com/referral/GEzrAep8XC';
  let iframeAdQueue = Promise.resolve();

  function slugify(value) {
    return value
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  }

  function createElement(tagName, className, textContent) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (typeof textContent === 'string') element.textContent = textContent;
    return element;
  }

  function getReadMinutes(article) {
    const wordCount = article.textContent.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(wordCount / 220));
  }

  function hasBannerCreative(slot) {
    return Boolean(slot.querySelector('iframe, img, ins, object, embed, canvas'));
  }

  function injectIframeAd(slot, fallback, options, scriptSrc, dataAttr) {
    if (!slot || slot.querySelector('script[' + dataAttr + '="true"]')) return;

    const revealFallback = function () {
      if (!fallback) return;
      if (!hasBannerCreative(slot)) {
        fallback.hidden = false;
      }
    };

    const observer = new MutationObserver(function () {
      if (hasBannerCreative(slot)) {
        if (fallback) {
          fallback.hidden = true;
        }
        observer.disconnect();
      }
    });
    observer.observe(slot, { childList: true, subtree: true });

    iframeAdQueue = iframeAdQueue.then(function () {
      return new Promise(function (resolve) {
        if (!slot.isConnected) {
          observer.disconnect();
          resolve();
          return;
        }

        const configScript = document.createElement('script');
        configScript.text = 'atOptions = ' + JSON.stringify(options) + ';';

        const bannerScript = document.createElement('script');
        bannerScript.async = false;
        bannerScript.src = scriptSrc;
        bannerScript.setAttribute(dataAttr, 'true');

        const finish = function () {
          window.setTimeout(function () {
            revealFallback();
          }, 1500);
          resolve();
        };

        bannerScript.addEventListener('load', finish, { once: true });
        bannerScript.addEventListener('error', function () {
          revealFallback();
          observer.disconnect();
          resolve();
        }, { once: true });

        slot.appendChild(configScript);
        slot.appendChild(bannerScript);

        window.setTimeout(function () {
          revealFallback();
          resolve();
        }, 5000);
      });
    });
  }

  function injectTopBannerAd(slot, fallback) {
    const isCompact = window.matchMedia('(max-width: 640px)').matches;
    const options = isCompact
      ? {
          key: 'e168e6a17a394ee80aaa171c811b55ad',
          format: 'iframe',
          height: 50,
          width: 320,
          params: {},
        }
      : {
          key: '6f37b8dd70ce3cda21f9ddc9ee04d4b1',
          format: 'iframe',
          height: 60,
          width: 468,
          params: {},
        };

    injectIframeAd(slot, fallback, options, isCompact ? blogBannerMiniScriptSrc : blogBannerWideScriptSrc, 'data-sitescan-blog-banner');
  }

  function injectRailAd(slot, fallback) {
    if (!window.matchMedia('(min-width: 1400px)').matches) return;

    injectIframeAd(
      slot,
      fallback,
      {
        key: '93efc7fa82794860391fa1c4704ee285',
        format: 'iframe',
        height: 600,
        width: 160,
        params: {},
      },
      blogRailScriptSrc,
      'data-sitescan-blog-rail'
    );
  }

  function buildTopBannerAd(slotId) {
    const wrapper = createElement('section', 'blog-banner-ad');
    wrapper.dataset.adSlot = slotId || 'top';
    const label = createElement('p', 'blog-banner-label', 'Advertisement');
    const shell = createElement('div', 'blog-banner-shell');
    const slot = createElement('div', 'blog-banner-slot');
    const fallback = createElement('div', 'blog-banner-fallback', 'Ad slot is loading');

    fallback.hidden = true;

    shell.appendChild(slot);
    shell.appendChild(fallback);
    wrapper.appendChild(label);
    wrapper.appendChild(shell);

    injectTopBannerAd(slot, fallback);

    return wrapper;
  }

  function buildTopStripAd() {
    const wrapper = createElement('section', 'blog-top-strip-ad');
    const label = createElement('p', 'blog-banner-label', 'Advertisement');
    const shell = createElement('div', 'blog-top-strip-shell');
    const slot = createElement('div', 'blog-top-strip-slot');
    const fallback = createElement('div', 'blog-top-strip-placeholder', 'Advertisement');

    fallback.hidden = true;
    shell.appendChild(slot);
    shell.appendChild(fallback);
    wrapper.appendChild(label);
    wrapper.appendChild(shell);

    injectTopBannerAd(slot, fallback);

    return wrapper;
  }

  function buildFloatingRailAd(side) {
    const wrapper = createElement('aside', 'blog-floating-rail is-' + (side || 'right'));
    const shell = createElement('div', 'blog-floating-rail-shell');
    const slot = createElement('div', 'blog-floating-rail-slot');

    shell.appendChild(slot);
    wrapper.appendChild(shell);

    injectIframeAd(
      slot,
      null,
      {
        key: '93efc7fa82794860391fa1c4704ee285',
        format: 'iframe',
        height: 600,
        width: 160,
        params: {},
      },
      blogRailScriptSrc,
      'data-sitescan-blog-rail-' + (side || 'right')
    );
    return wrapper;
  }

  function buildStickyNavAd() {
    const bar = createElement('div', 'blog-sticky-nav-ad');
    const shell = createElement('div', 'blog-sticky-nav-shell');
    const slot = createElement('div', 'blog-sticky-nav-slot');
    const fallback = createElement('div', 'blog-sticky-nav-placeholder', 'Sponsored');

    fallback.hidden = true;
    shell.appendChild(slot);
    shell.appendChild(fallback);
    bar.appendChild(shell);

    injectTopBannerAd(slot, fallback);
    return bar;
  }

  function ensureHeadingIds(headings) {
    const used = new Set();

    headings.forEach((heading) => {
      let baseId = heading.id || slugify(heading.textContent || '');
      if (!baseId) {
        baseId = 'section';
      }

      let candidate = baseId;
      let counter = 2;
      while (used.has(candidate)) {
        candidate = baseId + '-' + counter;
        counter += 1;
      }

      used.add(candidate);
      heading.id = candidate;

      if (!heading.querySelector('.heading-anchor')) {
        const anchor = createElement('a', 'heading-anchor', '#');
        anchor.href = '#' + candidate;
        anchor.setAttribute('aria-label', 'Copy link to this section');
        heading.appendChild(anchor);
      }
    });
  }

  function buildMetaCard(article, headings) {
    const wordCount = article.textContent.trim().split(/\s+/).filter(Boolean).length;
    const readMinutes = getReadMinutes(article);
    const metaCard = createElement('section', 'card panel blog-meta-card');
    const eyebrow = createElement('p', 'eyebrow', 'Read time');
    const heading = createElement('h3', '', 'Before you start');
    const intro = createElement(
      'p',
      '',
      'Use the guide at your own pace, then run a free audit when you want to check a real page.'
    );
    const stats = createElement('div', 'blog-pill-row');

    [
      readMinutes + ' min read',
      headings.filter((item) => item.tagName === 'H2').length + ' sections',
      Math.max(1, Math.round(wordCount / 100)) + ' key points',
    ].forEach((label) => {
      stats.appendChild(createElement('span', 'blog-pill', label));
    });

    metaCard.appendChild(eyebrow);
    metaCard.appendChild(heading);
    metaCard.appendChild(intro);
    metaCard.appendChild(stats);
    return metaCard;
  }

  function addArticleByline(article) {
    if (article.querySelector('.article-byline')) return;

    const title = article.querySelector('h1');
    if (!title) return;

    const readMinutes = getReadMinutes(article);
    const modifiedDate = (() => {
      const date = new Date(document.lastModified);
      if (Number.isNaN(date.getTime())) return '';
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    })();

    const byline = createElement('div', 'article-byline');
    const avatar = createElement('span', 'article-byline-avatar', 'S');
    const copy = createElement('div', 'article-byline-copy');
    const author = createElement('span', 'article-byline-author', 'SiteScan Pro');
    const meta = createElement('span', 'article-byline-meta', `${modifiedDate ? `Updated ${modifiedDate} · ` : ''}${readMinutes} min read`);

    copy.appendChild(author);
    copy.appendChild(meta);
    byline.appendChild(avatar);
    byline.appendChild(copy);
    title.insertAdjacentElement('afterend', byline);
  }

  function buildTocCard(headings) {
    const tocCard = createElement('section', 'card panel toc-card');
    const eyebrow = createElement('p', 'eyebrow', 'Sections');
    const heading = createElement('h3', '', 'Jump to what matters');
    const list = createElement('nav', 'toc-links');

    headings
      .filter((item) => item.tagName === 'H2')
      .forEach((item) => {
        const link = createElement('a', 'toc-link', item.textContent.replace('#', '').trim());
        link.href = '#' + item.id;
        link.dataset.targetId = item.id;
        list.appendChild(link);
      });

    tocCard.appendChild(eyebrow);
    tocCard.appendChild(heading);
    tocCard.appendChild(list);
    return tocCard;
  }

  function buildChecklistCard(headings) {
    const checklistHeadings = headings.filter((item) => item.tagName === 'H2').slice(0, 8);
    const storageKey = 'ssp-blog-checklist:' + window.location.pathname;
    const saved = (() => {
      try {
        return JSON.parse(localStorage.getItem(storageKey) || '{}');
      } catch {
        return {};
      }
    })();

    const checklistCard = createElement('section', 'card panel checklist-card');
    const eyebrow = createElement('p', 'eyebrow', 'Checklist');
    const heading = createElement('h3', '', 'Track what you reviewed');
    const intro = createElement('p', '', 'Mark the sections you want to come back to after checking a real page.');
    const list = createElement('div', 'checklist-items');

    checklistHeadings.forEach((item) => {
      const label = createElement('label', 'checklist-item');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = Boolean(saved[item.id]);
      checkbox.addEventListener('change', function () {
        saved[item.id] = checkbox.checked;
        try {
          localStorage.setItem(storageKey, JSON.stringify(saved));
        } catch {
          // Ignore local storage issues.
        }
      });

      const text = createElement('span', '', item.textContent.replace('#', '').trim());
      label.appendChild(checkbox);
      label.appendChild(text);
      list.appendChild(label);
    });

    checklistCard.appendChild(eyebrow);
    checklistCard.appendChild(heading);
    checklistCard.appendChild(intro);
    checklistCard.appendChild(list);
    return checklistCard;
  }

  function buildAuditCard() {
    const auditCard = createElement('section', 'card panel audit-cta-card');
    const eyebrow = createElement('p', 'eyebrow', 'Try It Live');
    const heading = createElement('h3', '', 'Turn this advice into a technical audit');
    const intro = createElement(
      'p',
      '',
      'Run a live audit on any public website, compare the report with the guide, and keep exploring the fixes that matter most.'
    );
    const actions = createElement('div', 'actions');

    const primary = createElement('a', 'button button-primary', 'Run free audit');
    primary.href = '/?utm_source=blog&utm_medium=resource&utm_campaign=technical_audit';

    const secondary = createElement('a', 'button button-secondary', 'Browse all guides');
    secondary.href = '/resources/';

    actions.appendChild(primary);
    actions.appendChild(secondary);
    auditCard.appendChild(eyebrow);
    auditCard.appendChild(heading);
    auditCard.appendChild(intro);
    auditCard.appendChild(actions);
    return auditCard;
  }

  function isPublisherReferralContext(pathname) {
    return (
      pathname.includes('ad-revenue') ||
      pathname.includes('adsterra') ||
      pathname.includes('monetize') ||
      pathname.includes('monetizing') ||
      pathname.includes('ads-are-not-earning') ||
      pathname.includes('smartlinks') ||
      pathname.includes('traffic-needed-calculator')
    );
  }

  function buildPublisherReferralCard() {
    const card = createElement('aside', 'publisher-referral-card');
    const eyebrow = createElement('p', 'publisher-referral-eyebrow', 'For website owners');
    const heading = createElement('h3', 'publisher-referral-title', 'Looking for another way to earn from your traffic?');
    const copy = createElement(
      'p',
      'publisher-referral-copy',
      'Compare available formats and choose an option that fits your website, audience, and traffic level.'
    );
    const link = createElement('a', 'button button-primary publisher-referral-action', 'Explore monetization options');

    link.href = publisherReferralUrl;
    link.target = '_blank';
    link.rel = 'nofollow sponsored noopener noreferrer';
    link.dataset.publisherReferral = 'contextual-card';

    card.appendChild(eyebrow);
    card.appendChild(heading);
    card.appendChild(copy);
    card.appendChild(link);
    return card;
  }

  function addPublisherReferralCard(article) {
    if (!isPublisherReferralContext(window.location.pathname)) return;
    if (article.querySelector('.publisher-referral-card')) return;
    article.appendChild(buildPublisherReferralCard());
  }

  function trackPublisherReferralLinks(root) {
    root.querySelectorAll('[data-publisher-referral]').forEach(function (link) {
      if (link.dataset.publisherReferralTracked === 'true') return;
      link.dataset.publisherReferralTracked = 'true';
      link.addEventListener('click', function () {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: 'publisher_referral_clicked',
          referral_placement: link.dataset.publisherReferral || 'unknown',
          page_path: window.location.pathname,
        });
      });
    });
  }

  const relatedGuides = [
    { href: '/resources/website-audit-cost-calculator/', title: 'Website Audit Cost Calculator (2026)' },
    { href: '/resources/search-console-generative-ai-performance-report/', title: 'Search Console Generative AI Performance Report: What It Shows' },
    { href: '/resources/optimize-for-generative-ai-search/', title: "How to Optimize for Generative AI Search: Google's 2026 Guide" },
    { href: '/resources/googlebot-2mb-crawl-limit/', title: "Googlebot's 2MB Crawl Limit: Does Your HTML Get Cut Off?" },
    { href: '/resources/ad-revenue-calculator/', title: 'Ad Revenue Calculator: Estimate Website Earnings' },
    { href: '/resources/traffic-needed-calculator/', title: 'Traffic Needed Calculator for Website Ad Revenue' },
    { href: '/resources/why-website-ads-are-not-earning/', title: 'Why Your Website Ads Are Not Earning Money' },
    { href: '/resources/how-to-monetize-website-with-low-traffic/', title: 'How to Monetize a Website With Low Traffic' },
    { href: '/resources/how-much-traffic-for-adsterra/', title: 'How Much Traffic Do You Need for Adsterra?' },
    { href: '/resources/how-to-increase-website-ad-revenue/', title: 'How to Increase Website Ad Revenue Without Ruining UX' },
    { href: '/resources/seo-checklist-before-monetizing-website/', title: 'SEO Checklist Before Monetizing a Website With Ads' },
    { href: '/resources/how-to-get-organic-traffic-new-website/', title: 'How to Get Organic Traffic for a New Website' },
    { href: '/resources/search-console-impressions-no-clicks/', title: 'Google Search Console Shows Impressions But No Clicks' },
    { href: '/resources/technical-seo-audit-for-small-business/', title: 'Technical SEO Audit for Small Business Websites' },
    { href: '/resources/website-audit-report-example/', title: 'Website Audit Report Example: What a Useful Report Should Show' },
    { href: '/resources/local-business-website-audit/', title: 'Local Business Website Audit: SEO, Speed, and Trust Checks' },
    { href: '/resources/technical-seo-audit-cost-small-business/', title: 'Technical SEO Audit Cost for Small Business Websites' },
    { href: '/resources/old-website-stops-getting-traffic/', title: 'Why an Old Website Stops Getting Traffic and What to Check First' },
    { href: '/resources/best-free-website-audit-tools/', title: 'Best Free Website Audit Tools for Small Websites (2026)' },
    { href: '/resources/free-website-health-checker/', title: 'Free Website Health Checker: What to Look For Before You Trust One' },
    { href: '/resources/free-website-seo-checker/', title: 'Free Website SEO Checker: What It Should Actually Test' },
    { href: '/resources/technical-seo-audit-tool-beginners/', title: 'Technical SEO Audit Tool for Beginners: What to Check First' },
    { href: '/resources/website-audit-tool-small-business/', title: 'Website Audit Tools for Small Business Websites: What Matters Most' },
    { href: '/resources/google-ai-overviews-ai-mode-2026/', title: 'How to Show Up in Google AI Overviews and AI Mode in 2026' },
    { href: '/resources/search-console-ai-powered-configuration-2026/', title: "How to Use Google Search Console's AI-Powered Configuration in 2026" },
    { href: '/resources/google-trends-content-ideas-2026/', title: 'How to Use Google Trends in 2026 to Find Content Ideas' },
    { href: '/resources/smartlinks-without-website/', title: 'Earn With Smartlinks Without a Website (Beginner Guide)' },
    { href: '/resources/how-to-get-seen-on-google-2026/', title: 'How to Get Your Website Seen on Google in 2026' },
    { href: '/resources/technical-seo-checklist/', title: 'Technical SEO Checklist for Small Websites' },
    { href: '/resources/get-indexed-on-google/', title: 'How to Get a Website Indexed on Google' },
    { href: '/resources/website-audit-checklist-small-business/', title: 'Website Audit Checklist for Small Business Sites' },
    { href: '/resources/fix-broken-links/', title: 'How to Find and Fix Broken Links' },
    { href: '/resources/how-to-choose-a-website-audit-tool/', title: 'How to Choose a Website Audit Tool' },
    { href: '/resources/why-sitemap-matters/', title: 'Why Sitemap.xml Matters for Small Websites' },
    { href: '/resources/improve-core-web-vitals/', title: 'How to Improve Core Web Vitals' },
    { href: '/resources/how-to-fix-slow-website/', title: 'How to Fix a Slow Website' },
  ];

  const relatedGuideGroups = {
    monetization: [
      '/resources/ad-revenue-calculator/',
      '/resources/traffic-needed-calculator/',
      '/resources/why-website-ads-are-not-earning/',
      '/resources/how-to-increase-website-ad-revenue/',
      '/resources/how-much-traffic-for-adsterra/',
      '/resources/how-to-monetize-website-with-low-traffic/',
    ],
    seoGrowth: [
      '/resources/search-console-generative-ai-performance-report/',
      '/resources/optimize-for-generative-ai-search/',
      '/resources/how-to-get-organic-traffic-new-website/',
      '/resources/search-console-impressions-no-clicks/',
      '/resources/how-to-get-seen-on-google-2026/',
      '/resources/get-indexed-on-google/',
      '/resources/technical-seo-checklist/',
      '/resources/seo-checklist-before-monetizing-website/',
    ],
    technicalSeo: [
      '/resources/googlebot-2mb-crawl-limit/',
      '/resources/optimize-for-generative-ai-search/',
      '/resources/technical-seo-audit-for-small-business/',
      '/resources/technical-seo-checklist/',
      '/resources/technical-seo-audit-tool-beginners/',
      '/resources/free-website-seo-checker/',
      '/resources/how-to-fix-slow-website/',
      '/resources/improve-core-web-vitals/',
    ],
    audit: [
      '/resources/website-audit-cost-calculator/',
      '/resources/website-audit-report-example/',
      '/resources/website-audit-checklist-small-business/',
      '/resources/best-free-website-audit-tools/',
      '/resources/free-website-health-checker/',
      '/resources/how-to-choose-a-website-audit-tool/',
      '/resources/technical-seo-audit-cost-small-business/',
    ],
  };

  const relatedGuideLabels = {
    monetization: {
      eyebrow: 'Next for revenue',
      heading: 'Keep improving your ad earnings',
    },
    seoGrowth: {
      eyebrow: 'Next for traffic',
      heading: 'Build stronger organic visibility',
    },
    technicalSeo: {
      eyebrow: 'Next for SEO fixes',
      heading: 'Clean up the technical blockers',
    },
    audit: {
      eyebrow: 'Next for audits',
      heading: 'Turn the report into better pages',
    },
    default: {
      eyebrow: 'Related guides',
      heading: 'Keep learning with these guides',
    },
  };

  function getRelatedGuideGroup(currentPath) {
    if (
      currentPath.includes('ad-revenue') ||
      currentPath.includes('adsterra') ||
      currentPath.includes('monetize') ||
      currentPath.includes('monetizing') ||
      currentPath.includes('ads-are-not-earning') ||
      currentPath.includes('smartlinks')
    ) {
      return 'monetization';
    }

    if (
      currentPath.includes('organic-traffic') ||
      currentPath.includes('search-console') ||
      currentPath.includes('generative-ai') ||
      currentPath.includes('ai-search') ||
      currentPath.includes('get-seen') ||
      currentPath.includes('indexed-on-google')
    ) {
      return 'seoGrowth';
    }

    if (
      currentPath.includes('technical-seo') ||
      currentPath.includes('googlebot') ||
      currentPath.includes('core-web-vitals') ||
      currentPath.includes('slow-website') ||
      currentPath.includes('free-website-seo-checker')
    ) {
      return 'technicalSeo';
    }

    if (
      currentPath.includes('website-audit') ||
      currentPath.includes('audit-report') ||
      currentPath.includes('audit-cost') ||
      currentPath.includes('health-checker')
    ) {
      return 'audit';
    }

    return 'default';
  }

  function buildRelatedGuidesCard(currentPath) {
    const groupName = getRelatedGuideGroup(currentPath);
    const groupPaths = relatedGuideGroups[groupName] || [];
    const groupedLinks = groupPaths
      .map((href) => relatedGuides.find((item) => item.href === href))
      .filter(Boolean);
    const fallbackLinks = relatedGuides.filter((item) => item.href !== currentPath);
    const links = [...groupedLinks, ...fallbackLinks]
      .filter((item, index, list) => item.href !== currentPath && list.findIndex((candidate) => candidate.href === item.href) === index)
      .slice(0, 6);
    if (!links.length) return null;

    const labels = relatedGuideLabels[groupName] || relatedGuideLabels.default;
    const card = createElement('section', 'card panel related-guides-card');
    const eyebrow = createElement('p', 'eyebrow', labels.eyebrow);
    const heading = createElement('h3', '', labels.heading);
    const intro = createElement('p', 'related-guides-intro', 'Open one of these next to continue the same topic and get more value from this guide.');
    const grid = createElement('div', 'related-guides-grid');

    links.forEach((item) => {
      const link = createElement('a', 'related-guide');
      link.href = item.href;

      const title = createElement('span', 'related-guide-title', item.title);
      const cta = createElement('span', 'related-guide-cta', 'Read guide');

      link.appendChild(title);
      link.appendChild(cta);
      grid.appendChild(link);
    });

    const allGuides = createElement('a', 'related-guides-all', 'View all resources');
    allGuides.href = '/resources/';

    card.appendChild(eyebrow);
    card.appendChild(heading);
    card.appendChild(intro);
    card.appendChild(grid);
    card.appendChild(allGuides);
    return card;
  }

  function addRelatedGuides(article) {
    if (article.querySelector('.related-guides-card')) return;
    const existing = Array.from(article.querySelectorAll('h2')).some((heading) =>
      heading.textContent.toLowerCase().includes('related guide')
    );
    if (existing) return;

    const card = buildRelatedGuidesCard(window.location.pathname);
    if (!card) return;

    article.appendChild(card);
  }

  function addQuickTakeaways(article, headings) {
    const introParagraph = article.querySelector('h1 + p');
    if (!introParagraph) return;

    const takeaways = headings
      .filter((item) => item.tagName === 'H2')
      .slice(0, 4)
      .map((item) => item.textContent.replace('#', '').trim());

    if (!takeaways.length) return;

    const card = createElement('section', 'blog-takeaways');
    const title = createElement('p', 'blog-takeaways-title', 'In short');
    const list = createElement('ul', 'blog-takeaways-list');

    takeaways.forEach((item) => {
      const listItem = createElement('li', '', item);
      list.appendChild(listItem);
    });

    card.appendChild(title);
    card.appendChild(list);
    introParagraph.insertAdjacentElement('afterend', card);
  }

  function addTopBannerAd(article) {
    if (article.querySelector('.blog-banner-ad[data-ad-slot="top"]')) return;

    const firstSectionHeading = article.querySelector('h2');
    if (firstSectionHeading) {
      let insertAfter = firstSectionHeading;
      let cursor = firstSectionHeading.nextElementSibling;

      while (cursor && cursor.tagName !== 'H2') {
        insertAfter = cursor;
        cursor = cursor.nextElementSibling;
      }

      insertAfter.insertAdjacentElement('afterend', buildTopBannerAd('top'));
      return;
    }

    const anchor = article.querySelector('h1');
    if (!anchor) return;

    anchor.insertAdjacentElement('afterend', buildTopBannerAd('top'));
  }

  function addTopStripAd(main) {
    if (main.querySelector('.blog-top-strip-ad')) return;

    const firstCard = main.querySelector('article.prose, .article-layout, .hero-copy, .hero-grid, section.card, .card');
    if (!firstCard) return;

    main.insertBefore(buildTopStripAd(), firstCard);
  }

  function addMidBannerAd(article, headings) {
    if (article.querySelector('.blog-banner-ad[data-ad-slot="mid"]')) return;
    if (!headings.length) return;

    const midHeading = headings.filter((item) => item.tagName === 'H2')[1] || headings[1];
    if (!midHeading) return;

    let insertAfter = midHeading;
    let cursor = midHeading.nextElementSibling;

    while (cursor && cursor.tagName !== 'H2') {
      insertAfter = cursor;
      cursor = cursor.nextElementSibling;
    }

    insertAfter.insertAdjacentElement('afterend', buildTopBannerAd('mid'));
  }

  function addFloatingRailAd() {
    if (!window.matchMedia('(min-width: 1280px)').matches) return;
    if (!document.querySelector('.blog-floating-rail.is-right')) {
      document.body.appendChild(buildFloatingRailAd('right'));
    }
    if (!document.querySelector('.blog-floating-rail.is-left')) {
      document.body.appendChild(buildFloatingRailAd('left'));
    }
  }

  function addStickyNavAd() {
    const header = document.querySelector('header.cine-topbar, header.topbar');
    if (!header || header.querySelector('.blog-sticky-nav-ad')) return;
    header.appendChild(buildStickyNavAd());
  }

  function addBottomBannerAd(article) {
    if (article.querySelector('.blog-banner-ad[data-ad-slot="bottom"]')) return;
    const anchor = article.querySelector('.related-guides-card, .publisher-referral-card');
    const banner = buildTopBannerAd('bottom');
    if (anchor) {
      anchor.insertAdjacentElement('beforebegin', banner);
    } else {
      article.appendChild(banner);
    }
  }

  function addProgressBar(article) {
    const shell = createElement('div', 'article-progress');
    const bar = createElement('div', 'article-progress-bar');
    shell.appendChild(bar);
    document.body.appendChild(shell);

    function update() {
      const rect = article.getBoundingClientRect();
      const articleTop = window.scrollY + rect.top;
      const articleHeight = Math.max(article.offsetHeight - window.innerHeight, 1);
      const progress = Math.min(1, Math.max(0, (window.scrollY - articleTop + 120) / articleHeight));
      bar.style.transform = 'scaleX(' + progress + ')';
    }

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
  }

  function wireActiveSection(headings, tocLinks) {
    if (!('IntersectionObserver' in window) || !tocLinks.length) return;

    const linkMap = new Map();
    tocLinks.forEach((link) => linkMap.set(link.dataset.targetId, link));

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          tocLinks.forEach((link) => link.classList.remove('is-active'));
          const link = linkMap.get(entry.target.id);
          if (link) link.classList.add('is-active');
        });
      },
      {
        rootMargin: '-30% 0px -55% 0px',
        threshold: 0,
      }
    );

    headings
      .filter((item) => item.tagName === 'H2')
      .forEach((heading) => observer.observe(heading));
  }

  function init() {
    const main = document.querySelector('main.container.hero');
    const article = main && main.querySelector('article.prose');
    if (!main) return;
    if (!article) {
      document.body.classList.remove('blog-medium');
      addTopStripAd(main);
      return;
    }

    document.body.classList.add('blog-medium');

    const headings = Array.from(article.querySelectorAll('h2, h3'));
    if (!headings.length) return;

    ensureHeadingIds(headings);
    addStickyNavAd();
    addArticleByline(article);
    addTopStripAd(main);
    addQuickTakeaways(article, headings);
    addTopBannerAd(article);
    addMidBannerAd(article, headings);
    addPublisherReferralCard(article);
    addRelatedGuides(article);
    addBottomBannerAd(article);
    addFloatingRailAd();
    addProgressBar(article);

    if (!main.querySelector('.article-layout')) {
      const layout = createElement('div', 'article-layout');
      const sidebar = createElement('aside', 'article-sidebar');

      main.insertBefore(layout, article);
      layout.appendChild(article);
      layout.appendChild(sidebar);

      sidebar.appendChild(buildMetaCard(article, headings));
      sidebar.appendChild(buildTocCard(headings));
      sidebar.appendChild(buildChecklistCard(headings));
      sidebar.appendChild(buildAuditCard());

      const tocLinks = Array.from(sidebar.querySelectorAll('.toc-link'));
      wireActiveSection(headings, tocLinks);
    }

    trackPublisherReferralLinks(document);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
