# meanwhile.

[Open the globe](https://meanwhile.aidenjang.com/) · [Case study](docs/case-study.md) · [Data sources](docs/sources.md)

An interactive observatory for Earth, ocean, and sky. Track earthquakes as agencies report them,
follow an Argo float through the North Atlantic, or see the night sky above your city.

Drag the globe to turn it, select the orange pin for its source, or play the three-stop tour.
The drag hint disappears after you move the globe. The curve beside the Live suggestion shows the Sun’s
height above or below the horizon for the selected city, with the current minute marked in orange.
**Tour stops** brings back all three places. The bottom bar opens **My Earth**, **Seven nights** or **Time machine**.

Open [New York](https://meanwhile.aidenjang.com/city/new-york/) or
[Tokyo](https://meanwhile.aidenjang.com/city/tokyo/) for sunrise, solar noon, sunset and daylight
without loading the globe. **Change city** lists all 23 cities. Open [Seven nights](https://meanwhile.aidenjang.com/share/tonight/new-york/)
from a city page or Live to plan in local time. Choose a date and a sight, then copy the address to share
that plan. A link outside the current seven nights opens the first night with a notice.
A dash means the Sun does not cross that horizon on the local date.

In **My Earth**, choose a city and tap the star beside its name to favorite it on this device.
With favorites, your next visit starts here. The briefing highlights a nearby earthquake or the
most recent sunrise or sunset, with local clocks for your places. It looks back up to 24 hours
since your last report or story visit. Open the local report for agency coverage, radar and wind.
**Live** suggests a recap, quake replay or night sky based on daylight and available reports.

Open **More options → Across time** for these views.

- **Compare cities** shows the local date, clock and daylight in two cities at the same instant.
  Start from My Earth to use your selected city. **Share pair** exports a postcard or a short clip
  and links to the two public cities and the selected UTC minute.
- **Tonight’s highlights** opens **Seven nights**. Choose an evening for the Moon, planets and
  shower radiants. After-midnight events show their actual calendar date.
  Choose a sight or the following sunrise and import the downloaded .ics file into your calendar.
  The 2 August 2027 solar eclipse appears where visible. Available lead times depend on the
  time remaining. Local weather affects visibility.
- **Earth this week** covers seven complete UTC days. Its three stops combine calculated skies
  with an M5+ earthquake report when available. Share the full link to preserve the selected stop.
- **Time machine** combines historical sunlight with recorded events and M4+ earthquake reports.
  Drag the **Then vs. now** divider to compare sunlight on the same terrain. This shows
  calculated illumination, excluding eclipse shadows. Open the event to check agency coverage. Explore retains its full archive controls.
- **Tour controls** lets you swipe across the globe, press the arrow keys or step through places
  with motion disabled.

**Play 24 hours** follows earthquake reports from USGS and EMSC. Playback spaces out stops so
the globe has time to settle. Drag the timeline or step through individual M3.5+ reports.
**Compare days** appears when one agency covers both 24-hour windows.

**Share** opens the studio for a Live moment or a sky postcard. Choose portrait, square or an
eight-second clip on supported browsers. Portrait guides show space for social video controls
and stay out of saved files. Copy the link to reopen the view at its original time.

**Earth today** is a 30-second recap of one UTC day. Play all three stories or pick a place on the
globe. Open the source under each story to see when and how it was measured or calculated.
A recap can pair two different reports from earthquakes, tropical cyclones and aurora forecasts
when the pins fit on one side of the globe. Calculated solar events fill the remaining stops.
Reduced motion enables manual steps.

**Share the day** on the cover or after playback to copy a link or use your device’s share sheet.
The full link, including everything after `#`, opens the original three stories paused on the cover
even after the feeds change. Select **Back to Live** to return to current readings.

**Tonight near you** opens from More options or the end of Earth today. Choose a city and move from sunset
to sunrise to follow the Moon and planets. This uses the current local night, even from a shared
recap. The city preference is shared with After Dark and saved on this device when changed.
Shower radiants appear on listed peak nights. Aurora estimates use the current NOAA grid near
its forecast time. The skyline and sky artwork illustrate the view. Clouds and local obstructions
can affect what you see. **Share sky** links to the selected city, time and direction in After
Dark. Live forecasts may change. **Open After Dark** takes you there directly.

**Play Meanwhile Live** follows one moment across three places. Use the label beside the time
to choose among recent earthquakes, aurora forecasts and tropical cyclone reports when available.
The opening rotates hourly among qualifying stories, with calculated sunlight in New York as a fallback.
**Share** saves the selected stop and time in a link so someone else can replay the same tour.
Drag the globe to pause. The third stop ends the tour. Replay it, save the stop or open a related story.

**Stories** opens Discover with daily and weekly picks. **For you** uses recent visits on this device.
Search by place or choose **By topic** to filter by Earth, Ocean or Sky. **More options**
also lets you continue an unfinished story. Open **Sources & time** for local and UTC timestamps,
individual feed checks and a retry button when a source fails.

**Saved** in More options brings together kept observations, reports and up to 40 Live moments
and recaps, city pairs and historical views on this device. Use the category filters to find a view.
A saved comparison keeps the two times and divider position. Archive reports refresh on reopening. Use **Save day** on the cover or **Save this moment** under
Sources & time. A shared or saved recap preserves its original readings. Choose **Today** to
open a fresh edition. Undo a removal in Saved before leaving the panel. If storage is blocked,
new saves last only for the current visit.

Under **Saved → Manage downloads**, choose a reading and download its dated summary while online.
Bookmark the **[offline reader](https://meanwhile.aidenjang.com/offline/)** to reopen it without
a connection. Use **Add to Home Screen** or **Install** in your browser, then open Meanwhile online
and download summaries in the installed app. Some browsers keep separate storage for installed apps.
You can remove downloads and bookmarks independently. Live feeds require a connection.

Choose **More options → Open full observatory** for the full controls,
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
