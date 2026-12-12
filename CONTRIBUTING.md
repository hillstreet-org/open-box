# Contributing to Open Box

Open Box is a maintained fork of [rclone/rclone-web](https://github.com/rclone/rclone-web). Keep changes focused, reviewable, and compatible with the upstream Rclone Web interface and Rclone RC API.

## Branch model

- `main`: stable integration branch. Changes enter through pull requests.
- `feat/<short-name>`: new features.
- `fix/<short-name>`: bug fixes.
- `chore/<short-name>`: maintenance, CI, and dependency work.
- `docs/<short-name>`: documentation-only changes.
- `upstream-sync/<date-or-version>`: upstream synchronization proposals.

Do not commit directly to `main`. Keep pull requests focused and avoid combining upstream syncs with unrelated product changes.

## Local validation

Use the lockfile and the repository's package scripts:

```bash
npm ci
npm run lint
npm test
```

The test command builds the application and runs the Playwright suite. Install the Playwright Chromium browser before running tests locally:

```bash
npx playwright install chromium
```

## Upstream maintenance

The canonical upstream is `rclone/rclone-web`. Review upstream changes before syncing. Open a pull request from an upstream sync branch; do not force-push or automatically merge upstream changes into `main`.

## Security

- Never commit API keys, OAuth client secrets, access tokens, private Rclone configuration, or user data.
- Use GitHub Actions secrets for CI credentials and least-privilege tokens.
- Do not expose the Rclone RC API directly to the public internet.
- Protect Rclone configuration and token files with restrictive filesystem permissions.
- Review changes that alter remote creation, transfer, delete, move, or sync behavior carefully.

## Releases

Release artifacts must be built from reviewed commits on `main`. Use version tags and publish release notes that identify the corresponding Rclone Web upstream revision and Open Box changes.
