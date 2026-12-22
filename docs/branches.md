# Three-branch staging rollout

BGS is Bangsar, AOR is Alor Setar and JHB is Johor Bahru. Each departure currently belongs to one branch. Do not duplicate a shared departure across branches because that would inflate capacity. Confirm the inventory model before entering shared trips.

## Activation

1. Verify the staging Supabase project, take a snapshot and pause writes. Restrict older deployments that use this database before enabling multi-branch data. Older clients and servers may read across branches or create unassigned rows.
2. Run prisma/staging/01-branches.sql once in the staging SQL editor. The server must use a trusted database connection with access to auth.users and the protected tables. The application enforces branch permissions. Direct anon and authenticated table access is revoked.
3. Confirm the first HQ user's email is allowed by the login configuration. Replace the placeholder with the approved Supabase Auth UUID and verify the home branch. Run only after approval and verify exactly one returned row.

```sql
INSERT INTO public."BranchMember" ("userId", branch, role)
SELECT id, 'BGS', 'HQ' FROM auth.users
WHERE id = '<approved-uuid>'::uuid AND email_confirmed_at IS NOT NULL
  AND deleted_at IS NULL AND (banned_until IS NULL OR banned_until < now())
RETURNING *;
```

4. Deploy the feature to restricted staging. In Branches, HQ assigns each confirmed account a home branch and staff or manager role. Membership does not override login restrictions. Unassigned accounts see the access page. Only a database administrator should provision additional HQ access.
5. Reconcile unassigned departures and audit rows, including daily totals and deleted departures, against approved branch mappings. Leave uncertain rows unassigned. Verify counts and totals before reopening writes. Changing a current membership leaves historical activity in the original branch.

## Dummy acceptance cases

- Bangsar staff record 3 pax. Bangsar shows 3 and the other two branches show zero. A forged AOR request must fail, including reads, edits and restores.
- An Alor Setar manager credits an absent AOR colleague with 2 pax. The report credits the colleague and the audit identifies the manager. A JHB colleague cannot be selected.
- HQ switches between branches and checks the report and exported image labels. Revoke a dummy account and check its next data request is denied.

If activation fails, pause access and preserve the snapshot and new writes. Avoid restoring an unscoped app against mixed data. Production rollout requires separate approval.
