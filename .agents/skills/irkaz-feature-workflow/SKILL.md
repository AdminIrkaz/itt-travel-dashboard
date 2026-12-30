---
name: irkaz-feature-workflow
description: Use for starting dashboard changes, creating feature branches, testing fixes, preparing versioned pull requests, and promoting reviewed changes to Irkaz staging.
---

# Feature work and staging

In this repository, `staging` serves the integration role commonly named `develop`. `master` deploys to production. Use the existing branch names. For production promotion or urgent production fixes, use `irkaz-release-workflow`.

1. Check the working tree, current upstream, open PRs and available worktrees. Fetch remote branches and tags. Preserve unrelated edits. If the current checkout has other work, create a separate worktree from the integration tip.
2. Start a focused `feature/<short-description>` or `fix/<short-description>` from `origin/staging`. Resume an existing branch for the same change when appropriate. For a business rule, record two or three expected outcomes, including an edge case.
3. Use dummy data and separate staging Supabase credentials. Confirm the database project and login project both point to staging before any test write. Never print credentials. Keep outbound email disabled on Preview.
4. Make small, descriptive commits. Stage only relevant files. Check the staged diff and run the applicable tests. For app changes run `npm test` and `npx tsc --noEmit` with installed project dependencies. Test the affected UI and permissions. Inspect build scripts before running them since the staging build can seed data.
5. Fetch again and review the complete change with `git diff origin/staging...HEAD`. Integrate upstream changes as needed, preserving shared history. Retest after resolving conflicts. Avoid force pushes to shared branches.
6. When a PR is requested, push the topic branch and run `npm run pr:staging -- "Short description" "Scope, test evidence, risks and rollback"`. The helper creates a draft using the latest reachable staging version tag plus one patch. Check for collisions with open PRs and recent releases, especially when a tag is missing. Update an existing PR instead of duplicating it.
7. Check the base, head SHA, review requirements and Vercel result for that commit. Merge through the PR only when authorised. Verify the staging deployment for the resulting merge commit, then test the stable staging URL and the changed workflow with dummy data. A passing health check only confirms connectivity.
8. Record the tested commit, PR, results and remaining limitations. Follow the established version tagging convention after staging acceptance. Never move an existing shared tag. Keep production promotion separate.

Example starting commands, with an example branch name to replace for each task

```sh
git status --short --branch
git worktree list
git fetch origin --prune --tags
git switch -c feature/report-date-filter origin/staging
```

[Requested Git workflow reference](https://medium.com/@3l4un1ck/optimizing-your-git-workflow-best-practices-for-master-and-develop-branches-472b1738cc06)
