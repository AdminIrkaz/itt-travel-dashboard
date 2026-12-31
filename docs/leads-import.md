# Sales Report import

The feature/leads-import Vercel Preview is an isolated browser demo at /reports. Import first. Dummy accounts follow the descending assignment counts. Only recipient names, counts are stored locally. Use synthetic data on shared machines.

For signed-in deployments configure two server variables. LEADS_STAFF_MAP is a JSON object such as `{"Sample Agent":"agent@example.test"}`. LEADS_IMPORTERS is a comma-separated list of authorised account emails. Review account matches in Staff log before locking. For each unlinked Operations recipient, select **Exclude as Ops**. Other unmapped names still block production imports until linked. The importer is logged separately from the credited recipient.

Use one full daily UTF-8 CSV. Column F must be Assigned To. Each included assignment counts once even if a contact repeats. Exclusions apply only to the current file. The preview and audit entry show how many assignments were excluded. An Ops-only file cannot lock the day. The current Malaysia day is used regardless of file timestamps. The first import locks that day. Historical lead totals are preserved. Call figures are ignored. Midnight opens a new day.

## Staging pull requests

Fetch origin with tags and push the feature branch. Run `npm run pr:staging -- "Summary" "Description"` to open a draft titled with the next patch after the latest staging tag. Check for other pending releases before merging. This command does not create release tags or merge changes.

## Email manager

Email manager previews the selected report as an inline HTML email. Preview cannot send email. For future live delivery configure LEADS_MANAGER_EMAIL (one approved address), LEADS_FROM_EMAIL (verified sender) and RESEND_API_KEY server-side. Only addresses in LEADS_MANAGERS can view the management report and send it. Import rights are independent. Delivery requires an explicit Send to manager action. The server rebuilds totals from saved records at send time and sends HTML and plain text through Resend. Identical requests use a provider idempotency key. No contact CSV is attached.

## Staff log and manager report

Use /reports?view=log for the daily CSV and lock status. The staff log has no PDF or email action. Staff see their own count and importers see the full assignment list. Set LEADS_MANAGERS to a comma-separated list of authorised manager account emails. Signed-in staff open their own leads and Umrah registrations at /reports. Only managers can view team totals and export the manager report. The destination LEADS_MANAGER_EMAIL is separate from access permissions.

The isolated preview allows both views. The manager report starts with fictional staff and three sample departures. After a CSV import, the preview assigns fictional Umrah registrations to the first recipients for illustration. Never use those figures for performance evaluation.

On staging only, the designated test uploader can submit without a separate admin role. Unmapped rows left unchecked on staging count under an unlinked CSV name and do not appear as a personal credit. Set LEADS_STAFF_MAP before importing for personal credit. Production still requires explicit importer permissions and a mapping for every included recipient.

## Combined submission

The designated staging uploader also has manager access on staging. Import the daily file in Staff log, then open Sales Report. Select All staff and apply the date range. Submit report records one combined snapshot and the signed-in submitter. Managers can review the latest submitted report for the same period. Changed data can be submitted as a new revision. Submission does not send email or grant individual staff management access.
