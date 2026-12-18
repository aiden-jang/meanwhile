# Quality checks

Run `pnpm run verify` with the runtime selected by `.nvmrc`. The core checks cover dependency
advisories, repository/documentation rules, CSS, types, lint, formatting, deterministic source tests,
memory/performance budgets and the production build. Browser verification then reuses that local build.
Install the browser engines before running verification on a new machine:

```bash
pnpm exec playwright install chromium webkit
pnpm run verify
```

Standalone `pnpm run test:e2e` builds before starting its release server.
Use `pnpm run test:heap` for the unit and performance suites with memory checks enabled.
The [daily feed workflow](../.github/workflows/feeds.yml) checks real providers separately from CI.

## Browser boundaries

GitHub CI uses Ubuntu 24.04. The core and WebKit jobs use the published Playwright Noble image
with WebKit's system libraries preinstalled. The image digest is pinned, and Playwright's
install command ensures the WebKit build matches the project's lockfile.

- The release project uses port 31600 and the ordinary production bundle.
- The development project uses port 31601 for tests tagged `@dev` that inspect camera/store state.
- Chromium routes cases by the `@dev` tag, which keeps one copy of each Chromium case.
  `pnpm run test:e2e:build` selects the release project.
- Both servers belong to the test run. An occupied port fails instead of reusing an unknown preview.
- Recorded feeds replace the external agency calls and EMSC socket. These tests do not establish
  current provider availability; `pnpm run test:live` is an explicit, separate check.
- Two isolated WebKit shards run against the verified production assets. The phone project repeats selected Chromium
  journeys for shared links, recovery, and recorded readings, and includes a failed-download smoke
  test with earthquake feeds down. Run it separately with `pnpm run test:e2e:webkit`.

One software-rendered globe runs per runner. `tools/browser-shards.mjs` balances estimated runtime
across isolated shards, placing expensive cases first. `tools/browser-costs.json` holds rounded
per-file means and `tools/browser-case-costs.json` records measured passing cases,
keyed by file and title so line edits do not invalidate them. Both use the Ubuntu run
cited in the scheduler; refresh estimates from successful test
durations when workloads change. Unknown files use a typical cost and still run. Estimates affect
assignment only, never assertions, timeouts or retries. Every test belongs to exactly one shard;
each runner retains declaration order, and an unsharded run keeps the complete inventory.
The core job checks types, builds the production assets, verifies the emitted CSS and uploads the
bundle for both pushes and pull requests. The phone WebKit shards test that bundle. Chromium
shards start alongside the core job and compile their local production bundles with Vite. A push
to main deploys the WebKit-tested build after every shard passes.
Failed attempts retain screenshots. Each engine keeps a trace of the first attempt when it fails,
and CI uploads it even if the retry passes. WebKit and Chromium write to separate directories under
`test-results/` so a local verification keeps both sets of evidence. Screenshots used by assertions
still run on every verification.

Accessibility journeys scan live and pinned states at phone and desktop widths with axe.
They check landmark structure, visible-label matching and the applicable automated accessibility rules.
These cases share the existing browser runners; they do not add a separate workflow or check.
CodeQL runs separately on GitHub.

Observatory journeys test fresh storage, scene changes, source scope, narrow phones, guided-tour
controls and returning to saved settings. Existing instrument journeys explicitly select Explore
in the recorded-feed fixture. This keeps their original control assertions while testing the
first-visit presentation separately.

Guided-path checks cover manual stepping, shared-canvas identity, return focus, finishing into free
exploration and keeping the general-sky time through Moonfall and Meteor Nights. Narrow-phone
coverage checks playback labels and reachable onward links. Audio checks establish that a gesture
is required, pitch follows the measured value and leaving the view closes the voice; unit checks
cover finite inputs, throttling, hidden-tab silence and voice cleanup. Catalogue and preview checks keep story
destinations and recorded thumbnail coverage aligned with the available views.
The [story interaction inventory](story-interactions.md) identifies the first action, visible result,
and return path to check for each published story.
Explore checks retain three initial recommendations, the Library disclosure, search and return context,
the shared renderer across projection changes, and reachable Sources & times with Escape dismissal,
compact radar player identity,
and readable depth and temperature values. Presentation travel yields to steering and reduced motion;
radar reveal tests establish a finite animation without blending successive scan images.
Camera-preview checks wait for the complete starting camera and projection before opening Stories
and saving its return view. A nondefault map view keeps dismiss, pane changes and story returns
from passing on a reset to the home camera.
Onward-recommendation checks wait for each story's player before opening recommendations; loading
panels expose temporary controls that are replaced on arrival. Destination, next recommendation,
original query and return focus are checked against the loaded story panels.

Visit checks cover scene discovery, local bookmarks, resume after a new page visit, measured float
depth and refused storage. Clip checks decode the actual browser-produced video, check rendered
pixels and source/date captions, and verify download and object-URL disposal. Controller tests cover
time limits and cancellation; privacy tests reject extra analytics fields and unknown categories.

## Responsive evidence

The quality browser journeys cover live controls, the phone disclosure, sharing recovery and a
pinned event across phone, tablet and desktop widths. To save fresh viewport captures outside the
repository, run:

```bash
MEANWHILE_CAPTURE_UI=/private/tmp/meanwhile-review pnpm exec playwright test e2e/quality.spec.ts --project=release
```

The same setting enables optional review screenshots in other tests, some of which write beside
their test results.
Review the actual images for hierarchy, readable labels, canvas space, clipping and notice placement.
For Explore, check the large story preview and three recommendations at desktop widths, the complete
default phone globe below its header, and the readout and Library controls at every sheet stop.
Include the author credit and final scrollable content when checking bottom-edge clearance.
Geometric assertions support that review; they cannot establish whether the interface feels good.
Keep each run in an ignored local output directory; historical reviews remain in Git history.

## Remaining observations

Chromium and WebKit automation do not establish native phone sharing, touch behavior on real hardware,
spoken screen-reader output or current agency availability. Use the [visitor walkthrough](visitor-review.md),
record the device and revision, and separate observed results from unanswered questions.

## Review artifacts

Keep generated screenshot sets, videos, traces and run reports in ignored
`test-results/` output or a temporary local directory. CI artifacts should expire.
Commit authored design references and a small curated set of README images only;
keep runtime and installation assets separate. Earlier audit records remain in Git
history. Use synthetic data and remove private information from shared evidence.

Story thumbnails in `src/assets/story-previews/` are curated runtime assets with origin sidecars.
Keep these assets and their provenance tracked; keep full source captures, comparison plates and
design-tool review state in ignored local output. Large feature previews retain genuine rendered
detail without upsampling, and compact radar and sky previews are bounded to 600px wide. Sidecars
record the source capture, crop and conversion. A recorded thumbnail is neither evidence of current
feed availability nor a live observation; generated scientific imagery and mockup pixels are not sources.

For a local animation recording, set `MEANWHILE_CAPTURE_MOTION=1` when running
`pnpm run test:e2e e2e/cinematic.spec.ts e2e/planetarium.spec.ts e2e/unfold.spec.ts e2e/section-fold.spec.ts`.
Normal verification keeps video capture off. Recorded output follows the temporary-artifact policy above.

Float Dive journeys cover linked sample inspection, measured findings, projection-preserving
links, source recovery and saved observations. The persistent playback deck remains reachable
through portrait and landscape changes; chart selection and return navigation retain the
original world canvas. Notes and source readings survive a new page visit through the local
visit library, without writing on entry.
