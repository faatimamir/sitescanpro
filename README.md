<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/32507ba5-49ab-46a9-b56a-03caf3af3d82

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set your keys in `.env`:
   `GEMINI_API_KEY=your_key`
   `PAGESPEED_API_KEY=your_key`
3. Run the app:
   `npm run dev`

## Deploy On Vercel

This project is now set up with:

- a local Express dev server in `server.ts`
- a Vercel serverless route in `api/analyze-url.ts`
- shared scan logic in `lib/analyze-site.ts`

To deploy:

1. Import the repo into Vercel
2. Set the framework build command to `npm run build`
3. Set the output directory to `dist`
4. Add the same environment variables from `.env` in the Vercel project settings

## Scan and PDF analytics

The frontend pushes these privacy-limited events to the Google Tag Manager data layer:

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

To send them to GA4:

1. In Google Tag Manager, create a **Custom Event** trigger using this regular expression:
   `^(scan_started|scan_completed|scan_failed|pdf_download_started|pdf_downloaded|pdf_download_failed|audit_shared|audit_summary_copied|audit_badge_copied|audit_cost_calculator_used|audit_cost_estimate_copied|audit_cost_scan_clicked|publisher_referral_clicked)$`
2. Create a **Google Analytics: GA4 Event** tag connected to the site's Google tag.
3. Set the event name to the built-in GTM variable `{{Event}}`.
4. Attach the custom-event trigger, preview the container, and publish it.
5. Verify the events in GA4 DebugView, then use GA4 **Reports > Engagement > Events** for totals.

Use `scan_completed` for successful report totals and `pdf_downloaded` for completed PDF generation totals. Historical PDF downloads from before these events were added cannot be recovered.
