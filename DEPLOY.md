# Deployment

Pushing to `main` starts the existing Cloudflare deployment after the quality checks and every
browser shard pass. Pull requests run the same checks without deploying.

## Workflow

`.github/workflows/ci.yml` runs the core checks and Chromium suite in parallel. Once core verification passes,
the phone WebKit shards download its production assets.
`pnpm run verify` runs the same checks locally, in sequence. It includes the dependency audit,
documentation and architecture pointers, file and state budgets, comments, CSS variables,
unused code, types, lint, formatting, unit tests with garbage collection, the production build,
emitted CSS classes, and browser journeys.

The Chromium and phone WebKit matrices distribute tests across isolated runners with one browser
worker apiece. Ordinary Chromium journeys use each shard’s production build. The tagged camera and store probes use a separate
development origin, so internal instrumentation never becomes part of the release bundle.
Deployment requires every shard to succeed. Test results include durations. Failed attempts retain screenshots, and the first failed
attempt keeps a trace even if the retry passes.

Deployment depends directly on `check` and the complete `e2e` and `webkit` matrices. Wrangler
publishes the core build that WebKit exercised in the same run.

Superseded pull request runs are cancelled. Main runs are queued, and deployment has its own
concurrency group so two successful merges do not publish out of order.

## Release checks

The production build checks the homepage, sitemap, city pages, Seven nights links, app manifest,
offline reader and their entry assets. Run `node tools/check-release.mjs` to check an existing
`dist/` directory. City and Seven nights previews are static and use the same city list. Only
city pages belong in the sitemap alongside the homepage.

The check follows static imports in the local Vite manifest to measure compressed scripts and
stylesheets. The Live total with the globe includes the land worker and counts shared files once.
The asset check also covers the fallback mesh builder, the full observatory and Explore panels.

After deployment, run `node tools/check-release.mjs --live` from a build of the deployed commit.
It requests public pages from Meanwhile, compares script and stylesheet references, and checks
the published asset bytes against the local files. A different build or a missing asset fails
the check. The command does not register a service worker or send analytics.

## Hosting and credentials

`wrangler.toml` configures static assets and Worker routes for anonymous analytics,
[approximate location](SYSTEM.md#current-architecture), fixed observations and Live link previews.
For `/share/live/*`, the Worker sets social titles from the tour type, stop and UTC time.
For `/share/day/*`, the Worker uses the UTC date and a static Earth today card.
For `/share/pair/*`, the Worker derives the preview from two allowlisted city names and a UTC minute.
For `/share/week/*`, it names the week by its exclusive UTC end date.
Both routes serve `card.png` beneath the shared path. The Worker draws indexed PNGs with
the bundled lettering in `worker/cardType.json`. Check the city labels, both clocks, the week
range and stop on deployment. The card uses public URL paths only. Report fragments remain
on the recipient’s device. The static share image remains the fallback if rendering fails.
Weekly archive coverage and the selected earthquake stay in the URL fragment, decoded in the browser.
It has no database or migration step. Most feeds load directly in the browser. GFS transport,
surface wind and Coral Reef Watch use the same-origin Worker relay for providers without browser CORS.
The relay caches successful responses for an hour and provider failures for 30 seconds, limits
responses to 4 MB, and accepts only fixed data subsets. No provider key or secret is required.
Vite development and preview use the same route logic with a bounded in-memory cache.

The repository secret `CLOUDFLARE_API_TOKEN` needs Workers Scripts:Edit for this deployment.
Wrangler infers the account from the token. Keep the token in GitHub secrets; never put it in
source, a pull request, or a log.

The Cloudflare Worker is `meanwhile`. The public origin is `https://meanwhile.aidenjang.com`. Keep both custom domains in
`wrangler.toml` so deployments retain their DNS and TLS. The Cloudflare zone's Single Redirect
matches only `everythingisfine.aidenjang.com` and permanently forwards to the new origin
with the original path and query. The redirect leaves the fragment out of its target so browsers
carry saved camera and story state forward. Keep the old hostname active for existing links.

## Troubleshooting

Start with the failed job in [GitHub Actions](https://github.com/aiden-jang/meanwhile/actions).
A red quality check or browser shard blocks deployment. Download the Chromium or WebKit results artifact
for the failing shard and open its trace locally:

```bash
pnpm exec playwright show-trace /absolute/path/to/trace.zip
```

Reproduce browser failures with `pnpm run test:e2e`. The run owns its local server and refuses
to reuse a manual server on ports 31600 and 31601. Agency availability cannot affect these tests because
`e2e/feeds.ts` supplies recorded responses.

The separate Feeds workflow deliberately checks public endpoints. Its failures describe
provider availability or contract drift, and do not block the fixture-backed CI suite.

For an intentional rollback, revert the affected commit on main and let the
same checks and automatic deployment run. Manual `pnpm run deploy` is available for maintenance;
normal releases require no local deployment command.
