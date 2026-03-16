import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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
