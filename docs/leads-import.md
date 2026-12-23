# Leads Report import

The feature/leads-import Vercel Preview is an isolated browser demo at /reports. Import first. Dummy accounts follow the descending assignment counts. Only recipient names, counts and demo activity are stored locally. Use synthetic data on shared machines.

For signed-in deployments configure two server variables. LEADS_STAFF_MAP is a JSON object such as `{"Sample Agent":"agent@example.test"}`. LEADS_IMPORTERS is a comma-separated list of authorised account emails. Unmapped names block the whole import. Review the account matches before locking. The importer is logged separately from the credited recipient.

Use one full daily UTF-8 CSV. Column F must be Assigned To. Each nonblank assignment counts once even if a contact repeats. The current Malaysia day is used regardless of file timestamps. The first import locks that day. Calls are separate and lock once per signed-in staff email per Malaysia day, including zero. Existing daily entries retain their historical totals. Midnight opens a new day.

## Staging pull requests

Fetch origin with tags and push the feature branch. Run `npm run pr:staging -- "Summary" "Description"` to open a draft titled with the next patch after the latest staging tag. Check for other pending releases before merging. This command does not create release tags or merge changes.
