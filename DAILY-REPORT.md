# Daily manager report

Vercel Cron calls GET /api/cron/manager-report at 10:00 UTC (18:00 Malaysia) every day, including weekends. Cron runs only on production deployments. Choose a Vercel plan with minute-level scheduling if the hour-wide Hobby execution window is unacceptable. Inbox arrival depends on the email provider.

## Before enabling

1. Confirm who can release to production. Use a separate staging database and leave delivery disabled there.
2. Verify the sender domain in Resend, including SPF and DKIM. Set LEADS_FROM_EMAIL and RESEND_API_KEY in Vercel Production. Set CRON_SECRET to a long random secret. Never expose it to the browser.
3. Check LEADS_MANAGERS against confirmed, active Supabase accounts and the app email restrictions. Everyone on this list with access gets their own email. CSV import permission alone does not qualify. The staging demo exception does not grant production access. LEADS_MANAGER_EMAIL is for the separate manual action only.
4. After approval, set LEADS_DAILY_ENABLED=true and redeploy production before the first submission. Check Vercel Cron Jobs and confirm VERCEL_PROJECT_PRODUCTION_URL resolves to the login page.
5. Import the CSV and submit today's combined report by 17:55 Malaysia time. Only the latest single-day submission by 18:00 counts. A weekly submission does not qualify. Missing submissions produce a reminder. After-cutoff edits do not trigger another send.
6. Check Vercel logs for accepted, skipped and failed counts. Alert on errors or a missing run by 18:10 on a minute-level plan. Check Resend for actual delivery, bounces and spam complaints. A successful API response indicates acceptance only.

## Recovery

The job retries transient provider failures twice. Vercel does not automatically replay missed jobs. Use Run in Vercel Cron Jobs after correcting a configuration or provider failure on the same Malaysia day after 18:00. Successful recipients are skipped. Recheck manager permissions before replay. Pause by setting LEADS_DAILY_ENABLED=false and redeploying.

Daily submissions store the manager-rendered A4 PDF as a separate REPORT_ATTACHMENT record in AuditLog. Restrict direct database access and plan retention before launch. Reports exceeding 10 pages or 4,000,000 bytes of source images use the signed-in report link alone. The link opens the latest submission for that date, which may change after cutoff. The attached PDF preserves the cutoff version.
