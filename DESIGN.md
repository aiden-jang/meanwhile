---
name: meanwhile.
description: Aperture, a planet-first observation deck for real Earth, ocean and sky readings.
colors:
  void: "#080d13"
  sphere: "#102730"
  land: "#2d4b53"
  coast: "#555663"
  plate: "#646478"
  star: "#c8d2e2"
  moon: "#b8b4ae"
  eclipsed: "#6e4b3c"
  deck: "#101720"
  raised: "#1a2531"
  ink: "#f5f5ef"
  dim: "#b7c2ce"
  faint: "#9aaab9"
  feed-available: "#92c4a8"
  feed-unavailable: "#dcb3ab"
  hairline: "rgb(166 185 202 / 0.18)"
  rim: "#7896be"
typography:
  display:
    fontFamily: '"Instrument Serif", Georgia, serif'
    fontSize: "min(8.3vw, 14dvh, 124px)"
    fontWeight: 400
    lineHeight: 0.99
    letterSpacing: "-0.033em"
  pacific-feature:
    fontFamily: '"Instrument Serif", Georgia, serif'
    fontSize: "clamp(27px, 3vw, 43px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.028em"
  story-display:
    fontFamily: '"Instrument Serif", Georgia, serif'
    fontSize: "clamp(38px, 3.5vw, 54px)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.028em"
  interface:
    fontFamily: '"Geist Variable", ui-sans-serif, system-ui, sans-serif'
  reading:
    fontFamily: '"Geist Mono Variable", ui-monospace, SFMono-Regular, Menlo, monospace'
  body:
    fontSize: "16px"
  action:
    fontSize: "15px"
  control:
    fontSize: "14px"
  caption:
    fontSize: "13px"
  label:
    fontSize: "12px"
  metadata:
    fontSize: "11px"
  brand:
    fontSize: "24px"
    fontWeight: 620
    lineHeight: 1.04
    letterSpacing: "-0.062em"
  explore-tab:
    fontFamily: '"Instrument Serif", Georgia, serif'
    fontSize: "35px"
    fontWeight: 400
    letterSpacing: "-0.025em"
  story-heading:
    fontFamily: '"Instrument Serif", Georgia, serif'
    fontSize: "clamp(34px, 10cqw, 45px)"
    fontWeight: 400
    lineHeight: 1.01
    letterSpacing: "-0.022em"
  story-row:
    fontSize: "18px"
    fontWeight: 550
    lineHeight: 1.16
    letterSpacing: "-0.024em"
  inspector-heading:
    fontSize: "28px"
    fontWeight: 550
    letterSpacing: "-0.03em"
  magnitude:
    fontSize: "40px"
rounded:
  field: "2px"
  projection: "4px"
  control: "4px"
  card: "4px"
  explorer-sheet: "12px"
  observatory-sheet: "20px"
spacing:
  compact: "8px"
  control: "12px"
  row: "16px"
  panel: "22px"
  rail: "clamp(20px, 2.35vw, 38px)"
components:
  explore-action:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.void}"
    typography: "{typography.action}"
    rounded: "{rounded.field}"
    padding: "12px 18px"
  utility-button:
    textColor: "{colors.dim}"
    rounded: "{rounded.control}"
    padding: "0 10px"
    height: "44px"
  utility-button-hover:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
  explore-rail:
    backgroundColor: "{colors.deck}"
    padding: "{spacing.panel}"
  explore-tab:
    typography: "{typography.explore-tab}"
  story-category:
    rounded: "8px"
    padding: "3px 6px"
  story-category-selected:
    textColor: "#f7d6c1"
  story-hero:
    typography: "{typography.story-heading}"
    rounded: "{rounded.card}"
  story-row:
    typography: "{typography.story-row}"
  story-search:
    backgroundColor: "{colors.void}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 12px 0 38px"
  projection-current:
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.projection}"
    padding: "0 12px"
  library-toggle:
    height: "44px"
  layer-times:
    backgroundColor: "{colors.deck}"
    rounded: "{rounded.control}"
    padding: "12px 16px 20px"
  creator-credit:
    textColor: "{colors.dim}"
    typography: "{typography.metadata}"
---

# Design System: meanwhile.

## Overview

**Creative North Star: "Aperture"**

Aperture is a dark observation deck with the planet as its observation surface. Graphite
space and pale ink frame the large serif invitation. The Pacific waterline introduces the
featured story while neutral controls leave the scientific colors distinct.

The same globe reframes from the invitation into exploration and cinematic stories. Composition
is deliberate and open at the entrance, then dense where reading and operating require it. Motion
is finite and interruptible, and the interface settles once an interaction completes.

**Key Characteristics:**

- One shared globe and map across the invitation, exploration and cinematic stories.
- Geist for the interface, Instrument Serif for the invitation and Pacific feature and [Alumni Sans](src/assets/fonts/OFL.txt) for compact chart figures.
- Graphite surfaces, pale ink and neutral controls with distinct scientific color encodings.
- Story imagery paired with legible titles, with complete discovery and return paths.
- A stable lower-left author credit and continuous, reversible world framing.

