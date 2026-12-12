# Open Box deployment and runtime boundaries

## Repository identity

This repository is the HillStreet fork of `rclone/rclone-web`. It contains the Rclone Web browser interface. The application requires a running Rclone process; a static Cloudflare Worker or Pages deployment alone cannot provide the Rclone RC API or persistent local configuration.

## Container

The root Dockerfile builds the web frontend with Node.js and runs it with the official Rclone container image. The runtime requires:

- `RCLONE_GUI_USER` and `RCLONE_GUI_PASS` supplied as runtime secrets.
- Persistent `/config/rclone` for Rclone remote configuration.
- Persistent `/data` for any data deliberately made available to the container.
- Application port 5572 and Rclone API port 5573.

The Compose example binds the API port to loopback by default. Do not expose the Rclone API publicly without an authenticated, network-restricted design. Do not commit runtime credentials or Rclone configuration.

## Cloudflare boundary

Cloudflare DNS and proxying can front the public web endpoint. Cloudflare Pages/Workers can host static assets or proxy suitable HTTP traffic, but do not replace the persistent Rclone process, mounted volumes, or Rclone RC API. Keep the Rclone API private to the application network or a protected access layer.

## Existing production resource warning

The existing Railway project named `open-box` currently runs the image `hillstreet/open-box:main-034feaa`, starts `/entrypoint.sh server`, mounts a 50 GB volume at `/opt/openlist/data`, and serves the custom domain `open-box.space` on port 5244. Its runtime logs identify OpenList. This is not the Rclone Web runtime defined by this repository.

Do not attach this repository's container to that existing service or repurpose its volume until the product/runtime ownership is deliberately reconciled. Preserve the current service, volume, environment variables, and domain.

## Deployment gate

A separate Rclone Web runtime must have its own persistent configuration volume and explicitly supplied runtime credentials. Deploy only after confirming the intended product, service, storage, domain, and operating-cost budget. No deployment is triggered by this documentation or by the container build workflow.

## Validation

- `npm ci`
- `npm run lint`
- `npm test` (requires the Rclone executable and Playwright Chromium)
- `docker build -t open-box:rclone-web .`
- Start only in a disposable test environment with temporary credentials and test data.

## Cloudflare static frontend

The Vite frontend can be deployed as Cloudflare Worker static assets using `wrangler.jsonc`:

- Worker name: `open-box-web`.
- Static asset directory: `./dist`.
- SPA fallback: enabled for client-side routes.
- Default deployment hostname: `open-box-web.<account-subdomain>.workers.dev`.
- No custom domain or DNS record is attached by this configuration.
- `npm run deploy:cloudflare:preview` deploys the preview worker `open-box-web-preview`; `npm run deploy:cloudflare` targets `open-box-web`.

Static asset hosting is separate from the Rclone runtime. The browser UI still needs an authenticated Rclone RC endpoint. Do not put RC credentials in Worker variables, frontend bundles, D1, or source control, and do not expose the RC API directly. A private gateway or Cloudflare Access-protected path to a persistent Rclone service is required for production use.

Cloudflare Workers Free can serve static assets, but it does not provide free persistent container compute. Cloudflare Containers require the Workers Paid plan. Docker Hub stores and distributes the image; it does not run it. Do not treat either static hosting or an image registry as the Rclone execution host.

## Official rclone engine pin

The Dockerfile uses the official `rclone/rclone` image pinned to `1.76.1`. Update `RCLONE_VERSION` only after checking the official rclone changelog, release notes, and compatibility tests. Keep upstream rclone and `rclone/rclone-web` as canonical upstreams; HillStreet changes remain in this repository and are proposed through reviewed PRs.


## Cloudflare Pages production site

Cloudflare Pages project `open-box` is connected to `hillstreet-org/open-box` on the `main` branch. Its production build uses `npm run build`, repository root `/`, and output directory `dist`. The custom domain is `open-box.space`, backed by a proxied CNAME to `open-box-2ek.pages.dev`.

Pages is the public static frontend host. It does not run Rclone, persist remote configurations, or expose the Rclone RC API. Keep the Rclone runtime as a separate service with persistent storage and authenticated private connectivity. Do not attach the Pages frontend to an unprotected RC endpoint.

A successful GitHub CI build does not by itself prove that Pages has deployed. Verify the latest Pages deployment state, production URL, custom-domain HTTP validation, and TLS certificate before marking the site live.

## Live wiring (verified 2026-12-12)

- Pages production env: `VITE_RC_URL=https://rc.open-box.space` prefills the login RC URL (returning visitors keep a non-empty saved URL). `VITE_SENTRY_DSN` is the public Sentry client DSN for project `hillstreet/open-box`; the SDK chunk loads lazily only when it is set. Errors only, no tracing or replay.
- The Pages project has no GitHub webhook installed. `.github/workflows/pages-deploy.yml` triggers the project deploy hook (`github-main`, branch `main`) on every push to `main`, using the `PAGES_DEPLOY_HOOK` repository secret. Deployments show trigger type `deploy_hook`.
- Interim free runtime: official `rclone gui` v1.76.1 runs on the maintainer Mac under LaunchAgents `space.openbox.rclone` and `space.openbox.cloudflared` (both `caffeinate`-guarded). The existing `open-box-tunnel` exposes only `rc.open-box.space` to `http://127.0.0.1:5573`; a catch-all ingress returns 404. GUI remains on loopback `127.0.0.1:5572`.
- RC credentials live only in `~/.config/open-box/runtime.env` (mode 600) on that Mac; never commit them. Unauthenticated and wrong-password requests return 401. Remote config persists in `~/.config/open-box/rclone.conf` across restarts.
- Limitation: this runtime stops when the Mac sleeps or goes offline. Move the same `rclone gui` process (own config volume + credentials) to an always-on free host when one is provisioned; only the tunnel origin changes.
