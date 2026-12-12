# Open Box — HillStreet Rclone Distribution

## Product direction

Open Box is HillStreet's maintained distribution and management interface built on the official rclone engine and Rclone Web UI. Keep upstream rclone as the storage engine; do not reimplement provider protocols.

## Repository

- GitHub: https://github.com/hillstreet-org/open-box
- Default branch: main
- Development branch: chore/hillstreet-platform-setup
- Current application: Vite + React + TypeScript
- Existing scripts: `npm run build`, `npm run lint`, `npm test`
- Existing storage SDK dependencies: `rclone-sdk`, `rclone-i18n`

## Operating model

1. Web UI communicates with a private rclone Remote Control (RC) endpoint through a server-side gateway.
2. Never expose the RC endpoint directly to the public internet.
3. Authenticate interactive users through Clerk only when multi-user access is enabled.
4. Store provider credentials encrypted at rest; never put secrets in browser bundles, source control, logs, or client-visible API responses.
5. Keep each user's remote configuration isolated and enforce server-side authorization for every operation.
6. Use read-only OAuth scopes for Google Drive during initial connection and inventory.
7. Use explicit copy jobs for collection into the warehouse. Do not use destructive sync or move operations as default behavior.
8. Keep audit logs for account connections, file operations, transfers, and administrative changes.

## Infrastructure responsibilities

- GitHub: source of truth, PR review, CI and release tags.
- Docker Hub: publish versioned application/engine images after registry ownership and credentials are configured.
- Cloudflare: DNS, Tunnel/Access or Pages/Workers as appropriate; never proxy long-running transfer execution through a Worker.
- Linear: delivery tracking.
- Sentry: application error monitoring and release health.
- Notion: internal project decisions and operational notes.
- GitBook: developer and operator documentation.
- Clerk: optional end-user authentication for multi-user/public deployments; not needed for a private single-user local deployment.

## Deployment topology

- Frontend: static web UI hosting where compatible with the current Vite build.
- Backend gateway: persistent container/service close to rclone.
- Rclone engine: persistent container with durable config/cache volumes and a dedicated least-privilege OS user.
- Remote Control: bind to loopback/private network only; gateway authenticates and authorizes every request.
- Persistent state: encrypted configuration and metadata backups; do not store provider tokens in D1 as plaintext.
- Public access: Cloudflare Tunnel to the gateway; do not publish the RC port.

## Release and image policy

- Pin rclone and application versions.
- Build immutable version tags and a moving stable tag only after CI passes.
- Publish SBOM/provenance where supported.
- Preserve upstream LICENSE and notices.
- Never publish an image containing credentials, user data, or a pre-populated rclone config.
- Roll out to staging first; production deployment requires a separate approval.

## Integration status / remaining setup

- GitHub repository: existing and writable.
- GitHub CI: added in the HillStreet setup branch; must pass before merge.
- Docker Hub: registry namespace/repository and token must be confirmed/configured as GitHub Actions secrets.
- Cloudflare: account connection verified; target zone/domain and hosting topology must be confirmed before DNS or production changes.
- Linear: Open Box project created in Hillstreet Groups.
- Sentry: existing `open-box` project found in `hillstreet` organization; confirm DSN is stored as a server-side secret before enabling.
- Notion: connector has multiple workspaces; no workspace write performed because the intended workspace was not unambiguous.
- GitBook: private documentation space created in HillStreet organization.
- Clerk: optional; only configure if multi-user access is required. Existing Clerk application must be identified before changing anything.

## Safety constraints

- Free tiers/software only; do not activate paid services or upgrades.
- Preserve existing resources and production configurations.
- No destructive production changes.
- Keep Google Drive read-only initially.
- Use copy-only collection workflows; never delete source files after upload.
