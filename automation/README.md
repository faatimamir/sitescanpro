# SiteScan Pro browser automation

Standalone Node.js / Playwright script. Its package and dependencies are separate
from the website application; it does not change or start the website server.

## Setup (Node.js 20 or newer)

```powershell
cd D:\personal\sitescanpro\automation
npm install
```

`npm install` also installs the Chromium browser used by this script. If the
browser is removed later, or you previously installed with scripts disabled, run
`npm run install:browser` from this folder to repair it.

## Run

```powershell
npm start
```

Opens a new Chromium window, visits the homepage, enters
`https://www.sitescanpro.org/`, clicks **Scan Site** once, waits for the report,
and scrolls down. No screenshots are captured or saved. The browser closes after
a five-second pause. Running a scan calls the website's normal scan backend.

Fill the field and scroll without starting a scan:

```powershell
npm start -- --fill-only
```

Other examples:

```powershell
npm start -- --headless --hold-ms 0
npm start -- --site-url https://example.com/ --timeout-ms 300000
npm start -- --page-url http://localhost:3000/ --fill-only
npm start -- --help
```

Use the homepage as the page URL; resource articles do not contain the scan form.
Failures produce an error message and exit code 1. Dependencies are ignored by Git. The script
performs one run per invocation; it does not schedule recurring scans.
