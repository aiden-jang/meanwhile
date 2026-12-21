# meanwhile.

[Open the globe](https://meanwhile.aidenjang.com/) · [Case study](docs/case-study.md) · [Data sources](docs/sources.md)

An interactive observatory for Earth, ocean, and sky. Track earthquakes as agencies report them,
follow an Argo float through the North Atlantic, or see the night sky above your city.

**Play Meanwhile Live** follows one moment from a recent earthquake to solar noon and Tokyo.
If no report qualifies, the tour starts with calculated daylight conditions in New York.
Drag the globe to pause. Choose **More options → Open full observatory** for the full controls,
or **View options → Open Meanwhile Live** to return.

[![The meanwhile. globe over the western Pacific](public/share.png)](https://meanwhile.aidenjang.com/)

**Try a recorded moment.** Inspect [Tonga’s pressure wave as recorded in San Francisco](https://meanwhile.aidenjang.com/share/tonga/SFO/723/)
or [follow Apollo 17 to Steno Crater](https://meanwhile.aidenjang.com/share/moonfall/1/1/).
Share the link to send someone to that exact reading or rover stop.

## Run locally

Use Node.js 22.22.2 or later in the 22.x series and pnpm 9.15.0. No account or API keys required.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm run dev
```

Open <http://localhost:31600>. To run the full suite, [install the test browsers](docs/quality.md)
and run `pnpm run verify`.

## How it works

Preact and TypeScript drive the interface. Three.js renders the globe. The browser reads most
public feeds directly, and a Cloudflare Worker caches requests to providers that block browser access.

- [Explore the app](docs/explore.md) · [Coverage and limits](docs/sources.md#limits) · [Privacy and analytics](docs/ANALYTICS.md)
- [Architecture](SYSTEM.md) · [Design](DESIGN.md) · [Contributing](CONTRIBUTING.md) · [Deployment](DEPLOY.md)
- [MIT license](LICENSE) · [Report a vulnerability](.github/SECURITY.md)
