-- Apply once to the staging project after verifying the project ID.
-- Historical rows remain unassigned until separately reconciled.
BEGIN;
SET LOCAL search_path = public;
CREATE TABLE "BranchMember" (
  "userId" uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  branch text NOT NULL CHECK (branch IN ('BGS','AOR','JHB')),
  role text NOT NULL CHECK (role IN ('STAFF','MANAGER','HQ'))
);
CREATE INDEX "BranchMember_branch_idx" ON "BranchMember"(branch);
ALTER TABLE "BranchMember" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "BranchMember" FROM PUBLIC, anon, authenticated;
ALTER TABLE "Departure" ADD COLUMN branch text CHECK (branch IN ('BGS','AOR','JHB'));
ALTER TABLE "AuditLog" ADD COLUMN branch text CHECK (branch IN ('BGS','AOR','JHB'));
CREATE INDEX "Departure_branch_deletedAt_idx" ON "Departure"(branch,"deletedAt");
CREATE INDEX "AuditLog_branch_createdAt_idx" ON "AuditLog"(branch,"createdAt");
ALTER TABLE "Departure" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "Departure", "AuditLog" FROM PUBLIC, anon, authenticated;
COMMIT;
