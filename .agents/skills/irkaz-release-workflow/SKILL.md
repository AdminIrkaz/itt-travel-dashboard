---
name: irkaz-release-workflow
description: Use for Irkaz production releases, master pull requests, emergency hotfixes, rollback planning, version tags, and synchronising production fixes back to staging.
---

# Production releases and hotfixes

Use `master` for production and `staging` for integration. For routine development use `irkaz-feature-workflow`.

## Promote a tested change

1. Fetch branches and tags. Identify the accepted staging commit, version and staging PR. Check what differs on each side before proposing a release.

   ```sh
   git fetch origin --prune --tags
   git log --left-right --oneline origin/master...origin/staging
   git diff --stat origin/master origin/staging
   ```

2. Create a release branch from the tested commit, such as `git switch -c release/<topic>-vX.Y.Z <tested-sha>` after replacing placeholders. Keep unrelated staging changes out. If the release contains only selected commits, start from master, apply the reviewed commits and retest the resulting tree. Resolve conflicts intentionally and review production-only changes.
3. Open a draft PR against `master` using the staging version and link the staging PR. Include scope, risks, tests, configuration, migration needs and rollback plan. Check the candidate against the tested tree with `git diff --exit-code <tested-sha> HEAD` for a full promotion. Investigate differences and test the final candidate.
4. Production deployment follows a master merge. Confirm authorisation covers this release. Honour prior explicit approval for the same scope. Stop for a decision if the scope changed or authorisation is missing. Treat data changes, email activation and live test sends as separate actions.
5. Verify the base, approved head, latest checks and required reviews. Use the repository's merge strategy and bind the merge to the reviewed SHA, for example `gh pr merge <number> --merge --match-head-commit <reviewed-sha>`. Never bypass protection rules.
6. Verify the merge commit's Vercel deployment and the stable production hostname. Check database health and the affected feature. Distinguish sign-in redirects from successful authenticated checks. Report the version, merge commit, PR, URL, results and anything unverified.
7. Reconcile production-only fixes back into staging via a reviewed PR. If both trees already match, avoid an unnecessary sync. Preserve existing staging tags. Document the production merge SHA separately if it differs. Clean up only authorised, merged topic branches.

## Urgent fixes and recovery

- Branch `hotfix/<topic>` from the current `origin/master`. Reproduce the failure with a regression test. Limit the change to the production issue, run checks, and use the same review, approval and deployment verification steps. Bring the fix back to staging before the next release.
- If verification fails, pause further rollouts. Identify the last known healthy deployment and check database compatibility. Propose a revert PR or an authorised Vercel rollback. Keep Git history intact. Treat data recovery separately and verify again after recovery.

[Requested Git workflow reference](https://medium.com/@3l4un1ck/optimizing-your-git-workflow-best-practices-for-master-and-develop-branches-472b1738cc06)
