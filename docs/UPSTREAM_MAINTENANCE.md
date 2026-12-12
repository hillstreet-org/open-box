# Upstream maintenance

Canonical upstream: `https://github.com/rclone/rclone-web`

## Policy

- Keep `main` as the HillStreet integration branch.
- Synchronize upstream only through a dedicated `upstream-sync/*` branch and pull request.
- Never force-push or merge upstream directly into `main`.
- Review every changed file, dependency, workflow, and release note before merging.
- Resolve conflicts manually; do not auto-resolve application, security, or deployment configuration conflicts.
- Preserve HillStreet-specific branding and platform integrations unless a reviewed upstream change requires a deliberate adaptation.

## Manual procedure

```bash
git remote add upstream https://github.com/rclone/rclone-web.git
git fetch upstream --tags
git switch -c upstream-sync/YYYY-MM-DD origin/main
git merge --no-commit --no-ff upstream/main
# Resolve conflicts and run npm ci, npm run lint, npm test.
git commit
git push -u origin HEAD
```

Open a pull request to `main` and review the complete diff. If merge conflicts occur, abort the merge and investigate rather than discarding local work.

## Automation

Any scheduled sync automation must create a review branch and pull request only. It must never merge or deploy automatically.
