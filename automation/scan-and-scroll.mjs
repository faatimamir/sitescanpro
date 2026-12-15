import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    'page-url': { type: 'string', default: 'https://www.sitescanpro.org/' },
    'site-url': { type: 'string', default: 'https://www.sitescanpro.org/' },
    'fill-only': { type: 'boolean', default: false },
    headless: { type: 'boolean', default: false },
    'timeout-ms': { type: 'string', default: '240000' },
    'hold-ms': { type: 'string', default: '5000' },
    help: { type: 'boolean', default: false },
  },
});

if (values.help) {
  console.log(`Usage: npm start -- [options]
  --page-url URL     Page containing the scan form (default: SiteScan Pro homepage)
  --site-url URL     Website to enter (default: https://www.sitescanpro.org/)
  --fill-only        Fill the form and scroll without submitting a scan
  --headless         Run without a visible browser window
  --timeout-ms N     Scan timeout in milliseconds (default: 240000)
  --hold-ms N        Keep the browser open at the end (default: 5000)`);
  process.exit(0);
}

for (const name of ['page-url', 'site-url']) {
  const url = new URL(values[name]);
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error(`--${name} must use http or https.`);
  }
}
const timeout = Number(values['timeout-ms']);
const hold = Number(values['hold-ms']);
if (!Number.isFinite(timeout) || timeout <= 0 || !Number.isFinite(hold) || hold < 0) {
  throw new Error('--timeout-ms must be positive and --hold-ms must be nonnegative.');
}

const { chromium } = await import('playwright');
let browser;

try {
  browser = await chromium.launch({ headless: values.headless });
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  page.setDefaultTimeout(30000);
  console.log(`Opening ${values['page-url']}`);
  await page.goto(values['page-url'], { waitUntil: 'domcontentloaded' });
  const field = page.getByPlaceholder('https://www.sitescanpro.org/', { exact: true });
  await field.waitFor({ state: 'visible' });
  await field.fill(values['site-url']);
  console.log(`Entered ${values['site-url']}`);

  if (!values['fill-only']) {
    const submit = page.getByRole('button', { name: 'Scan Site', exact: true });
    await submit.click();
    console.log('Scan submitted. Waiting for the report…');
    // This input is disabled while the request runs, then enabled on success or error.
    await page.waitForFunction(() => {
      const input = document.querySelector('input[placeholder="https://www.sitescanpro.org/"]');
      return input && !input.disabled;
    }, undefined, { timeout });
    const error = page.locator('main .bg-red-50').first();
    if (await error.isVisible()) throw new Error(`Scan failed: ${await error.innerText()}`);
    // The report is lazy-loaded after the request completes.
    await page.getByRole('button', { name: 'Download PDF', exact: false }).first()
      .waitFor({ state: 'visible', timeout });
    console.log('Report loaded.');
  }

  console.log('Scrolling down the page…');
  await page.evaluate(() => window.scrollTo(0, 0));
  // Bounded steps also handle sections that expand as they become visible.
  let bottomCount = 0;
  for (let step = 0; step < 120 && bottomCount < 3; step += 1) {
    await page.evaluate(() => window.scrollBy({ top: window.innerHeight * 0.75, behavior: 'smooth' }));
    await page.waitForTimeout(650);
    const atBottom = await page.evaluate(() =>
      window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 5);
    bottomCount = atBottom ? bottomCount + 1 : 0;
  }
  console.log('Scrolling finished.');
  if (hold) await page.waitForTimeout(hold);
} catch (error) {
  if (error.message.includes("Executable doesn't exist")) {
    console.error('Chromium is missing. From the automation folder, run:\n  npm run install:browser\nThen run:\n  npm start');
  } else {
    console.error(`Automation failed: ${error.message}`);
  }
  process.exitCode = 1;
} finally {
  await browser?.close();
}
