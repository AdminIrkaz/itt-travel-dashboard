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

## Irkaz access and branded mail

Set each value separately in the Vercel project. Apply the access settings to staging first and redeploy. These are examples, not credentials.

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
2. Enable receiving for inbound.irkaztravel.com in Resend. Add the supplied receiving MX record there. Configure LEADS_INBOUND_DOMAIN=inbound.irkaztravel.com only once receiving works. The app sets a unique Reply-To per daily report and recipient. Replies to the general sender mailbox do not enter the CRM.
3. Register https://YOUR-PRODUCTION-HOST/api/webhooks/resend for email.sent, email.delivered, email.delivery_delayed, email.bounced, email.failed, email.complained and email.received. If approved, enable open and click tracking and subscribe to email.opened and email.clicked. These signals do not prove someone read a message.
4. Store the webhook signing secret in RESEND_WEBHOOK_SECRET. To display plain-text replies on demand, set RESEND_RECEIVE_API_KEY to a server-only key with receiving read access. Never expose these values in chat or client code. Configure CRON_SECRET as described above.
5. Only after approval enable LEADS_DAILY_ENABLED and redeploy. Confirm delivery and reply events using one controlled test report. Check the manager page and provider logs before wider use. If either sender or inbound setup is incomplete keep automation off.

Activity lists the latest 100 events for scheduled emails. Webhooks are verified and deduplicated. Replies must match the generated address and the original recipient's From address. This is a routing check, not identity verification or approval. The CRM stores event metadata and attachment counts. Managers can request up to 12,000 characters of plain text from Resend. Review attachments in Resend. Delivery events for older untracked messages and separate manual emails are outside this view.

## Bangsar production distribution

Set LEADS_REPORT_RECIPIENTS to the approved comma-separated corporate inboxes for both daily PDFs and missing-report reminders. This overrides automatic manager selection and disables the older manual single-address sender. No CRM login is needed to receive these messages. Leave the variable completely unset for the original manager-based behaviour. Empty or invalid lists stop delivery. When using inbox distribution, remove retired mailboxes from this setting directly since account suspension does not remove email recipients.

Use ALLOWED_EMAILS for the exact CRM roster, ACHIEVED_STAFF_EMAILS for the three sales staff, and LEADS_MANAGERS and LEADS_IMPORTERS for the Bangsar lead manager alone. Map all four CSV names using LEADS_STAFF_MAP. Confirmed accounts must exist for each CRM user. A report submitted for email distribution before cutoff requires the PDF. The missing-report link is for forwarding to the lead manager. It grants no access.

Keep LEADS_DAILY_ENABLED=false while preparing master. Apply the production roster only after the code is released and access is verified. Never copy staging database credentials or seed data into production. This configuration assumes a Bangsar-only database and does not implement branch isolation.
