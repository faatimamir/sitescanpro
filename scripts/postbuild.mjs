import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const publicDir = path.join(rootDir, 'public');
const distDir = path.join(rootDir, 'dist');

if (!existsSync(publicDir) || !existsSync(distDir)) {
  process.exit(0);
}

mkdirSync(distDir, { recursive: true });
cpSync(publicDir, distDir, {
  recursive: true,
  force: true,
});

const faviconTag = '    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />\\n';
const adsenseClientId = 'ca-pub-9748832884257953';
const adsenseScriptTag = `    <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClientId}" crossorigin="anonymous"></script>\\n`;
const inlineBannerContainerId = 'container-3dbfab62c8a04b022a98b2058790f817';
const inlineBannerScriptUrl = 'https://pl28932747.effectivegatecpm.com/3dbfab62c8a04b022a98b2058790f817/invoke.js';
const socialBarScriptUrl = 'https://pl28932835.effectivegatecpm.com/03/26/6c/03266cadd5c23f680f43dbd3aa0445f1.js';
const smartLinkUrl = 'https://thrillingdeepcutlery.com/q3x34uxfn?key=6c6838a7163ee008995b2fcf7d2ade5e';
const autoAdSection = `        <section class="section ad-panel">
          <div class="card panel ad-slot">
            <div class="ad-stack">
              <div>
                <div id="${inlineBannerContainerId}"></div>
                <script async="async" data-cfasync="false" src="${inlineBannerScriptUrl}"></script>
              </div>
              <div class="desktop-banner-slot">
                <script>
                  atOptions = {
                    key: '559c9217d12903a1579318d7e2fefb6d',
                    format: 'iframe',
                    height: 90,
                    width: 728,
                    params: {},
                  };
                </script>
                <script src="https://www.highperformanceformat.com/559c9217d12903a1579318d7e2fefb6d/invoke.js"></script>
              </div>
            </div>
          </div>
        </section>
`;
const socialBarScriptTag = `    <script src="${socialBarScriptUrl}"></script>\\n`;
const smartLinkMarkup = `        <div class="smartlink-footer">
          <a class="smartlink-chip" href="${smartLinkUrl}" target="_blank" rel="nofollow sponsored noopener noreferrer">Sponsored Offer</a>
        </div>
`;

const walkFiles = (dir) => {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const entryPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(entryPath));
      continue;
    }

    if (entry.isFile()) {
      files.push(entryPath);
    }
  }

  return files;
};

for (const filePath of walkFiles(distDir)) {
  if (!filePath.endsWith('.html')) continue;

  let html = readFileSync(filePath, 'utf8');

  if (html.includes('</head>') && !html.includes('rel="icon"')) {
    html = html.replace('</head>', `${faviconTag}</head>`);
  }

  if (html.includes('</head>') && !html.includes(adsenseClientId)) {
    html = html.replace('</head>', `${adsenseScriptTag}</head>`);
  }

  if (html.includes('class="shell"') && html.includes('</main>') && !html.includes(inlineBannerContainerId)) {
    html = html.replace('</main>', `${autoAdSection}</main>`);
  }

  if (html.includes('class="shell"') && !html.includes(smartLinkUrl)) {
    if (html.includes('</footer>')) {
      html = html.replace('</footer>', `${smartLinkMarkup}</footer>`);
    } else if (html.includes('</main>')) {
      html = html.replace('</main>', `${smartLinkMarkup}</main>`);
    }
  }

  if (html.includes('class="shell"') && html.includes('</body>') && !html.includes(socialBarScriptUrl)) {
    html = html.replace('</body>', `${socialBarScriptTag}</body>`);
  }

  writeFileSync(filePath, html, 'utf8');
}

const bingVerification = process.env.BING_VERIFICATION_CONTENT?.trim();
const indexHtmlPath = path.join(distDir, 'index.html');

if (bingVerification && existsSync(indexHtmlPath)) {
  const indexHtml = readFileSync(indexHtmlPath, 'utf8');
  const escapedVerification = bingVerification
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

  if (!indexHtml.includes('name="msvalidate.01"')) {
    const metaTag = `    <meta name="msvalidate.01" content="${escapedVerification}" />\\n`;
    writeFileSync(indexHtmlPath, indexHtml.replace('</head>', `${metaTag}</head>`), 'utf8');
  }
}