[PRODUCT.md](PRODUCT.md) owns product truth, [SYSTEM.md](SYSTEM.md) owns the system map, and
[ARCHITECTURE.md](ARCHITECTURE.md) indexes implementation constraints. The [Aperture invitation](#aperture-invitation) describes the opening view.

## Colors

Aperture uses graphite and pale ink for the interface, with the established scientific
neutral geography and source-owned ramps kept distinct.

### Neutral

Keep controls neutral and low-chroma. Active, focused and selected states use
brightness, weight and a visible ring. Keep selection, focus, scrollbars and ranges in the neutral
palette. Feed health uses muted green and warm accents with distinct shapes and text equivalents.

Interface colors live in `src/index.css`. The globe uses the palettes in `src/globe/scene.ts`.
Sphere and land describe the default globe. Coast and plate describe the neutral legend swatches.
The renderer varies rim intensity with the scene.

| Token             | Role                                            |
| ----------------- | ----------------------------------------------- |
| Void              | Graphite page, landing and open canvas ground  |
| Sphere            | Globe surface                                   |
| Land              | Geographic land                                 |
| Coast / plate     | Geographic boundaries                           |
| Deck / raised     | Graphite panels and selected controls |
| Ink / dim / faint | Primary, secondary and supporting text          |
| Hairline          | Quiet separators and control edges              |

A muted 2px focus ring remains visible. Buttons and input controls use an inset ring, and light
primary buttons use a dark ring. Keep the graphite ground
distinct from pure black. Star, moon and eclipsed tokens describe scientific legend swatches;
they do not become interface accents.
The atmospheric rim follows the globe silhouette in `src/globe/surfaceLayers.ts`.
Keep this accent confined to the scene.

Data-ramp marks outside the canvas carry `data-ramp`, including legends and the
individual values or swatches that explain a data encoding. The design test
excludes only the canvas and those explicitly marked elements. A whole panel must
not be exempted. Event-list text stays neutral rather than becoming a rainbow.

### Scientific encodings: magnitude and depth

`src/globe/ramp.ts` owns Thermal and Cividis and supplies the legend's exact
colors. Magnitude controls ramp position and marker radius; the same size mapping
is shared by the globe, legend and sequence. Do not normalize it to the visible
sample or spend hue on decorative categories. Radius remains useful without hue.

Depth uses shape: shallow discs, progressively opened holes and deep rings.
Missing depth retains its explicit unknown description. Clusters have their own
neutral ring and resolve into individual readings as the viewer zooms. Opacity
expresses transient interaction state rather than another permanent quantity.
The glossary's optional depth diagram uses neutral linework and is explicitly
labeled schematic and not to scale. It illustrates the view, without sample observations.

### Scientific encodings: wavefronts

An arriving earthquake creates an expanding ring centered on its epicentre.
Propagation uses approximately 6 km/s crustal P-wave velocity, played at ×20 with
the multiplier printed on screen. The front's rate and projection are derived,
not a decorative ease. Rings are bounded and reduced-motion aware.

Never draw an arc between unrelated earthquakes: neither feed supplies a journey
from one event to another. A cross-section or distance measurement is an explicit
viewer action and must identify what it measures.

**The Data Color Rule.** Neutral chrome never borrows a scientific ramp. Mark data encodings precisely and keep legends faithful to the rendered measurements.

## Typography

The interface uses self-hosted Geist Variable. Instrument Serif connects Live, Explore,
Cinema and story titles. Condensed Alumni Sans keeps large measurements legible in tight charts. Geist Mono Variable keeps coordinates, identifiers,
timestamps and magnitudes easy to compare.

### Hierarchy

- **Display:** The frontmatter's display role belongs to “Look closer.” on the full landing view.
  The heading stays on one line. Its size follows both viewport dimensions to leave room for
  the latest activity and story controls.
- The story-display role sets observation, Tonight’s Sky, radar and Float Dive headings.
  Keep short action labels and playback controls in Geist.
- **Featured story title:** Through the Pacific uses the pacific-feature role over the water image.
  Topic features use Instrument Serif above the source. Float Dive leads the catalogue in the same typeface,
  followed by full-width Moonfall and Kīlauea rows.
- **Title and navigation:** Inspector headings use the inspector-heading role. Explore tabs use
  Instrument Serif at 35px on desktop and 30px on phones, with smaller type in narrow rails. An underline
  marks the active tab so switching panes keeps both labels in place. Story rows use 18px titles on desktop
  and 16px on phones.
- **Body and controls:** Body/search, action, control and caption roles maintain the established
  16–13px reading hierarchy. Landing prose uses 14–18px type on tall desktops.
  Labels and source metadata use their named roles.
- **Wordmark:** The orbital mark and single-line “meanwhile.” use a fixed home position. Type
  steps down on phones, with the name standing alone at widths below 360px.
- **Scientific readings:** Keep the selected magnitude at 40px, detail/place headings at 20px,
  and each inspector's established count treatment. These values are reading hierarchy, not display decoration.

**The Steady Readout Rule.** Use tabular figures for updating numbers; display headlines and the wordmark use regular figures. Long agency and place names wrap instead of clipping.

## Layout

### Meanwhile Live

The globe shares the opening with a single reading. Keep its source type and UTC time together above
the place name. The orange marker, play control and solar trace connect the reading to the planet.
The trace samples the selected city’s solar elevation every half hour for twelve hours either side
of the current minute. The horizontal line marks the horizon. It uses the visitor’s selected city
even when the featured event or tour is elsewhere.

On phones the globe sits above the view controls and reading. Keep the city, night and history
shortcuts in the footer while switching between the suggestion and the tour stops. Search is at the
top of Stories, with a single row of filters for the current view. On desktop the drawer replaces the
reading column while leaving the globe visible.

### Aperture invitation

The full-viewport landing fits the globe beside a large invitation on desktop and above it on
phones. The first visible frame uses the overview lens and fits the whole planet in the canvas.
On large and short landscape screens, the same starfield extends behind the invitation while the
globe keeps its own right-hand framing at every zoom level.

On the landing screen and in Explore, a midnight background (#080d13) frames the terrain and city lights.
The atmospheric edge brightens toward the sun. The camera eases into position once without
changing the saved zoom. Reduced motion opens directly on the settled frame.

The introduction uses a reading column capped at 554px. Below the heading, a recent earthquake
opens its report in Explore. If there is no eligible report, the subject choices move up.
Earth opens the live Layers list. Below the three diagrams, Through the Pacific opens the
descent from orbit to the seafloor. Illustrated films opens Follow the aurora in Cinema. The After Dark gallery leads
with a wide aurora cover followed by four numbered films. Phones place the wide cover above a two-column grid. An underline marks the active chapter.
A pale blue play control sits beside the track. All stories opens the searchable catalogue. Category filters
and returning-visit controls live in the catalogue. Feed availability remains accessible in the header.

Portrait layouts below 900px keep the planet above the day–night slider. The headline, report,
subject links and featured story fit above the creator credit. Short phones drop the introduction’s
supporting sentence. Landscape phones keep the planet and its controls beside the reading column.
Radar attribution and Sources stay clear of the story controls and footer.
Do not turn the oversized canvas into horizontal page scrolling.

### Explore and reading regions

Keep a fixed viewport with owned scrolling regions; horizontal page overflow is
a failure. At desktop the globe continues behind the floating rail/detail panels.
Explore's initial panel width is 29.5% of the viewport, bounded to 320–480px; saved widths still
take precedence within the existing 264–620px resize bounds. At 900px and above, the visible deck
is inset 24px from the left, 12px below the header and 54px above the bottom. The canvas reserves
the panel width plus 36px for its inset and gap; internal panel padding is 24px. Its header is 72px from 768px wide
and 76px from 1280px wide. The paired Globe/Map control identifies the current projection and
offers the other alongside it. Utility actions stay grouped separately. Folding a
region has an independently reachable restore control and never strands a stored
preference after resizing. Fullscreen expands the window without hiding its tools.

In Explore, Layers and Stories share the existing rail and canvas. Changing tabs never changes
projection, camera, playback or visibility. Scene categories filter Stories without taking the visitor
back to the landing page. Story returns restore pane, category, query, scroll, focus and camera.
The camera reserves room for the rail. At 900px and above, the same canvas extends behind much of
the rail while its optical centre stays fixed on globe and map. Layers, Stories, their inspectors
and story readings use one dark surface. Side panels fade toward the world. Stacked sheets soften
the top edge and keep a stronger tint beneath the controls. Story loading and recovery use the
same outer surface. The landing introduction stays open over the scene. The tabs and story
filters share the panel surface at rest and take on a solid tint while content moves beneath them.
Explore's keyboard focus uses a softer two-pixel outline, padded around tab labels and inset on
category buttons, search fields and story rows.
The phone instrument strip groups attribution, sources and projection at the lower edge of the world.
A chevron in the panel header collapses the sidebar or sheet. The labeled restore button stays at
the former panel edge on desktop and above the footer at the base of the world on phones.
On phones, a pinned event reading temporarily takes that space. Closing it brings back the button.

Layers use compact icon rows grouped into Weather & sky and Reported events, with independent
visibility switches and details controls. Each row names the source and describes its coverage or the
type of report. The radar scan time, filtered earthquake count, and source status appear on a separate
line in the affected row. Find a place follows the groups in live Explore. Its Locate button moves
the camera only when selected. All nine layers have equal weight. An archived or shared earthquake
target opens the earthquake inspector on arrival.
The inspector repeats the catalogue’s 37 × 22 px switch inside its touch target. The layer title
uses Instrument Serif at 37 px on desktop and 31 px on phones. Radar keeps its compact header.
One inspector shows readings, source meaning, coverage and contextual controls. Enabled players
stay mounted when another inspector opens. The Surface wind inspector plots modeled speed at the
view center and pairs the selected UTC time with a downwind arrow. The chart and playback
controls share one forecast time with the globe and map. Source failures appear beside the affected layer.
Temporary isolation restores the chosen combination without changing stored preferences.
Tonight’s Sky and the Storm radar inspector share the quiet panel edge, heading scale and trailing
Back control. Their primary instruments come before supporting links and sources. The sky and
radar retain distinct measurement accents and their existing mobile playback placement.

The Earthquakes inspector leads with the count and its coverage, followed by the five newest reports.
Each row puts magnitude, locality and age first. Selecting a row centers the globe or map on the
epicentre and reveals its UTC origin time, coordinates and each agency’s magnitude scale and depth.
Open full report leads to the scientific tools. Nearby earthquakes and Timeline and controls follow
the recent list. The radar row includes its compact scan player while enabled. The
same mounted player expands
in the inspector, preserving the selected scan and playback. Other reports use equally accessible
inspectors with the
shared report window clearly named. Wind, lightning, radar and aurora retain independent source times.
Recent weather does not masquerade as an archived observation. Archive date and return-to-live stay
reachable when inspecting another layer. Find a place is distinct from report and story search.
Supplemental inspector disclosures use an 8px gap and retain their 44px controls.

Radar starts on unless a saved choice turns it off. Sources & legend leads with enabled layers and
displayed times, followed by the key to visible marks and optional globe guides. It opens above its
trigger on desktop and in its own scrollable sheet on
phones. Close and Escape return focus to the trigger. The projection switch and RainViewer attribution
keep their own positions beside it. The full scan date stays available in the inspector. Guided
regional radar remains in the radar inspector, and returning restores the camera and compatible scan time.
The phone radar dock reserves its own space below the reading and keeps the selected time, scan
window and Latest action together. Expanding the globe tucks playback away without clearing the scan.
Keyboard shortcuts live inside View options on desktop and mobile. The author credit stays
at the lower-left viewport edge across home, scenes, Explore and players, outside the moving
canvas and reading regions. It is rendered once by `CreatorCredit` through `GlobeHeader`. Its
left inset follows the wordmark on wide desktops. Otherwise it is 34px from 900px wide,
24px below 900px and 18px at 380px or less. The bottom inset is
the greater of 8px and the safe-area inset; its anchor has a 44px target below 900px. The phone
Explore sheet ends above a separate 60px credit band plus the safe-area inset. Its scrollport,
snap positions and navigation share that reservation so controls cannot scroll behind the credit.
Pinned phone detail cards respect the same band, with the selected marker centered in the visible globe strip.
Float Dive keeps its reading allocation above the shared credit reservation.
Background wind paths remain quieter than story paths.

The wordmark stays anchored when entering Explore. Explore, Find and Saved sit together in the desktop header
and become compact icon controls on phones. Feed status and View options sit alongside
the navigation. Hover and focus strengthen the fill and text without changing
button dimensions. Feed status keeps a fixed slot as its label changes. Privacy and Terms sit beside the
author credit, with location privacy also linked from the device-location control. On narrow phones,
projection sits on the instrument strip. View options starts with the available controls for the
current scene, then capture and fullscreen. Rotation is a landing preference. Phone layouts keep
the subject above a draggable, keyboard-operable sheet. Tapping the grip alternates between more
world and more controls. The separate panel toggle names the current pane. The handle and
interactive controls have 44px targets. The base phone globe row uses 43% of viewport height, with
a 280px floor bounded by 72% on very short screens. At heights of 600px or more, the split adds up to 18.5% of the viewport height, capped at 162px and leaving 320px for the sheet when space permits. Layers and Stories share that starting height.
A manually adjusted
height takes precedence in either pane. The baseline lower stop is 20%, with a 180px floor
bounded by 60%; its upper stop is 82%. Phone stops subtract the credit reservation, with a
150px minimum globe allocation bounded by 40% on short screens. One shared calculation drives
the sheet and accessible resize values. Browsing expands the sheet by reducing the globe row;
expanding the globe reduces the sheet. Within that row, the Explore canvas clears the header,
safe-area inset and instrument strip, keeping the default globe above the sheet.
The drag handle snaps to those three positions; keyboard arrows allow intermediate adjustments and
Home/End reach the extremes. Stored heights are bounded to the current viewport after rotation,
with enough canvas clearance for the header and legend on short screens.
Selection closing and preserved list position remain supported. Check short landscape and tablet
reflow as well as portrait phones.

## Elevation & Depth

Depth comes from the real globe, atmospheric form and tonal layering: void behind deck, raised
within deck, then pale readings. The desktop Explore panel is a flat reading surface. Hairlines,
open rows and restrained corners organize the controls; there is no card-shadow system. Existing
translucent header, detail and rail treatments use restrained blur where they overlay the canvas.
Focus rings and selection brackets are interaction signals, not ambient glows.

Use tonal separation and thin rules for hierarchy. Warm orange marks the main playback
action in Live and Cinema. Explore uses a quieter peach for selections, keeping scientific
color scales distinct from navigation.

## Shapes

Keep the globe and circular play controls visually distinct. The Pacific and Float Dive
feature images, catalogue search field and projection controls use a 4px radius. Sheets
use larger upper corners to mark the draggable edge. Hairlines separate individual reports,
and an underline identifies the active category. Preserve the quiet corner brackets around
selected observations.

## Components

### Live, sharing and sources

The moment icon matches the reading in the switcher. The source drawer pairs each reading
with its coordinates, UTC timestamp and device time. Keep status and retry actions beside
their feed. The Share studio leads with the subject and preview. Tabs change the subject,
while a separate group chooses the export format. Phone layouts use a full-width sheet,
so the preview and controls stay on the same center line.

### Buttons, fields and reading controls

Buttons and toggles have flat raised fills, neutral borders, 4px corners and
brightness-based selection. Press feedback can move 1px. Phone hit areas are at
least 44px. Labels and accessible descriptions explain layer switches; icon-only
controls need meaningful names.

The summary uses open rows and internal rules. Analysis belongs under More
context, but feed-silence and unavailable-source warnings remain visible. Agency
readings use aligned rows for scale, coordinates and time. The detail sheet has
one consistent Close action, including hazard details with their own caveats.

Filters answer immediately without Apply. A pinned selection survives refresh
and remains explicitly labeled when excluded by filters. Point hover provides
an informative tooltip, with equivalent keyboard access through the event list.

Render geography before feeds answer. Loading is different from a successful
empty result. A failing source is named with its reason and retry, and must not
blank working layers. An empty filter result has a useful widening/reset action.
Empty phone lists occupy their status height rather than reserving absent rows.

The landing Earth diagram uses Live layers as its cue. The Pacific feature pairs its water image
with a short caption and an All stories button. Explore tabs use an ink underline.
Story search uses a subtle border beside the filled Journeys button. The topic filter below it uses an underline for the
selected topic and keeps a visible keyboard focus outline.

### Observatory presentation and discovery

A fresh visit leads with the real planet and “Look closer.” Direct content links expose their
content without an introduction in front; existing saved presentation choices retain Explore.
The meanwhile. wordmark returns to the invitation. The globe stage carries a UTC readout
and scene-specific reference where space allows. Phone and short-height layouts prioritize the
reachable controls and source disclosure.

The landing’s All stories action opens Explore’s Stories catalogue. Find uses the same dialog across the
landing, Explore and stories. It groups featured cities, stories, layers, journeys, saved readings and recent visits. City results
open nearby readings and layer results open their full inspectors. Back to Find restores the query,
selected result and scroll position. The search field and Close stay visible while results scroll.
Dismissing Find restores header focus and resumes playback if Find paused it. The catalogue’s own
search remains scoped to the selected topic.
Header Explore restores the last free-explore camera and projection and opens the Layers list. Contextual
Back returns to the story, panel or reading that opened the current view.
Older catalogue links also resolve to Explore. Earth, Below the Surface and After Dark filter
the collection in a compact strip below search. Selecting the active category again returns to All stories.
The landing diagrams open interactive views on the shared canvas. Earth opens the full Layers
list from the landing, cutaway and local sky. Each row opens the selected layer’s controls,
including Storm radar’s scan player. The list preserves the chosen layer visibility.
On phones, collapsing Layers gives the canvas the sheet’s space.
The cutaway and local sky extend the existing canvas under the faded edge of their side panels
while keeping the framed view centered in the open area. In stacked layouts, the sheet overlaps
the world at its top edge and keeps the reading and touch controls below that overlap.
Below the Surface opens a Fiji–Tonga cutaway. The depth sweep reveals three recorded USGS earthquakes
at their reported depths. Map pins the selected epicentre. Nearby reports use that epicentre and
the current projection. The Earthquakes inspector opens with these local reports in Layers.
All layers clears the local scope without moving the camera. The camera moves only for an offscreen report.
Back to nearby earthquakes restores the list row and scroll. Back to cutaway restores the sweep,
recorded reading, projection and camera. After Dark opens the saved city’s calculated sky at the
current local night or the next sunset. Visitors can scrub the night, drag to look around and select
visible sky objects. The sky’s city reference opens on the same map. From there, Explore live layers
here shows radar and forecast wind with their own source times alongside the held local sky time.
Those switches apply to the city visit. The compact entrance tabs stay within reach and restore
each held reading when revisited. Source and playback details open on demand.
Back to local sky returns to the held night, time and direction. On short phones, the
day–night cue clears source attribution and the sky's place label has its own line.
The scene previews within the Story catalogue
retain their historical entry paths.
All topics clears the topic filter. Start here opens with Float Dive. Its image is a capture
of the schematic float near the surface, based on the recorded Argo profile for float 6901932,
cycle 268. The title and action sit over the shaded edge of that image. Moonfall and Kīlauea
follow in compact rows linking to the Apollo 17 valley and the shoreline comparison.
More stories jumps directly to the compact catalogue below. Each story appears once in the catalogue.
Filtering keeps the query, camera and filter controls in place.
On taller panels, search and categories stay visible above the scrolling results. The sticky controls
shield text behind them while the outer rail edge remains translucent. Short panels keep a
compact search row with a return to topics. The native scroll thumb stays quiet at rest and becomes
clearer while scrolling.
Switching between Layers
and Stories preserves the chosen layer settings. Layer switches keep the same alignment as status changes.
Coverage and availability details are in the layer inspectors and header feed menu. Location lives in Find a place, and playback
lives within the Storm radar inspector. All topics puts a recent visit in a compact Continue row above Start here.
Back returns focus to the same story row and restores its position in the visible panel, even if the
Continue row appeared during the visit.

A topic feature's actual image sits above its title, source, short
promise and Open story action on desktop; on phones it sits beside the reading text. Text has its
own plain reading surface rather than sitting over a feature-image gradient. Initial recommendation
rows keep the title and data type visible while preserving each promise as accessible text; the
full catalogue shows those promises visibly. Unavailable reasons stay visible in either mode.
Topic views keep View all and Saved & recent beneath the selection. The header’s Saved control,
From today’s feeds, and guided journeys remain available in All topics. Category, search and heading gaps stay compact.

Story thumbnails show recorded captures of their actual views. Float Dive, Rupture Reveal and
Moonfall retain native-resolution crops for the large feature; radar and sky previews are bounded
600px-wide crops. Load featured art eagerly and other WebP thumbnails lazily. Keep capture origin,
crop and conversion in adjacent sidecars. Scientific imagery must come from the app's real rendered content, never generated
data or design-mockup pixels. Guided journeys use quiet rows and each story's reading panel, with
manual steps, visible source context and a return to free exploration. Onward links explain the
relationship without implying shared dates or causation between independent records.

Featured experiences precede a short selection. Saved visits have a direct disclosure; a relevant
Continue action precedes the feature. Story discovery supports focus, hover and touch-hold regional
previews with an explicit Locate action. Stories in the current viewport use a place name and story title
over the globe or map. The preview temporarily expands the phone’s world and carries its location marker
into the story while its observations load. Timeline milestones use the dataset's actual imagery and
time resolution; synthetic flights say progress. Endings hold the final observation and evidence,
with onward exploration available. Reopening resumes a saved moment; replaying the entrance is explicit.
Closing an experience returns focus to its entry point and restores the drawer's scroll position.

The shared playback dock pairs a circular play mark and a text label with a native range control.
On entry, the title and playback controls settle once. Moving through the timeline keeps the
controls still. Reduced motion opens directly on this settled layout. Progress, saved
marks and the first reading use the same scale. The Tonga timeline keeps both UTC limits
visible while the current time changes. A comparison divider keeps its own scale and label.
Through the Pacific uses a warm play control and switches to the icon alone on narrow screens.

Observation and recorded replay panels keep Back beside the title and projection controls on the
scene. A shared link with a time shows that context before the readings. Other shared links put
their details after the readings. The playback time sits above the scrubber beside Play. Share and save actions share a row when space allows. Moonfall’s
playback dock sits over the terrain on roomy desktops and returns to the scrolling control panel
on smaller screens. Radar prioritizes the selected scan time and playback before optional coverage
information. Explore presents the UTC time prominently with its date beneath it, and has one source
and coverage disclosure. Its Stories entry opens the same current scan and projection. Source
disclosures, unavailable states, and scientific distinctions remain readable.

Guided narration uses captured primary readings and regional counts. Explain magnitude scales,
reported depth, historical reference points and the time scope; never manufacture a journey between
unrelated earthquakes. Reading time begins at camera arrival and pauses in hidden tabs. Viewer
interaction ends the tour except within its narration and controls. Escape always stops it.

Earth traces the day–night boundary from the displayed Sun direction. The sweep settles into
a thin reference line. Reduced motion shows the full boundary immediately. The landing scrubber
moves sunlight across satellite terrain while the camera holds its angle. Its fixed center mark
identifies the current time. The selected UTC time and Now reset sit beside the slider.
Radar, aurora and event markers keep their own source times and remain legible on either
side of the boundary.
Presentation crossfades are finite and skipped under reduced motion.

### Shared world layout motion

The landing and Explore reframe the existing canvas without remounting the renderer. A reversible
560ms globe translation/scale uses `cubic-bezier(0.22, 1, 0.36, 1)`; the reading region arrives over
320ms using `cubic-bezier(0.16, 1, 0.3, 1)`. These are composition transitions, separate from the
camera paths inside established stories. Interrupted travel continues from the displayed pose.
Canvas gestures or camera keys, a hidden tab and reduced motion cancel composition travel.
The author credit stays outside both moving regions.

`useWorldLayout` owns the shared layout transition and its cancellation. `usePresentation` owns
presentation state, saved preference and focus; it does not own the canvas animation. Story camera
hooks retain their geographic shots. Panel motion retains readable content and never delays data.

**The Shared World Rule.** Reframe the mounted globe and map; preserve camera control, source subscriptions, story playback and synchronous capture through every presentation change.

### Globe, map and scientific scene

The explorer canvas fills the viewport behind responsive panels. The landing and live explorer
use muted satellite terrain, fine coastlines and measured night lights. The satellite composites
give geographic context. Day/night follows the displayed solar time. Story views can use their
own surface treatment to keep the selected reading legible.

Globe and map share geometry and a continuous projection. Longitude seams and
poles must remain coherent; the map wraps rather than splitting the Pacific with
empty edges. A cross-section states distance, depth and vertical exaggeration,
and exposes selected earthquakes through the same detail flow.

Story framing is interruptible on the shared globe and map. A deliberate drag, pinch, wheel or
camera key takes control without pausing the data timeline. Recenter restores the latest shot;
projection changes and frame updates preserve manual control. A new story starts with its own
framing. A visible following-camera control can release an authored shot before a gesture.
Map selection waits for a tap, so it does not consume pan or pinch gestures. Supported globe markers
use the same rule and an equivalent keyboard selector. Explore adds regional city and storm labels on
the approach, with more city names closer in. Labels share a collision budget on the globe and map.
Radar scans and storm tracks stay in their source coordinates as contrast increases with zoom.
A tap on open geography pins the same location on either projection. The reading shows the closest
available reports within 500 km, with source, distance and time. The city finder offers a keyboard
path to nearby reports. Near a featured city, the place reading links directly to its local sky.
Closing that view restores the map or globe and the pinned reading. Geographic story previews never
steal the camera.

Date comparisons hold one camera and switch actual observations without inventing intermediate images.
Two-place comparisons preserve source definitions, both timestamps and any local datum differences.
Layer focus is temporary and restores the visitor's chosen combination. Regional summaries distinguish
unanswered sources from an empty observed result.

Stars, moon, planets and eclipse geometry follow the displayed time. Constellation
figures are optional interpretation and start off. Layer labels explain their
meaning and limits. Saved preferences take precedence over new-visitor defaults.

### Camera, scene and story motion

Only the Earth landing view has ambient rotation: a slow camera orbit after the entrance
settles, at 2.4 degrees per second with an eased start. Steering pauses it immediately; it resumes
1.5 seconds after the last gesture and its momentum settle. **View options** provides a persistent
auto-rotation setting alongside image capture and fullscreen. Explore,
shared camera views, guided tours and stories keep their own framing. Rotation stops in hidden
tabs and under reduced motion; it does not advance the data clock or continually rewrite the URL.
No perpetual chrome loops. Data appears promptly; fetching never waits for animation.

Fresh visits use an approximate location, rounded to 0.1 degree, at the wide overview zoom in both
globe and map. New York remains the fallback when location is unavailable. Shared links, saved
views and story framing keep their own coordinates; a late estimate never interrupts interaction.
**Use device location** is optional and requests browser permission only after activation.

The landing starts in orbit at overview zoom; the approximate location changes its aim at the
same overview. The close-lens horizon pullback with a settling bank remains available via
**Reset view** and on direct camera links. Navigation retains critically damped springs: long
flights pull back and bank proportionally; short hops remain direct. Grabbing or steering interrupts
the shot, and its lens offset settles independently. The flat map clears the cinematic lens.
Camera keys, pointer, touch and wheel preserve the same bounds and motion policy. Zoom spans 0.4×
to 12× on the globe, using lens magnification for close views without entering the atmosphere. The
map has its own plane distance and a viewport-aware overview; panning follows screen pixels at the
actual lens magnification and never snaps latitude to a newly calculated viewport boundary.
Lost focus, backgrounding and dialog changes release held input.

After Dark pitches the actual camera toward the sky, leaving Earth as a curved horizon.
Constellation tracing waits for that finite reveal to settle. Returning to another scene restores
Earth's framing; returning to a saved map settles the pitch before unwrapping. Steering interrupts
the reveal at its displayed position. Reduced motion uses the final sky composition immediately.
The sky catalogue keeps its displayed-time orientation throughout; no stars move to decorate the shot.

Tonight’s Sky approaches the selected city in the shared globe, then lowers and widens the lens
as the Earth limb gives way to a level horizon. Drag or use the compass arrow keys to turn and tilt
the local view. The local compass holds its direction while time
changes. Twilight follows the Sun’s elevation and direction, and the Moon and planets follow the
displayed instant. The Earth reference map marks the selected city. Moonfall leaves the chosen sky
through the lunar approach, exposes mapped rover stops and returns to the same sky minute and
bearing or the same Earth map framing. Reduced motion uses the local view immediately.

In Meteor Nights, the compass shows the current bearing above four cardinal directions.
Dragging the sky moves the marker. Selecting a direction turns the view to that bearing.
The city and shower rows open native pickers. The Earth link follows the selected radiant.

Aurora overflight leaves the planetarium for a dark forecast oval. The camera lowers toward the
curved horizon, banks as the veil traces outward from the forecast focus, then settles over the pole.
The globe lighting, oval and readout use the same NOAA forecast instant. The elevated veil illustrates
the footprint at a display height. Steering ends the shot, and reduced motion shows the finished polar view.
The overflight temporarily hides background layers. Tonight’s Sky opens at the local horizon from
the oval and returns to the same forecast, camera and projection. Replay sits beside the hemisphere
and NOAA source. The forecast and its valid time remain legible on the globe.

Below the Surface approaches the selected region and lowers the camera toward the rim. The well opens
after the camera settles, then the reference guides trace downward. Steering can interrupt the shot,
and reduced motion starts at the finished composition. The depth scale and geographic anchor stay fixed.

The Tōhoku archive reveal holds the epicenter while the camera dives into the regional view.
A depth cutaway shows the modeled fault and the geographic layer reveals surface contours. The fault view uses USGS model timing and metres of slip, with fourfold depth exaggeration.
The surface view uses the preferred USGS ShakeMap contours and a separate intensity legend.
The motion pauses in hidden tabs, and either finished view can be opened directly.

Sun Watch stays inside After Dark. The visitor starts the solar flight or opens one of its chapters.
An archived solar close-up gives way to a schematic wind passage, then clears to the same night-side
globe or map. The wind cursor selects a measured minute independently of the GOES X-ray plot.
Back to the oval restores the forecast edition, camera and projection. Reduced motion opens on
Earth with the same three chapter controls.

Lights Return brings Puerto Rico into view on the shared globe or map. A draggable lens shows the
registered pre-storm Black Marble image inside the selected recovery period. A city or pinned
location opens matched crops. Back restores the lens, period, projection, camera, and reading position.
The island replay keeps the baseline and divider available, including on earlier shared links.

Katrina opens on a banked view of the Gulf horizon, follows the eye along NOAA’s best track and
settles to an overview at the Buras landfall. Track dots mark published fixes. Wind outlines use
the published quadrant radii, and the readings change at the fixes. Scrubbing and reduced motion
use the fixed overview.

Float Dive gives the estimated depth the main reading size, with pressure, measured temperature,
practical salinity and the sample traces kept adjacent to playback. Story returns and controls use
the same reading scale as Explore. Float Dive travels to the float’s recorded surfacing coordinates,
holds the locator ring, then
reveals a schematic water column in the same canvas. The instrument rises into surface light
while the plots follow the measured levels. Scrubbing stops playback at the selected sample.
Reduced motion opens directly with a fixed instrument and manual playback.

Inspecting radar, earthquakes or aurora softens other data layers while the inspector is open.
The original colors, camera, source subscriptions and enabled layers continue through the
change. Leaving the inspector restores the normal contrast.
The Storm radar layer updates only the raster while the viewer steers the shared globe or map.
Its independent scan time remains visible; playback never drives the earthquake timeline.
A covered place with two loaded frames can open **Rewind radar**. The shared camera approaches
the pin with a slight bank and one geographic light sweep over the radar surface. On the map the
same sweep follows the flat projection. Playback appears as the shot settles and stays inside the
place panel. On phones, the scan time and playback controls dock above the credit while
the readings and source details scroll in the sheet. Grabbing the camera ends the reveal immediately.
Reduced motion and shared links open directly to playback. The camera holds its framing while scans change.
A copied link carries the pin, camera, projection and displayed frame. **Back to live** restores
the latest radar at the same place.
The Storm radar layer links to a regional view with authored flights and optional NOAA detail.
Provider colors belong to the raster. Region changes reuse the camera flight, and reduced motion
cuts directly to the chosen view. Both entries share the scan player and bounded image loader.

The optional observation views keep one timeline through the existing globe and map morph.
Close Encounter holds Earth and the altitude reference in frame and slows around its closest
approach. Earth’s Shadow moves from the Sun–Earth–Moon alignment into a steady lunar close-up
with marked eclipse contacts. Orbital Pass follows the ISS ground track into the city sky only
when requested. Returning restores the projection, camera and time. Tide Watch adds a measured
gauge, and Wind Atlas traces its vectors downwind as each forecast step arrives. Satellite imagery and tsunami travel
times stay pinned to geography. Recorded data and model output carry separate labels.
Live observation playback runs when requested. Recorded journeys may open with an authored flight.
Playback stops advancing while the page is hidden.

Through the Pacific begins at the visitor’s current angle and zoom. Scrolling or dragging brings the
shared globe or map into a section along 158° W. Station ALOHA stays at the head of the cable as
the instrument descends. Oʻahu and the GEBCO seafloor give the cast a geographic reference.
The screen reports the vertical exaggeration. Back retraces the cast to the entry view.
The instrument illustration follows quality-flagged temperature and pressure samples from the
19 December 2024 Hawaiʻi Ocean Time-series cast. Displayed depth uses the UNESCO pressure conversion.
Visitors can open the profile or change projection at the held depth.

The geographic eruption marker frames the archived infrared scans on the globe or map.
The modeled wave leads to Honolulu, where the station trace unfolds from its geographic position.
Dragging the trace changes the wave’s time while the camera holds. Back reverses the shot and
restores the entry projection, camera and focus. Reduced motion opens the reading directly.

The full Tonga replay opens close to the eruption’s infrared scans and pulls back through the water-vapor
difference scans until the wave fits against the curvature of the shared globe. The bright
ring estimates the leading wave and the fainter ring traces its earlier position. At each
recorded station pulse, a short-lived trace links the site to the measured reading on the same
UTC clock. Ordinary scrubbing holds the camera while chapter and station jumps can reframe
the scene. Reduced motion shows the geographic framing and trace without the authored flight.

Inspecting a station connects its world position to the pale measured-evidence panel. Its trace is
the only active time control while inspecting; the cinematic clock pauses. The first reading leads
into the full Tonga story from the trace, with Keep and Share alongside it. Back stays available
beside the world in compact layouts. The reading panel keeps its actions in view and scrolls
longer source details internally. A phone gives the world its own
upper stage and the same evidence panel the lower allocation. Keeping a second station/minute
preserves the first and its note. Shared findings open as a paused recipient view with the measured
value, source and date, then offer the full cinematic story.

Kīlauea starts tilted over Fissure 8 and follows the mapped extent toward Kapoho Bay. The dated
HVO overflight marks the ocean entry. The camera levels at the bay for the shoreline wipe, which
holds scale and position so the former coast and the new land can be compared. Reduced motion
uses fixed maps and the manual wipe.

Iceberg Drift opens on A-68A’s December track. Dragging the selected iceberg or stepping it with
the arrow keys snaps to recorded positions and keeps the camera steady. A dotted guide shows
later fixes, leaving gaps in the record open. The date slider can also inspect dates without fixes.
The breakup replay banks along the track and widens as the fragments separate. Terra MODIS,
Landsat and VIIRS images open at their capture dates. Back to track restores the same date,
iceberg, projection, camera and reading position. Reduced motion keeps each control available.

Vanishing Sea reveals the labeled basins as the early shoreline separates. A basin marker opens
the observed-water and coverage reading for the held year. The early shoreline and gaps remain
visible as the archive changes underneath.

Seafloor Flight lowers the water veil during the descent and leaves the flown line on the world.
The line opens into a sampled depth profile at Challenger Deep. The profile cursor moves the world
marker without moving the camera. The readout uses the grid depth and source type rather than the
vertical scale of the relief.

El Niño Pulse unfolds its equatorial section after arrival. A buoy selection highlights the matching
column and keeps its longitude when a month has no usable observations. Ocean Bloom opens on the
6 May 2024 observation and compares natural color and chlorophyll on a single registered surface.
Changing dates keeps the divider and geography in place, with coverage gaps left transparent.

Megaflash opens on the first optical window with the full footprint visible. Marked pulses
and a histogram of published trace samples select the same quarter-second windows without
steering the camera.
The infrared scan and guided replay remain available. Returning from a window reading restores
the recorded time, projection, camera, and panel position.

The globe opens into a curved sheet from its map seam. The camera pulls back to show the curl, then
settles at the selected map location. The same path wraps the sheet back into the globe, and changing
direction continues from the displayed frame. Reduced motion switches directly between the projections.

Releasing a drawn map section uses the line as the hinge for the depth plot. The plot opens beneath
its surface datum and settles into the bottom panel. A section from a link or event panel, an empty
corridor, and reduced motion open directly.

Selection brackets may settle once, panels may catch a brief neutral edge light, and zoom regrouping
may crossfade recorded marker positions. These effects must not invent intermediate epicentres or
change magnitude encoding. Optional constellation lines trace their catalogue connections with a brief leading glint on
opening. Bright stars may leave short photographic exposure trails along camera travel; catalogue
directions and resting brightness remain unchanged. Reset the exposure after idle, tab pauses and
viewport changes. Scene lighting may briefly catch the surface and atmosphere during a reveal;
this is a display treatment, not another measurement layer. A regional cutaway uses actual earthquake depths and clearly labelled reference guides;
it is not a model of the crust. Its depth guides draw in sequence at their true radii. Panel arrivals
retain readable content and cancel on replacement. Steering cancels presentation travel;
reduced motion and hidden tabs settle it immediately. Radar fades in once on enabling; changing
scans swaps the actual rasters immediately, without blending observations. Camera coordinates appear
briefly during user input. Every effect
finishes and releases the frame loop, except the explicitly controlled Earth landing rotation.

Respect reduced motion completely: skip entrance rotation, camera easing and
secondary travel rather than merely shortening them. Keep events and every action
available. Replay, held time, archive mode and the sky share the displayed moment.

### Accessibility

The canvas is hidden from assistive technology; the parallel event list carries
the information and actions. It is a real part of the product. Use roving focus
and recency order, with Enter for details and Escape for closing/unpinning.
Camera controls and timeline bins also work by keyboard.

A polite live region announces genuinely new events above the viewer's threshold,
not the backlog from initial loading. Visible control labels and accessible names
agree. Maintain contrast, focus and 44px phone targets in both ramp modes, all
sheet positions and every folded/loading/error state. Browser scans do not prove
spoken screen-reader output or physical-device usability.

### Honest numbers and source context

Keep magnitude scales attached. State the real coverage left edge, unanswered
sources, raw readings, distinct events and matched accounts. Counts describe the
filtered displayed set, not a hidden full buffer. Uncovered intervals are not
zero-event intervals. An archive is explicitly dated and never claims liveness.

Real logs, timestamps and provider limits determine readouts. Never infer a quiet
planet from failed requests or a low count from incomplete historical coverage.
Keep actual source provenance and agency descriptions available. Rank/comparison
claims must use the displayed time rather than knowledge from a future day.

The share image is geography without live event marks: a cached preview must not
pretend one day's earthquakes are current. A still names its held/archive/live
moment and states only its captured evidence. No unlabelled sample data, invented
counts or placeholder events on the production globe.

### Source and zero-cost boundaries

The visualization must render without an account, paid service or API key. Most public
providers are reached directly from the browser. USGS polling and EMSC push/catalogue
readings share a reconciliation policy, while GDACS, EONET and NOAA supply their
respective layers. See [provider coverage](docs/sources.md).

A small Worker serves static assets and bounded anonymous aggregate analytics;
its feed relay uses fixed GFS and Coral Reef Watch routes cached for an hour.
The relay accepts no parameters and stores no account data or database. The approved location
route returns coordinates rounded to 0.1 degree without storing location or sending location analytics.
Fonts are self-hosted.
Preferences stay on the device and view state stays in the URL. Privacy-aware
analytics must retain its documented allowlist and opt-out boundaries.

Both agencies' readings remain visible. A stable primary reading positions the
marker; it is not a claim that one agency is correct. Never average magnitudes
from different scales or silently turn two accounts into an unquestioned fact.

### Performance and verification

CPU gates measure update work against a reference workload in the same process.
Use `src/globe/events.perf.test.ts` for enforced budgets; measurements are not
portable frame-rate promises. Retention and heap tests establish bounded growth.
Bundle reports distinguish application, geometry, celestial code and vendor cost.
Do not preserve old measurement tables as current performance claims.

The frame loop stops when nothing needs drawing. Data updates and camera movement
do not recreate the scene or subscriptions. Fetch optional geometry/catalogues
only when needed, release WebGL resources and honor context-loss recovery.
Still capture reads the drawing buffer synchronously before compositing clears it.

Use [quality checks](docs/quality.md) for current commands, browser journeys and
limits. Record hardware/conditions with any new performance finding in temporary
review output. Tests do not establish physical phone thermals, audio quality or
real-world provider availability.

The oversized Aperture stage uses viewport scissoring to avoid drawing offscreen fragments;
this clipping does not reduce geometry or configured pixel density. Still and video capture, and
compositor-driven layout travel, render the complete source canvas so hidden-edge pixels remain
available. This is separate from the existing sustained-load frame budget that adapts high-density
drawing while preserving geometry and observation timing.

### Scope and sound

The Aperture invitation uses the live shared globe without registration or a source setup screen. Preserve keyless feeds, sharing, timeline/archive,
optional layers and accessible controls. A paid provider or private-data backend
changes the product boundary and requires an explicit decision.

Live earthquake alerts are opt-in, silent in hidden tabs and tied to genuinely new events using the
same threshold as announcements. Seeds and UI actions do not make sound. Pitch
and duration describe a transposed interpretation, not a recording of an
individual earthquake; disclose compressed loudness. No ambient bed or drone.

Float Dive and Tide Watch also offer opt-in measurement tones. A short, quiet synthesized tone maps
the selected temperature or measured water level to pitch, with the mapping stated beside the
neutral Listen/Mute control. Sound starts only after a gesture and stops on hiding the tab, leaving
the view, or changing the profile or harbor. It is not a field recording, and never an ambient loop.

### Discovery and return visits

The landing stays quiet. The selected scene exposes one featured entry, a compact current-data
discovery list, and returning visitors their recent views. Sources and times explain why a suggestion
is relevant; no new feed or fabricated highlight is required. Saved views are local and removable.
A save confirms what was retained, while unavailable historical live scans explain the fallback.

Video recording lives beside Save image in View options. Its short status sits over the canvas,
leaving playback and navigation reachable. Recording does not introduce a second scene or change
its geometry. The preview appears only after recording ends and can be dismissed immediately.

#### Curated discovery and story continuity

The catalogue introduces the recorded Float Dive investigation at every width. Opening the
feature brings up the measured profile and its source. Returning visitors keep Continue in the
same place. No feed answer claims that rain or aurora is visible at the visitor’s location.
The editorial catalogue order mixes Earth, ocean
and sky; the complete catalogue and search retain every experience.

A completed story holds a concise finding before onward discovery. Findings distinguish measured
data, modeled fields, predictions and illustration; Float Dive keeps its sample-derived conclusion.
Shared story links explain the saved starting position without covering the visualization. Native
sharing supplies the actual story title and description; cancellation stays quiet and unsupported
sharing retains the copyable-link path.

Same-place data frames retain their geographic arrival and reveal even when source code creates
a new target object. Sustained slow frame pacing can reduce drawing resolution on high-density
displays, with a native-pixel floor and recovery hysteresis. Geometry, textures, observations and
timeline timing stay intact. Reduced motion restores full configured resolution.

## Do's and Don'ts

### Do:

- **Do** keep the real globe as the shared observation surface and preserve geographic camera control.
- **Do** use Geist for controls, Instrument Serif for the invitation and Pacific feature, Alumni Sans for compact chart figures and tabular figures for updating numbers.
- **Do** use the three scene diagrams in the story browser and in Explore’s category strip.
- **Do** separate recorded feature imagery from its source text and preserve capture provenance.
- **Do** keep View all, Saved & recent and From today’s feeds discoverable, with unavailable reasons visible.
- **Do** preserve camera, projection, pane, category, query, scroll and focus when returning from a story.
- **Do** keep the author credit anchored at the lower left across presentations, outside moving and scrolling regions.
- **Do** preserve source distinctions, independent layer times, reduced motion and keyboard access.
- **Do** credit the historical satellite composites and label live observations with their own times.
- **Do** keep rounded location optional to override; shared views and deliberate camera movement take priority.
- **Do** retain scientific content and marker sizes when the existing frame budget adapts high-density drawing.

### Don't:

- **Don’t** use saturated interface accents, accent glows, pure-black surfaces or emoji. Reserve serif type for the invitation and Pacific feature.
- **Don’t** rotate the globe outside the controlled Earth landing view or introduce perpetual decorative interface motion.
- **Don’t** use proportional figures in updating numbers, clip names or allow horizontal page overflow.
- **Don’t** hide the product behind loading spinners or blank working layers because another source failed.
- **Don’t** require accounts, API keys or setup before the first useful frame.
- **Don’t** show unexplained bare magnitudes, hide deduplication or misstate coverage and liveness.
- **Don’t** fabricate relationships between observations or lose pinned selections on feed refresh.
- **Don’t** reduce scientific geometry, capture extent or story information to make the Aperture layout cheaper.
- **Don’t** make performance claims without hardware and measurement conditions.

### Float Dive inspection

Float Dive uses the existing shared world for Locate, Rise and Notice. Its bounded ocean
section leaves geographic context visible. Fresh visits start at Locate with a deliberate Follow the rise
action; shared and saved links still open at their measured sample. The finding plots all actual
temperature samples and marks the sample its Keep action stores. Inspection and ordinary scrubbing
continue to save the currently selected sample. Returning restores the source camera, projection,
scroll and focus; a kept observation reopens its measured depth instead of restarting playback.
On return, the waterline folds into the float’s recorded North Atlantic position on the shared world.
The camera takes about 1.5 seconds to restore the previous framing and yields to manual input.
Reduced motion restores that view immediately. The globe and map keep the geographic camera
aim in frame during the unfold.
The measurement inspector opens beside the float;
the selected chart point, instrument reading and playback refer to the same sample. The
playback deck stays reachable independently of the scrolling reading panel. On phones,
the final finding fills the reading surface; opening its measured profile restores the world
and reserves more room for the chart and instrument. Playback follows elapsed time while camera
motion uses bounded integration, so slow rendering does not stretch the measured ascent.
The recorded invitation retains
its source context at every width. Optional notes remain secondary to keeping an observation.
While the profile is open, its sample slider owns inspection. At compact sizes the profile uses its own space with the ascent transport and story text out of the way. On larger screens the transport shows the selected depth without a second slider. The panel unfolds over 520ms and the finding settles over
420ms; both are finite and skip motion entirely under reduced motion. The phone inspector can grow
to 300px within its canvas allocation and scrolls its own content. Notice brings the finding into
the reading pane without scrolling the shared world or playback.

### Connected discovery and kept evidence

The opening pairs a one-line invitation with a live report, subject shortcuts and a featured story.
The catalogue uses recorded imagery and source context to make each investigation tangible.

Find and Saved occupy stable positions in the shared header. On phones they use labelled icon
buttons with full touch targets. Projection and Globe info occupy fixed spots in the world's footer,
clear of the sheet at each stop. Opening the local collection
preserves the current world and search. Its pale evidence cards contrast with the dark observation
deck and carry the selected value, place, time, evidence kind and source. Exported cards exclude notes.

Inspection has one active sample control. The wider Float journey remains visible as context while
the profile inspector owns scrubbing. Evidence unfolds with finite motion; findings settle before
reading and kept cards arrive once. Reduced motion presents the same content immediately.


### Shared cinematic journeys

The Journeys control sits beside story search and opens the route list directly. Each option names its subject and stops. The selected route shows its artwork, preview and a single Start or Continue action. Preview route frames numbered geographic anchors on the shared globe or map. Dashed lines connect the tour stops as a guide to the journey. Hover is temporary, while activating the preview keeps it open until dismissal. A local checkpoint reopens the shelf and retains the last journey, including earlier stops, camera, projection and readings for a return after reload.

On short phones, Ice Line shows its three seasonal images side by side. Eye of the Storm keeps
the wind and pressure readings above the player, with a single Landfall control beside Peak.

Recorded observations and Earth stories use one retained playback dock outside the reading scrollport.
It sits over the world on desktop and short landscape layouts, and below the phone reading panel.
Projection uses the shared world-footer component. Float Dive offers it in Locate. During Rise,
the ocean section fills the stage and the globe dims behind it while the depth control stays within
reach. Moonfall offers Skip descent during the approach and shows rover playback on arrival.
Aurora and Sun Watch lead with their own actions and a single contextual return. Local-sky views use
a compass. Controls remain mounted across panel scrolling and resizing.
Scientific explanations and measured section charts sit beside their actions in the reading panel,
leaving the world clear for the actual terrain, section line and lidar curtain. Newly measured sections
reveal their chart within that panel without moving keyboard focus or the globe.
Dust Curtain brings the airborne view to the Caribbean ground track, then lifts the recorded
CALIPSO profile into that geography. Fault Offset draws each mapped rupture in sequence and
holds the selected survey site while the radar sweep replaces shaded terrain. Glacier Flow opens
on its two annual velocity mosaics. Dragging its pin samples both years in the same grid cell.
The year divider moves independently, and neither gesture changes the camera. Point details
returns to the held cell, divider, projection, camera and reading position. The separate flow
trace uses the selected year's mean velocity field for illustrative trajectories.
Water in Motion holds the Pacific camera while the forecast gives way to Rainbelt.
The source record distinguishes the forecast valid time and run from the satellite estimate time.
While the first estimate loads, the retained forecast keeps its own label. A failed later
satellite frame keeps the last good frame and its timestamp. The fixed journey rail names the
move to the Hudson as a separate river record. The same globe or map pulls back for the crossing.
River Pulse keeps the selected gauge, chart cursor, map reading and Keep action together.
The finding stays inline with the chart. Previous view restores the previous frame, projection
and camera, as well as the selected basin and gauge when revisiting a river stop.
Surface to Seafloor links a recorded NOAA drifter track, a measured Argo profile and a GEBCO
depth section on the shared globe and map. The float’s waterline folds back into its location
before the camera travels to the next site. Previous view restores the camera and projection
along with the selected fix, float sample and chart field, or transect sample.
Through the Air lifts the CALIPSO profile from its surveyed Atlantic ground track. The profile
cursor links the inset to the raised slice. The slice folds back along its track before the
camera flies to the archived smoke scans. Tonga closes the journey with a pressure trace at the
chosen station. Each departure keeps its own camera, projection and observation selection.
Ice in Motion keeps the chapter rail and Previous view outside the scrolling reading panel.
The Arctic extent chart leads to Glacier Flow. The velocity field folds into Greenland before
the shared world pulls back, crosses the equator, and arrives at the separate South Georgia record.
Reduced motion moves directly between the same locations. The breakup replay grows distinct
fragment tracks from their first recorded fixes, with gaps left open. The journey finding follows
the breakup and keeps those tracks visible. Returning restores projection, camera, the Arctic date,
the glacier year and trace or its comparison cell and divider, or the selected fragment and date.
The world label reports the selected observation and leaves gaps explicit.
Timeline ticks mark measured or mapped landmarks, while small bookmark marks identify exact kept moments.
Comparison references stay fixed as imagery changes. Projection highlights follow the selected world anchor.
Source replacement preserves the focused logical control and reading position. A failed selection
ends its loading status and leaves the previous data available for manual inspection.

Katrina’s fresh invitation precedes its existing Gulf flight. Iceberg Drift, Seafloor Flight and
Vanishing Sea hold their opening view until the visitor starts playback or chooses a moment.
Saved moments open at the held reading.
Its ending plots the seven published wind readings and distinguishes the offshore maximum from the
Buras landfall. Other completed records retain their subject-specific interpretation on a pale reading
surface, with the source caveats and return action. Findings arrive once and settle without motion
under reduced motion.

Tonight’s Sky leads with a target chosen from the computed above-horizon bodies. Visible targets
precede a secondary below-horizon disclosure. City and night remain available, while Moonfall and
Meteor Nights follow the observing content. Orbit, Map and Local sky use the same city, time and
bearing. The orbit-to-horizon route turns above Earth and pitches into the local sky as it lands.
Reduced motion settles directly into the requested view. Switching back from a shower restores the held sky time
and bearing for the same city. The radar player stays mounted between the layer list and its inspector, preserving the selected scan. The city selector names its curated scope explicitly.

Follow the aurora opens from the ISS finding or the journey shelf. The guided solar flight pulls
away from the held oval without replacing the globe or map. The valid time of the forecast stays
beside the separately dated solar measurement. The return reveals the same Earth while Wandering
North loads, then frames the modelled pole. The compass and year choices sit together in the
reading. Previous view restores the camera, projection and selected reading. Returning to the
ISS finding restores the city, local time and held horizon.

From Radar to Recovery holds one selected radar scan as the shared globe or map leaves
recent weather for Katrina’s August 2005 best track. The track draws into the Gulf view.
An overview at Buras keeps all seven NOAA fixes selectable and the offshore peak and
landfall readings side by side. The crossing to Puerto Rico introduces Hurricane Maria
as a separate event. The NASA night-light comparison opens at the early aftermath and
keeps both dates registered to the same coastline. Previous view restores the held scan,
coverage area, projection and camera, the chosen best-track fix, or the recovery period
and divider.

## App icons

Generate the 32 px browser icon and 180 px Apple touch icon from [the globe mark](public/icon.svg).
Keep the Apple icon opaque and square so iOS can apply its own mask.
