# Irkaz reporting defaults

Keep these conventions for future reports unless the user explicitly requests a change.

- Use the Irkaz green and gold layout, existing typography, clear totals and monthly sections for departure lists. Preserve the selected filters and seat category.
- Default to one continuous PDF for dashboard and new report downloads. Keep the existing Sales Report PNG option. Avoid splitting downloads into pages or ZIP files.
- Use “Irkaz Sales Report” for the report email subject. Show emailed reports directly in the message using email-safe HTML and equivalent plain text. Include totals and itemised details. Omit attachments and staff logs. Escape all dynamic HTML and build the email from authorised server data.
- Match the Irkaz Sales Report PNG in the HTML preview and outgoing email. Preserve the logo, date range, totals, green and gold Umrah Registration bar, checkmarked staff cards and itemised departure details.
- Keep scheduled Sales Reports tied to the latest submission by 6 PM Malaysia time. Preserve the missing-report reminder, recipient restrictions and Preview delivery safeguards.
- Test with dummy records and mocked delivery. Verify long reports include the final row and that email payloads have no attachments.

## Departure credit

Managers can edit departures and default to Myself for Achieved increases, even outside the sales roster. Assign to is optional for covering an absence or correcting an entry. Always retain the authenticated editor in the audit trail separately from sales credit. Never add sales credit for unchanged or decreased counts.
