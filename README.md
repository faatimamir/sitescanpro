<div align="center">
  <img width="1200" height="475" alt="SiteScan Pro" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# SiteScan Pro

SiteScan Pro is a website auditing application for checking technical SEO, performance, accessibility, and website best practices. Visitors can run public audits without creating an account. Registered users can save reports and use a personal AI assistant with their audit context.

## Features

### Website audits
- Run website audits without signing in.
- Review audit scores and detected issues.
- Inspect findings with priority, supporting evidence, an explanation of why each issue matters, and recommended fixes.
- Export audit reports as PDF.
- Review saved audit history from your account.

### AI workspace
- Sign in to access your personal AI workspace.
- Ask questions about a selected website audit.
- Use audit-aware suggested questions to get started.
- Keep conversations associated with your audit history.
- Configure an AI provider and model using your own API key.

### Provider settings
- Add and manage supported AI providers.
- Select a model from the provider's available model list where discovery is supported.
- Test a provider connection before saving.
- Edit or remove saved providers.
- Save and apply settings without leaving the dashboard.
- Provider credentials are stored using the application's encrypted credential storage.

### Audit progress
- Compare the latest and previous saved audit scores for the same website.
- Use the comparison to see whether overall audit results have improved or declined.

## Getting started

**Prerequisites:** Node.js and npm.

1. Clone the repository:
   ```bash
   git clone https://github.com/faatimamir/sitescanpro.git
   cd sitescanpro
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a local `.env` file and configure the environment variables required by your setup. At minimum, the existing local scan setup uses:
   ```env
   GEMINI_API_KEY=your_key
   PAGESPEED_API_KEY=your_key
   ```
   Keep real credentials out of source control. Depending on the enabled account and server features, configure the corresponding Supabase and server-side environment settings as documented in the deployment configuration.
4. Start the development server:
   ```bash
   npm run dev
   ```

## Available scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the local development server. |
| `npm run build` | Generate the sitemap and build the production frontend. |
| `npm run lint` | Run the TypeScript check with `tsc --noEmit`. |

## Deployment

The application is configured for Vercel. The production build command is:

```bash
npm run build
```

Set the required environment variables in the Vercel project settings. When changes are merged into the configured production branch (`main`), Vercel can deploy automatically if the repository's Git integration and production-branch settings are enabled.

## Scan and PDF analytics

The frontend pushes privacy-limited events to the Google Tag Manager data layer:

- `scan_started`
- `scan_completed`
- `scan_failed`
- `pdf_download_started`
- `pdf_downloaded`
- `pdf_download_failed`
- `audit_shared`
- `audit_summary_copied`
- `audit_badge_copied`
- `audit_cost_calculator_used`
- `audit_cost_estimate_copied`
- `audit_cost_scan_clicked`
- `publisher_referral_clicked`

Events include a random `scan_id`, the scanned hostname (not the full URL), and relevant duration or result metadata.

To send these events to GA4:

1. In Google Tag Manager, create a **Custom Event** trigger using this regular expression:
   ```regex
   ^(scan_started|scan_completed|scan_failed|pdf_download_started|pdf_downloaded|pdf_download_failed|audit_shared|audit_summary_copied|audit_badge_copied|audit_cost_calculator_used|audit_cost_estimate_copied|audit_cost_scan_clicked|publisher_referral_clicked)$
   ```
2. Create a **Google Analytics: GA4 Event** tag connected to the site's Google tag.
3. Set the event name to the built-in GTM variable `{{Event}}`.
4. Attach the custom-event trigger, preview the container, and publish it.
5. Verify events in GA4 DebugView, then use **Reports → Engagement → Events** for totals.

Use `scan_completed` for successful report totals and `pdf_downloaded` for completed PDF generation totals. Historical PDF downloads from before these events were added cannot be recovered.

## Security notes

- Never commit API keys, service-role keys, encryption keys, or other secrets.
- Keep server-only credentials in the deployment environment, not browser code.
- Use a strong, persistent encryption secret for stored provider credentials. Rotating it may make previously stored credentials unreadable unless they are re-encrypted first.
- Do not expose one user's saved reports, conversations, or provider credentials to another account.

## Project status

SiteScan Pro is under active development. Check the repository's open pull requests and issues for current implementation and validation status.
