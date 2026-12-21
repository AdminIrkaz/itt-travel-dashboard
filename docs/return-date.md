# Return date on new and edited trips

A return is optional. When known, it must be on or after departure.
For a dummy trip departing on 2028-03-01, apply these rules to both creates and edits.

| Return | Expected outcome |
| --- | --- |
| 2028-02-29 | Reject with HTTP 400 before writing any changes. Show “Return date cannot be before departure.” |
| 2028-03-01 | Accept the same-day trip. |
| Blank | Accept and store a null return date. |
