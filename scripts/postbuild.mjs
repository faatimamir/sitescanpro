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

const faviconTag = '    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />\n';
const adsterraScriptUrl = 'https://pl28932669.effectivegatecpm.com/c3/07/85/c30785c39ea7425699d6423fff302b85.js';
const adsterraScriptTag = `    <script src="${adsterraScriptUrl}"></script>\n`;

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

  if (html.includes('</body>') && !html.includes(adsterraScriptUrl)) {
    html = html.replace('</body>', `${adsterraScriptTag}</body>`);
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
    const metaTag = `    <meta name="msvalidate.01" content="${escapedVerification}" />\n`;
    writeFileSync(indexHtmlPath, indexHtml.replace('</head>', `${metaTag}</head>`), 'utf8');
  }
}
