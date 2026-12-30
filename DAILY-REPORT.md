# Daily manager report

Managers use **Automation** in the sidebar to choose a daily Malaysia time in 15-minute steps. The default is 6 PM. Changes take effect the following Malaysia day. The latest REPORT_SCHEDULE audit entry before local midnight controls the cutoff. The earliest choice is 12:15 AM so a same-day submission is possible.

Vercel Cron checks GET /api/cron/manager-report every 15 minutes on production. This requires a Vercel plan supporting subdaily cron jobs. Scheduled delivery occurs on the first check at or after the cutoff, including weekends. Provider acceptance is recorded separately for each inbox and day, so later checks skip recipients already accepted. Inbox arrival depends on the provider.

## Before enabling

1. Confirm who can release to production. Use a separate staging database and leave delivery disabled there.
2. Verify the sender domain in Resend, including SPF and DKIM. Set LEADS_FROM_EMAIL and RESEND_API_KEY in Vercel Production. Set CRON_SECRET to a long random secret. Never expose it to the browser.
3. For Bangsar, verify LEADS_REPORT_RECIPIENTS separately from LEADS_MANAGERS. Only the three distribution addresses receive daily emails. Unset LEADS_MANAGER_EMAIL. Confirm the manager and three staff accounts are active in Supabase. Keep LEADS_DAILY_ENABLED=false until approved.
4. After approval, set LEADS_DAILY_ENABLED=true and redeploy production before the first submission. Check Vercel Cron Jobs and confirm VERCEL_PROJECT_PRODUCTION_URL resolves to the login page.
5. Import the CSV and submit today's combined report before the displayed cutoff. Only the latest single-day submission by the cutoff counts. A weekly submission does not qualify. Missing submissions produce a reminder. After-cutoff edits do not trigger another send.
6. Check Vercel logs for accepted, skipped and failed counts. Alert on errors or a missing run within 15 minutes after the cutoff. Check Resend for actual delivery, bounces and spam complaints. A successful API response indicates acceptance only.

## Recovery

The job retries transient provider failures twice. Vercel does not automatically replay missed jobs. Use Run in Vercel Cron Jobs after correcting a configuration or provider failure on the same Malaysia day after the cutoff. Successful recipients are skipped. Recheck the distribution list before replay. Pause by setting LEADS_DAILY_ENABLED=false and redeploying.

Daily emails render the saved REPORT_SUBMITTED snapshot inline as HTML with a plain-text alternative. The scheduler uses the latest submission at the cutoff. Historical PDF records are ignored.

## Staging example only

Keep these example permissions separate from the Bangsar production roster below.

```dotenv
ALLOWED_EMAIL_DOMAINS=irkaztravel.com,irkaz.com
LEADS_MANAGERS=arif@irkaz.com,danishasyraaf@irkaz.com
LEADS_IMPORTERS=arif@irkaz.com
APPROVED_STAFF_EMAILS=
LEADS_FROM_EMAIL="Irkaz Travel & Tours <reports@notify.irkaztravel.com>"
LEADS_DAILY_ENABLED=false
```

- Verify both managers in Supabase Auth. Either corporate domain can supply managers. CSV import is a separate permission.
- With both domains configured, authenticated irkaztravel.com staff can sign in. An irkaz.com account requires manager access or individual approval via APPROVED_STAFF_EMAILS or ALLOWED_EMAILS. Keep existing ALLOWED_EMAILS restrictions and add any missing authorised users there, including managers. A populated list restricts both domains. Check ACHIEVED_STAFF_EMAILS separately for salesperson attribution.
- The plural setting replaces ALLOWED_EMAIL_DOMAIN. Without it, the legacy settings still apply. Review existing irkaz.com staff before switching. Do not change account addresses or historical assignments automatically.
- Staging keeps email sending and webhook ingestion disabled. Check Leads Report → Email activity with a manager, then check that a staff user cannot open /reports/mail.

### Production checklist after release approval

1. Verify notify.irkaztravel.com for sending in Resend. Copy the exact DKIM, SPF and bounce MX records into the authoritative DNS zone. Preserve the root cPanel MX and Google Workspace configuration. Use a send-only RESEND_API_KEY limited to the verified domain.
2. Launch outbound only. Leave LEADS_INBOUND_DOMAIN and RESEND_RECEIVE_API_KEY unset. No receiving domain, inbound MX or reply routing is required.
3. Register https://YOUR-PRODUCTION-HOST/api/webhooks/resend for email.sent, email.delivered, email.delivery_delayed, email.bounced, email.failed and email.complained. If approved, enable open and click tracking and subscribe to email.opened and email.clicked. These signals do not prove someone read a message.
4. Store the signing secret in RESEND_WEBHOOK_SECRET. Confirm that CRON_SECRET and the sending-only RESEND_API_KEY are configured separately. Keep secrets server-side.
5. After approval, verify the outbound sender and webhook with a controlled test before enabling the daily schedule. Confirm delivery events in Email activity and Resend. Reply tracking is deferred.

Activity lists the latest 100 events for scheduled emails. Signed delivery events are verified and deduplicated. The CRM does not collect replies in this configuration.

## Bangsar production distribution

Set LEADS_REPORT_RECIPIENTS to the approved comma-separated corporate inboxes for both daily reports and missing-report reminders. This overrides automatic manager selection and disables the older manual single-address sender. No CRM login is needed to receive these messages. Leave the variable completely unset for the original manager-based behaviour. Empty or invalid lists stop delivery. When using inbox distribution, remove retired mailboxes from this setting directly since account suspension does not remove email recipients.

Use ALLOWED_EMAILS for the exact CRM roster, ACHIEVED_STAFF_EMAILS for the three sales staff, and LEADS_MANAGERS and LEADS_IMPORTERS for the Bangsar lead manager alone. Map all four CSV names using LEADS_STAFF_MAP. Confirmed accounts must exist for each CRM user. The missing-report link is for forwarding to the lead manager. It grants no access.

Keep LEADS_DAILY_ENABLED=false while preparing master. Apply the production roster only after the code is released and access is verified. Never copy staging database credentials or seed data into production. This configuration assumes a Bangsar-only database and does not implement branch isolation.
