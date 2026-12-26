import { expect, test, type Page } from "@playwright/test";
import { installFeeds } from "./feeds";

const explorerModule = /\/a\/ExplorerPanels-[\w-]+\.js(?:\?|$)/;
const observatoryModule = /\/a\/Observatory-[\w-]+\.js(?:\?|$)/;
const globeModule = /\/a\/Globe-[\w-]+\.js(?:\?|$)/;

async function open(page: Page, empty = false) {
  const now = Date.now(),
    time = now - 3600000;
  const usgs = empty
    ? []
    : [
        {
          id: "live-reading",
          properties: {
            time,
            updated: now,
            mag: 5.4,
            magType: "mww",
            type: "earthquake",
            place: "northern Mid-Atlantic Ridge",
          },
          geometry: { coordinates: [-27.619, 45.951, 10] },
        },
      ];
  await installFeeds(page, { now, usgs, empty: true, presentation: "fresh", opening: "default" });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: empty ? "New York." : "North Atlantic." })).toBeVisible();
  return page.getByRole("region", { name: "Meanwhile Live" });
}

test("a fresh visit opens one reading and retains the agency event in Explore", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const live = await open(page);
  await expect(live.getByRole("button", { name: "Play Meanwhile Live" })).toBeInViewport({ ratio: 1 });
  await live.getByRole("button", { name: "View reading for North Atlantic" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("USGS · mww · Recorded");
  await expect(dialog).toContainText("M 5.4");
  await dialog.getByRole("button", { name: "Open earthquake report" }).click();
  await expect(page.getByRole("complementary", { name: "Pinned earthquake" })).toContainText(/Atlantic/);
  const hash = () => new URL(page.url()).hash;
  await expect.poll(() => new URLSearchParams(hash().slice(1)).get("e")).toBe("usgs:live-reading");
  await page.getByRole("button", { name: /back to the Observatory/ }).click();
  await expect(live).toBeVisible();
  await expect.poll(hash).toBe("");
  await expect(page.locator("#globe-view .pick")).toHaveCSS("opacity", "0");
  await expect(live.getByRole("button", { name: "View reading for North Atlantic" })).toBeVisible();
});

test("tour playback pauses during travel, yields to drag, and exits on the same globe", async ({ page }) => {
  const live = await open(page);
  const canvas = page.locator("#globe-view canvas").first();
  const original = await canvas.elementHandle();
  const stamp = await live.locator("time").getAttribute("datetime");
  await live.getByRole("button", { name: "Play Meanwhile Live" }).click();
  await live.getByRole("button", { name: "Next place" }).click();
  await live.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(live.getByRole("heading", { name: "Solar noon." })).toBeVisible();
  await live.getByRole("button", { name: "Resume" }).click();
  await expect(live.getByRole("button", { name: "View reading for Solar noon" })).toBeVisible();
  const bounds = await canvas.boundingBox();
  const x = bounds!.x + bounds!.width * (bounds!.width < 600 ? 0.34 : 0.58),
    y = bounds!.y + bounds!.height * 0.4;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 50, y + 26, { steps: 6 });
  await page.mouse.up();
  await expect(live.getByRole("button", { name: "Resume" })).toBeVisible();
  await live.getByRole("button", { name: "Return to place" }).click();
  await live.getByRole("button", { name: "Next place" }).click();
  await expect(live.locator("time")).toHaveAttribute("datetime", stamp!);
  await expect(live.getByRole("heading", { name: "Tokyo." })).toBeVisible();
  await live.getByRole("button", { name: "Exit tour" }).click();
  await expect(live.getByRole("heading", { name: "North Atlantic." })).toBeVisible();
  await expect(canvas).toBeVisible();
  expect(await original!.evaluate((el) => el.isConnected)).toBe(true);
});

test("a quiet phone visit offers manual steps, solar time and the complete observatory", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const downloads: string[] = [];
  page.on("request", (request) => {
    if (observatoryModule.test(request.url())) downloads.push(request.url());
  });
  const live = await open(page, true);
  await expect(live.getByText("Calculated", { exact: true })).toBeVisible();
  await expect(live.getByRole("button", { name: "View report" })).toHaveCount(0);
  await live.getByRole("button", { name: "Step through the tour" }).click();
  await expect(live.getByRole("button", { name: "Pause" })).toHaveCount(0);
  await live.getByRole("button", { name: "Next place" }).click();
  await expect(live.getByRole("heading", { name: "Solar noon." })).toBeVisible();
  await live.getByRole("button", { name: "Exit tour" }).click();
  await live.getByRole("button", { name: "Day–night" }).click();
  const slider = page.getByRole("slider", { name: "Day–night time" });
  await slider.press("ArrowRight");
  await expect(slider).toHaveValue("1");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await live.getByRole("button", { name: "More options" }).click();
  expect(downloads).toEqual([]);
  await page.getByRole("button", { name: "Open full observatory" }).click();
  await expect(page.getByRole("heading", { name: "Look closer." })).toBeVisible();
  expect(downloads.length).toBeGreaterThan(0);
  await page.getByRole("button", { name: "View options" }).click();
  await page.getByRole("button", { name: "Open Meanwhile Live" }).click();
  await expect(live).toBeVisible();
  await live.getByRole("button", { name: "Stories" }).click();
  await page.getByRole("button", { name: "All stories", exact: true }).click();
  await expect(page.locator("#story-search-input")).toBeVisible();
});

test("reading and export controls fit a compact phone and retain the selected place", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const live = await open(page, true);
  await live.getByRole("button", { name: "How we know" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("dt")).toHaveText(["Reading", "Position", "UTC", "Your time"]);
  await expect(dialog.locator("dd").nth(1)).toContainText("40.7° N");
  await page.keyboard.press("Escape");
  await live.getByRole("button", { name: "Share this moment" }).click();
  await expect(dialog.getByRole("heading", { name: "New York" })).toBeVisible();
  const formats = dialog.getByRole("group", { name: "Export format" });
  await formats.getByRole("button", { name: "Square" }).click();
  await expect(formats.getByRole("button", { name: "Square" })).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.getByRole("img")).toHaveAttribute("height", "1080");
  const bounds = await dialog.boundingBox();
  expect(bounds!.x + bounds!.width / 2).toBeCloseTo(180, 0);
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(live.getByRole("button", { name: "Share this moment" })).toBeFocused();
});

test("a recipient opens the same stop, reloads and returns to Live", async ({ page }) => {
  const live = await open(page);
  const time = await live.locator(".live-when time").getAttribute("datetime");
  await live.getByRole("button", { name: /Tour stops/ }).click();
  await live.getByRole("button", { name: /Tokyo/ }).click();
  await expect(live.getByRole("button", { name: "View reading for Tokyo" })).toBeVisible();
  await live.getByRole("button", { name: "Share this moment" }).click();
  const preview = page.getByRole("link", { name: /Preview shared link/ });
  await expect(preview).toHaveAttribute("href", /\/share\/live\/quake\/\d+\/2\/#v1=/);
  const url = await preview.getAttribute("href");
  await page.goto(url!);
  await expect(live.getByRole("heading", { name: "Tokyo." })).toBeVisible();
  await page.reload();
  await expect(live.locator(".live-when time")).toHaveAttribute("datetime", time!);
  await expect(live.getByRole("heading", { name: "Tokyo." })).toBeVisible();
  await live.getByRole("button", { name: /Back to Live/ }).click();
  await expect(live.getByRole("heading", { name: "North Atlantic." })).toBeVisible();
  await expect(page).toHaveURL("/");
});

test("a visitor can switch from the quake to a forecast without replacing the globe", async ({ page }) => {
  const live = await open(page);
  const globe = await page.locator("#globe-view canvas").first().elementHandle();
  await live.getByRole("button", { name: "Quake replay" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /NOAA forecast · 30%/ })
    .click();
  await expect(live.getByRole("heading", { name: /sky\./ })).toBeVisible();
  await expect(live.getByRole("button", { name: "Aurora forecast" })).toBeVisible();
  expect(await globe!.evaluate((node) => node.isConnected)).toBe(true);
});

test("Earth today plays on the existing globe and restores Live and keyboard focus", async ({ page }) => {
  const live = await open(page);
  const original = await page.locator("#globe-view canvas").first().elementHandle();
  const entry = live.getByRole("button", { name: "Earth today" });
  await entry.click();
  const recap = page.getByRole("region", { name: "Earth today" });
  const rows = recap.locator("time");
  await expect(rows).toHaveCount(3);
  const timestamps = await rows.evaluateAll((items) => items.map((item) => item.dateTime));
  expect(timestamps).toEqual([...timestamps].sort());
  await recap.getByRole("button", { name: "Play the day" }).click();
  await recap.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(recap.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  const source = recap.getByRole("button", { name: /Recorded|Calculated|Forecast|Storm report/ });
  await source.click();
  await expect(source).toHaveAttribute("aria-expanded", "true");
  await expect(source).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(source).toHaveAttribute("aria-expanded", "false");
  await expect(recap.getByText("01 / 03")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(recap.getByText("02 / 03")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await recap.getByRole("button", { name: "Finish" }).click();
  await expect(recap.getByRole("button", { name: "Replay the day" })).toBeVisible();
  await recap.getByRole("button", { name: "Back to Live" }).click();
  await expect(entry).toBeFocused();
  expect(await original!.evaluate((node) => node.isConnected)).toBe(true);
  await expect(page).toHaveURL("/");
});

test("Earth today supports reduced motion on a phone without earthquake data", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const live = await open(page, true);
  await live.getByRole("button", { name: "Earth today" }).click();
  const recap = page.getByRole("region", { name: "Earth today" });
  await recap.getByRole("button", { name: "Step through the day" }).click();
  await expect(recap.getByText("01 / 03")).toBeVisible();
  await expect(recap.getByRole("button", { name: "Pause", exact: true })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(recap.locator("time")).toHaveCount(3);
  await page.keyboard.press("Escape");
  await expect(live).toBeVisible();
});

test("an interrupted globe download recovers on explicit retry", async ({ page }) => {
  let offline = true;
  await page.route(globeModule, (route) => (offline ? route.abort() : route.continue()));
  const live = await open(page);
  const retry = page.getByRole("button", { name: "Try the globe again" });
  await expect(page.getByText("The globe couldn’t load.")).toBeVisible();
  await expect(retry).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#globe-view canvas")).toHaveCount(0);
  const original = page.viewportSize()!;
  await page.setViewportSize({ width: 320, height: 568 });
  await retry.click({ trial: true, timeout: 5000 });
  await page.setViewportSize(original);
  offline = false;
  await retry.click();
  await expect(page.locator("#globe-view canvas")).toBeVisible();
  await expect(live.getByRole("button", { name: "View reading for North Atlantic" })).toBeVisible();
  await expect(retry).toHaveCount(0);
});

test("the renderer starts downloading while its stylesheet is pending", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/a\/globe-styles-[\w-]+\.css$/, async (route) => {
    await gate;
    await route.abort();
  });
  try {
    await installFeeds(page, { presentation: "fresh", opening: "default", empty: true });
    await Promise.all([page.waitForRequest(globeModule), page.goto("/", { waitUntil: "domcontentloaded" })]);
    await expect(page.getByRole("button", { name: "Play Meanwhile Live" })).toBeVisible();
    await expect(page.locator("#globe-view canvas")).toHaveCount(0);
  } finally {
    release();
  }
  await expect(page.getByRole("button", { name: "Try the globe again" })).toBeVisible();
  await expect(page.locator("#globe-view canvas")).toHaveCount(0);
});

test("a persistent globe outage keeps Live, Earth today and Explore usable", async ({ page }) => {
  const errors: string[] = [];
  let navigations = 0;
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) navigations++;
  });
  await page.route(globeModule, (route) => route.fulfill({ status: 503, body: "" }));
  const live = await open(page);
  await expect(page.getByText("The globe couldn’t load.")).toBeVisible();
  await live.getByRole("button", { name: "Play Meanwhile Live" }).click();
  await live.getByRole("button", { name: "Next place" }).click();
  await expect(live.getByRole("heading", { name: "Solar noon." })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(live.getByRole("button", { name: "Play Meanwhile Live" })).toBeFocused();
  await live.getByRole("button", { name: "Earth today" }).click();
  const recap = page.getByRole("region", { name: "Earth today" });
  await expect(recap.locator("time")).toHaveCount(3);
  await expect(recap.getByRole("button", { name: /^Visit / })).toHaveCount(0);
  await recap.getByRole("button", { name: "Play the day" }).click();
  await expect(recap.getByText("02 / 03")).toBeVisible();
  await recap.getByRole("button", { name: "Back to Live" }).click();
  await live.getByRole("button", { name: "Explore", exact: true }).click();
  await expect(page.getByRole("button", { name: "Earthquakes details" })).toBeVisible();
  expect(navigations).toBe(1);
  expect(errors).toEqual([]);
});

test("a day link preserves all three stories after reload and closes back to Live", async ({ page }) => {
  const live = await open(page);
  await live.getByRole("button", { name: "Earth today" }).click();
  const recap = page.getByRole("region", { name: "Earth today" });
  const rows = recap.locator(".day-list button");
  await expect(rows).toHaveCount(3);
  const stories = await rows.allTextContents();
  const trigger = recap.getByRole("button", { name: "Share the day" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Share the day" });
  await expect(dialog.getByRole("button", { name: "Copy link" })).toBeVisible();
  const link = dialog.getByRole("link", { name: /Preview shared link/ });
  await expect(link).toHaveAttribute("href", /\/share\/day\/\d{4}-\d\d-\d\d\/#v1=/);
  const url = await link.getAttribute("href");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url!);
  await expect(rows).toHaveText(stories);
  await page.reload();
  await expect(rows).toHaveText(stories);
  await expect(recap.getByRole("button", { name: "Play the day" })).toBeVisible();
  await expect(trigger).toBeInViewport({ ratio: 1 });
  await expect(recap.getByText("Shared recap · Original readings")).toBeVisible();
  await recap.getByRole("button", { name: "Save day", exact: true }).click();
  await expect(recap.getByRole("button", { name: /✓ Saved/ })).toBeVisible();
  await rows.last().click();
  await recap.getByRole("button", { name: "Finish" }).click();
  await trigger.click();
  await expect(link).toHaveAttribute("href", url!);
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(recap.getByRole("button", { name: "Replay the day" })).toBeVisible();
  await recap.getByRole("button", { name: "Back to Live" }).click();
  await expect(live.getByRole("button", { name: "Earth today" })).toBeFocused();
  await expect(page).toHaveURL("/");
});

test("a truncated day link waits for the corrected fragment instead of showing a fresh recap", async ({
  page,
}) => {
  const live = await open(page);
  await live.getByRole("button", { name: "Earth today" }).click();
  const recap = page.getByRole("region", { name: "Earth today" });
  const rows = recap.locator(".day-list button");
  await expect(rows).toHaveCount(3);
  const stories = await rows.allTextContents();
  await recap.getByRole("button", { name: "Share the day" }).click();
  const link = await page.getByRole("link", { name: /Preview shared link/ }).getAttribute("href");
  const url = new URL(link!, page.url());
  await page.goto(url.origin + url.pathname + "#v1=broken");
  await expect(page.getByRole("heading", { name: "This recap couldn’t open." })).toBeVisible();
  await expect(page.getByRole("region", { name: "Earth today" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Explore the observatory" })).toHaveAttribute("href", "/");
  await page.evaluate((hash) => {
    window.location.hash = hash;
  }, url.hash);
  await expect(rows).toHaveText(stories);
});

test("the recap opens the local sky and keeps the city on return", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const live = await open(page);
  await live.getByRole("button", { name: "Earth today" }).click();
  const recap = page.getByRole("region", { name: "Earth today" });
  await recap.locator(".day-list button").last().click();
  await recap.getByRole("button", { name: "Finish" }).click();
  const trigger = recap.getByRole("button", { name: /^Tonight in / });
  await trigger.click();
  const sky = page.getByRole("dialog", { name: "Tonight near you" });
  await sky.getByRole("combobox", { name: "Change city" }).selectOption({ label: "Seoul" });
  const rail = sky.getByRole("slider", { name: "Local time" });
  await rail.press("End");
  await expect(rail).toHaveAttribute("aria-valuetext", /AM/);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveText("Tonight in Seoul");
  await trigger.click();
  await expect(sky.getByRole("combobox")).toHaveValue("Seoul");
  await sky.getByRole("button", { name: /Share sky/ }).click();
  const preview = page.getByRole("dialog", { name: "Share sky." });
  await expect(preview.getByRole("link", { name: /Preview shared link/ })).toHaveAttribute(
    "href",
    /#story=(sky|meteors)&.*city=Seoul/,
  );
  const postcard = preview.getByRole("combobox", { name: "Postcard city" });
  await expect(postcard).toHaveCSS("opacity", "1");
  await expect(preview.getByRole("img")).toHaveCSS("position", "static");
  await postcard.selectOption("Tokyo");
  await expect(preview.getByRole("link", { name: /Preview shared link/ })).toHaveAttribute(
    "href",
    /city=Tokyo/,
  );
  await preview.getByRole("button", { name: "Close", exact: true }).click();
  await expect(sky.getByRole("combobox", { name: "Change city" })).toHaveValue("Seoul");
  await sky.getByRole("button", { name: "Earth today", exact: true }).click();
  await expect(trigger).toBeFocused();
  await expect(recap.getByRole("button", { name: "Replay the day" })).toBeVisible();
});

test("Live search keeps its filters and position when a preview closes", async ({ page }) => {
  const live = await open(page, true);
  await live.getByRole("button", { name: "Stories", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const input = dialog.getByRole("searchbox");
  await dialog.getByRole("button", { name: "By topic" }).click();
  await expect(input).toBeFocused();
  await expect(dialog.getByRole("button", { name: "Ocean", exact: true })).toBeVisible();
  await input.fill("underwater");
  await dialog.getByRole("button", { name: "Ocean", exact: true }).click();
  const float = dialog.getByRole("button", { name: /Float Dive/ });
  await float.click();
  await expect(dialog.getByRole("heading", { name: "Float Dive." })).toBeVisible();
  await dialog.getByRole("button", { name: /Back to Stories/ }).click();
  await expect(float).toBeFocused();
  await expect(input).toHaveValue("underwater");
  await dialog.getByRole("button", { name: "Sky", exact: true }).click();
  await expect(dialog.getByText(/No matching stories/)).toBeVisible();
  await dialog.getByRole("button", { name: "Reset search" }).click();
  await expect(input).toHaveValue("");
});

test("a manual tour finishes once, replays, and restores a kept stop after undo and reload", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const live = await open(page);
  const step = live.getByRole("button", { name: "Next place" });
  await live.getByRole("button", { name: "Step through the tour" }).click();
  await step.click();
  await step.click();
  await live.getByRole("button", { name: "Finish tour" }).click();
  await live.getByRole("button", { name: "Save moment" }).click();
  await expect(live.getByRole("button", { name: /✓ Saved/ })).toBeVisible();
  await live.getByRole("button", { name: /Replay tour/ }).click();
  await expect(live.getByRole("heading", { name: "North Atlantic." })).toBeVisible();
  await expect(step).toBeFocused();
  await page.reload();
  await live.getByRole("button", { name: "More options" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Saved", exact: true }).click();
  await dialog.getByRole("button", { name: "Remove Tokyo" }).click();
  await expect(dialog.getByRole("button", { name: "Remove Tokyo" })).toHaveCount(0);
  await dialog.getByRole("button", { name: "Undo removal" }).click();
  await dialog.getByRole("button", { name: /Quake replay.*Tokyo/ }).click();
  await expect(live.getByRole("heading", { name: "Tokyo." })).toBeVisible();
  await expect(live.getByRole("button", { name: "Saved moment" })).toBeVisible();
});

test("My Earth keeps a favorite and shares the selected local sky without overwriting Live", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const live = await open(page);
  await live.getByRole("button", { name: "More options" }).click();
  await page.getByRole("button", { name: /My Earth and Earth today/ }).click();
  const earth = page.getByRole("region", { name: "My Earth" });
  await earth.getByRole("combobox", { name: "Choose city" }).selectOption("Seoul");
  await earth.getByRole("button", { name: /Local update|Since you left/ }).click();
  const detail = page.getByRole("dialog", { name: "Seoul" });
  await detail.getByRole("button", { name: /Add to favorites/ }).click();
  await detail.getByRole("button", { name: "Close" }).click();
  await page.reload();
  await expect(earth.getByRole("heading", { name: "Seoul." })).toBeVisible();
  await earth.getByRole("button", { name: /Share sky/ }).click();
  const studio = page.getByRole("dialog", { name: "Share sky" });
  await expect(studio.getByRole("combobox")).toHaveValue("Seoul");
  await studio.getByRole("button", { name: "8 sec clip" }).click();
  const guides = studio.getByRole("button", { name: /safe areas/ });
  await expect(guides).toHaveAttribute("aria-pressed", "true");
  await guides.click();
  await expect(guides).toHaveAttribute("aria-pressed", "false");
  await expect(studio.getByRole("img")).toHaveAttribute("height", "1920");
  await studio.getByRole("button", { name: "Square" }).click();
  await expect(guides).toHaveCount(0);
  await expect(studio.getByRole("img")).toHaveAttribute("height", "1080");
  await expect(studio.getByRole("button", { name: /Save image/ })).toBeEnabled();
  await expect(studio.getByRole("link", { name: /Preview shared link/ })).toHaveAttribute("href", /Seoul/);
  await studio.getByRole("button", { name: "Close" }).click();
  await earth.getByRole("button", { name: "Live", exact: true }).click();
  await expect(live.getByRole("heading", { name: "North Atlantic." })).toBeVisible();
});

test("reduced motion lets a reader step through recorded reports and return to discovery", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const live = await open(page);
  await live.getByRole("button", { name: "Day–night" }).click();
  await page.getByRole("button", { name: /Play 24 hours/ }).click();
  const replay = page.getByRole("region", { name: "Earth in motion" });
  await expect(replay.getByRole("button", { name: "Pause" })).toHaveCount(0);
  await replay.getByRole("button", { name: /Next report/ }).click();
  await expect(replay.getByRole("heading", { name: "North Atlantic." })).toBeVisible();
  await replay.getByRole("button", { name: /USGS · mww/ }).click();
  await expect(page.getByRole("dialog", { name: "Recorded report" })).toContainText("5.4");
  await page
    .getByRole("dialog", { name: "Recorded report" })
    .getByRole("button", { name: "Close", exact: true })
    .click();
  await replay.getByRole("button", { name: "Stories", exact: true }).click();
  const drawer = page.getByRole("dialog");
  await drawer.getByRole("button", { name: "This week", exact: true }).click();
  await expect(drawer.getByRole("button", { name: "This week", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await drawer.getByRole("button", { name: "For you", exact: true }).click();
  await drawer.getByRole("button", { name: /Search all stories/ }).click();
  await expect(drawer.getByRole("searchbox")).toBeFocused();
});

test("two cities share an instant across the studio, a link and a reload", async ({ page }) => {
  await open(page, true);
  await page.getByRole("button", { name: "More options" }).click();
  await page.getByRole("button", { name: "Compare cities" }).click();
  const first = page.getByRole("combobox", { name: "First city" });
  const second = page.getByRole("combobox", { name: "Second city" });
  await first.selectOption("São Paulo");
  await second.selectOption("Tokyo");
  await page.getByRole("button", { name: "Swap cities" }).click();
  await expect(first).toHaveValue("Tokyo");
  const clock = page.getByRole("slider", { name: "Shared clock" });
  await clock.press("Home");
  await expect(clock).toHaveAttribute("aria-valuetext", "00:00 UTC");
  await page.getByRole("button", { name: /Share pair/ }).click();
  await expect(page.getByRole("heading", { name: "Two skies." })).toBeVisible();
  await page.getByRole("button", { name: "Portrait" }).click();
  await expect(page.locator(".artbox canvas")).toHaveAttribute("height", "1920");
  await expect(page.getByRole("button", { name: /Save image/ })).toBeEnabled();
  await page.getByRole("button", { name: /Preview link/ }).click();
  const link = await page.getByRole("link", { name: /Preview shared link/ }).getAttribute("href");
  expect(link).toMatch(/\/share\/pair\/tokyo\/sao-paulo\/\d{13}\/$/);
  await page.goto(link!);
  await expect(first).toHaveValue("Tokyo");
  await expect(second).toHaveValue("São Paulo");
  await expect(clock).toHaveAttribute("aria-valuetext", "00:00 UTC");
  await expect(page.locator("#globe-view canvas").first()).toBeAttached();
  await page.getByRole("button", { name: "Tonight", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Tonight’s city" })).toHaveValue("Tokyo");
  await expect(page).toHaveURL("/");
  await page.getByRole("group", { name: "Choose a night" }).getByRole("button").nth(1).click();
  await expect(page).toHaveURL(/\/share\/tonight\/tokyo\/#night=\d{4}-\d{2}-\d{2}$/);
  await page.getByRole("button", { name: "Compare cities" }).click();
  await expect(page).toHaveURL("/");
  await expect(second).toHaveValue("São Paulo");
  await expect(clock).toHaveAttribute("aria-valuetext", "00:00 UTC");
});

test("the time machine keeps its clock independent from a shared week", async ({ page }) => {
  await open(page, true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "More options" }).click();
  await page.getByRole("button", { name: "Time machine" }).click();
  await page.getByRole("button", { name: /2022 · Tonga/ }).click();
  const sunlight = page.getByRole("slider", { name: "Historical sunlight" });
  await expect(sunlight).toHaveAttribute("aria-valuetext", "04:15 UTC");
  await sunlight.press("End");
  await expect(sunlight).toHaveAttribute("aria-valuetext", "23:59 UTC");
  await page.getByRole("button", { name: "Earth this week" }).click();
  await page.getByRole("button", { name: "Next stop" }).click();
  const current = page.locator(".earth-path .chapters [aria-pressed=true]");
  const stop = await current.textContent();
  await page.getByRole("button", { name: /Share week/ }).click();
  const link = await page.getByRole("link", { name: /Preview shared link/ }).getAttribute("href");
  expect(link).toMatch(/\/share\/week\/\d{4}-\d{2}-\d{2}\/1\/#v1=/);
  await page.goto(link!);
  await expect(current).toHaveText(stop!);
  await expect(page).toHaveURL(link!);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("region", { name: "Meanwhile Live" })).toBeVisible();
  await expect(page).toHaveURL("/");
  await page.reload();
  await expect(page.getByRole("region", { name: "Meanwhile Live" })).toBeVisible();
});

test("tour controls step on keys and swipe without a second globe", async ({ page }) => {
  await open(page, true);
  const globe = page.locator("#globe-view canvas").first();
  await expect(globe).toBeAttached();
  const before = await globe.elementHandle();
  await page.getByRole("button", { name: "More options" }).click();
  await page.getByRole("button", { name: "Tour controls" }).click();
  const swipe = page.getByRole("group", { name: "Swipe between places" });
  await expect(swipe).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("heading", { name: "Solar noon." })).toBeVisible();
  const box = (await swipe.boundingBox())!;
  const y = box.y + box.height * 0.78;
  await page.mouse.move(box.x + box.width * 0.8, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.2, y);
  await page.mouse.up();
  await expect(page.getByRole("heading", { name: "Tokyo." })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("region", { name: "Meanwhile Live" })).toBeVisible();
  expect(await before!.evaluate((node) => node.isConnected)).toBe(true);
});

test("the next suggestion keeps tour stops reachable and offers seven local nights", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const live = await open(page, true);
  await live.getByRole("button", { name: /Tour stops/ }).click();
  await expect(live.getByRole("button", { name: /Solar noon/ })).toBeVisible();
  await expect(live.getByRole("navigation", { name: "Explore more" })).toBeInViewport();
  await live.getByRole("button", { name: /Up next/ }).click();
  await expect(live.getByRole("button", { name: /Tour stops/ })).toBeVisible();
  await live.getByRole("button", { name: "More options" }).click();
  await page.getByRole("button", { name: "Tonight’s highlights" }).click();
  const dates = page.getByRole("group", { name: "Choose a night" }).getByRole("button");
  await expect(dates).toHaveCount(7);
  await dates.nth(6).click();
  await expect(dates.nth(6)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: "Seven nights." })).toBeVisible();
});

test("a daylight comparison reopens with the same divider and one globe", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, true);
  await page.getByRole("button", { name: "More options" }).click();
  await page.getByRole("button", { name: "Time machine" }).click();
  await page.getByRole("button", { name: /Then vs. now/ }).click();
  const slider = page.getByRole("slider", { name: "Reveal historical daylight" });
  await slider.press("ArrowRight");
  await expect(slider).toHaveValue("51");
  await page.getByRole("button", { name: "Save comparison" }).click();
  await expect(page.getByRole("button", { name: "Remove comparison" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "More options" }).click();
  await page.getByRole("button", { name: "Saved", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "History", exact: true }).click();
  await dialog.getByRole("button", { name: /8 Apr 2024.*Then & now/ }).click();
  await expect(slider).toHaveValue("51");
  await expect(page.locator("#globe-view canvas").first()).toBeAttached();
  await page.getByRole("button", { name: "Time machine", exact: true }).click();
  await expect(page.getByRole("slider", { name: "Historical sunlight" })).toHaveAttribute(
    "aria-valuetext",
    "18:42 UTC",
  );
});

test("Live shortcuts keep city preferences and restore focus on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const terrains: string[] = [];
  page.on("request", (r) => {
    const path = new URL(r.url()).pathname;
    if ((path.startsWith("/earth/terrain") || path.startsWith("/earth/lights")) && path.endsWith(".webp"))
      terrains.push(path);
  });
  const live = await open(page, true);
  const links = live.getByRole("navigation", { name: "Explore more" });
  const city = links.getByRole("button", { name: "My Earth" });
  await expect(city).toBeVisible();
  await expect.poll(() => terrains.includes("/earth/terrain-small.webp")).toBe(true);
  expect(terrains).not.toContain("/earth/terrain.webp");
  await expect.poll(() => terrains.includes("/earth/lights-small.webp")).toBe(true);
  expect(terrains).not.toContain("/earth/lights.webp");
  await city.click();
  const earth = page.getByRole("region", { name: "My Earth" });
  await earth.getByRole("combobox", { name: "Choose city" }).selectOption("Seoul");
  const star = earth.getByRole("button", { name: "Favorite Seoul" });
  await star.click();
  await expect(star).toHaveAttribute("aria-pressed", "true");
  await earth.getByRole("button", { name: "Live", exact: true }).click();
  await expect(city).toBeFocused();
  await expect(live.getByText("Up next in Seoul")).toBeVisible();
  await links.getByRole("button", { name: "Seven nights" }).click();
  await expect(page.getByRole("combobox", { name: "Tonight’s city" })).toHaveValue("Seoul");
  await page.getByRole("group", { name: "Choose a night" }).getByRole("button").nth(1).click();
  await expect(page).toHaveURL(/\/share\/tonight\/seoul\/#night=/);
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/");
  await links.getByRole("button", { name: "Time machine" }).click();
  await expect(page.getByRole("slider", { name: "Historical sunlight" })).toBeVisible();
  await page.reload();
  await expect(star).toHaveAttribute("aria-pressed", "true");
  await star.click();
  await expect(star).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await expect(city).toBeVisible();
});

test("an unavailable browse download leaves the globe and the tour usable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route(/\/a\/LiveBrowse-[\w-]+\.js(?:\?|$)/, (r) => r.abort());
  const live = await open(page, true);
  await live.getByRole("button", { name: "More options" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("alert")).toContainText("couldn’t load");
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await live.getByRole("button", { name: "Step through the tour" }).click();
  await expect(live.getByRole("button", { name: "Next place" })).toBeVisible();
  await expect(page.locator("#globe-view canvas").first()).toBeAttached();
});

test("city pages open without the renderer and carry a city into calendar reminders", async ({ page }) => {
  await installFeeds(page, { now: Date.now(), empty: true, presentation: "fresh", opening: "default" });
  const scripts: string[] = [];
  page.on("request", (r) => {
    if (r.resourceType() === "script") scripts.push(r.url());
  });
  await page.goto("/city/new-york/");
  await expect(page.locator("time")).toHaveCount(3);
  await expect(page.locator("time").first()).toHaveText(/\d:\d\d/);
  await page.getByText(/Change city/).click();
  await page.getByRole("link", { name: "London" }).click();
  await expect(page.getByRole("heading", { name: "London." })).toBeVisible();
  await expect(page.locator(".illustration canvas")).toBeAttached();
  expect(scripts.some((url) => /\/a\/(three|Globe|index)-/.test(url))).toBe(false);
  await page.getByRole("link", { name: /Seven nights/ }).click();
  await expect(page.getByRole("combobox", { name: "Tonight’s city" })).toHaveValue("London");
  await page.getByRole("group", { name: "Choose a night" }).getByRole("button").nth(1).click();
  await page.getByRole("button", { name: /Calendar reminder/ }).click();
  const dialog = page.getByRole("dialog");
  const sunrise = dialog.getByRole("button", { name: "Sunrise" });
  if (await sunrise.count()) await sunrise.click();
  await expect(dialog).toHaveAccessibleName("Sunrise in London");
  await dialog.getByRole("button", { name: "60 min" }).click();
  await expect(dialog).toContainText("60 minutes before");
  await expect(dialog.getByRole("button", { name: "Download .ics" })).toBeEnabled();
});

test("shared Seven nights links follow the city without loading the globe", async ({ page }) => {
  const scripts: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "script") scripts.push(request.url());
  });
  await page.goto("/share/tonight/london/");
  const city = page.getByRole("combobox", { name: "Tonight’s city" });
  await expect(city).toHaveValue("London");
  await city.selectOption({ label: "São Paulo" });
  await expect(page).toHaveURL(/\/share\/tonight\/sao-paulo\/$/);
  await expect(page).toHaveTitle(/Seven nights in São Paulo/);
  await page.reload();
  await expect(city).toHaveValue("São Paulo");
  await expect(page.getByRole("group", { name: "Choose a night" }).getByRole("button")).toHaveCount(7);
  await expect(page.getByRole("heading", { level: 2 })).toBeVisible();
  await expect(page.locator("canvas").first()).toBeVisible();
  expect(scripts.some((url) => /\/a\/planner-/.test(url))).toBe(true);
  expect(scripts.filter((url) => /\/a\/(?:three|land|Globe|index)-/.test(url))).toEqual([]);
  await page.getByRole("button", { name: "Compare cities" }).click();
  await expect(page).toHaveURL(/\/share\/pair\/sao-paulo\/seoul\/\d{13}\/$/);
});

test("a planner link restores the chosen local night and sight and explains expired dates", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-23T19:15:00Z"));
  await page.goto("/share/tonight/london/");
  const date = page.getByRole("button", { name: "Night of 24 Dec" });
  await date.click();
  await expect(page).toHaveURL(/london\/#night=2026-12-24$/);
  const moon = page.getByRole("button", { name: /Moon/ });
  await moon.click();
  await expect(page).toHaveURL(/london\/#night=2026-12-24&sight=moon$/);
  await page.reload();
  await expect(date).toHaveAttribute("aria-pressed", "true");
  await expect(moon).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: /Calendar reminder/ }).click();
  const dialog = page.getByRole("dialog", { name: "Moon in London" });
  await expect(dialog).toContainText("25 Dec 2026");
  await dialog.getByRole("button", { name: "60 min" }).click();
  await expect(dialog).toContainText("24 Dec 2026");
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await page.goto("/share/tonight/london/#night=2026-11-01&sight=moon");
  await expect(page.getByRole("status")).toContainText("outside the current seven nights");
  await page.getByRole("combobox", { name: "Tonight’s city" }).selectOption("Tokyo");
  await expect(page).toHaveURL(/\/share\/tonight\/tokyo\/$/);
  await expect(page.getByRole("status")).toHaveCount(0);
});

test("the night planner keeps a visible home button on compact phones", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/share/tonight/san-francisco/");
  const back = page.getByRole("button", { name: /back to the Observatory/ });
  await expect(back).toBeVisible();
  await expect(back.locator("svg")).toBeVisible();
  const width = await back.evaluate((node) => node.getBoundingClientRect().width);
  expect(width).toBeGreaterThanOrEqual(44);
  await expect(page.getByRole("button", { name: /Compare cities/ })).toBeInViewport();
  await expect(page.getByRole("group", { name: "Choose a night" })).toBeInViewport();
});

test("Live works during renderer download and receives land from a worker", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const renderer = /\/a\/three-[\w-]+\.js$/;
  await page.route(renderer, async (route) => {
    await gate;
    await route.continue();
  });
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    window.Worker = class extends NativeWorker {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        if (String(url).includes("landWorker"))
          this.addEventListener("message", ({ data }) => {
            document.documentElement.dataset.landReady = String(data.index.length);
          });
      }
    };
  });
  try {
    await installFeeds(page, { presentation: "fresh", opening: "default", empty: true });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const live = page.getByRole("region", { name: "Meanwhile Live" });
    await expect(live.getByRole("button", { name: "Play Meanwhile Live" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-land-ready", /^[1-9]\d+$/);
    await expect(page.locator("#globe-view canvas")).toHaveCount(0);
  } finally {
    release();
  }
  await expect(page.locator("#globe-view canvas").first()).toBeVisible();
});

test("the globe opens when the browser blocks land workers", async ({ page }) => {
  await page.addInitScript(() => {
    window.Worker = class extends Worker {
      constructor(url: string | URL, options?: WorkerOptions) {
        if (String(url).includes("landWorker")) throw new DOMException("Blocked worker", "SecurityError");
        super(url, options);
      }
    };
  });
  await open(page);
  await expect(page.locator("#globe-view canvas").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Try the globe again" })).toHaveCount(0);
});

test("a failed observatory download leaves a way back to Live on the same globe", async ({ page }) => {
  await page.route(observatoryModule, (route) => route.abort());
  const live = await open(page);
  const globe = await page.locator("#globe-view canvas").first().elementHandle();
  await live.getByRole("button", { name: "More options" }).click();
  await page.getByRole("button", { name: "Open full observatory" }).click();
  const unavailable = page.getByRole("region", { name: "Story unavailable" });
  await expect(unavailable).toBeFocused();
  await unavailable.getByRole("button", { name: /Back to/ }).click();
  await expect(live).toBeVisible();
  expect(await globe!.evaluate((node) => node.isConnected)).toBe(true);
});

test("opening Explore waits for the story search and keeps the panel for the next visit", async ({
  page,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let requests = 0;
  await page.route(explorerModule, async (route) => {
    requests++;
    await gate;
    await route.continue();
  });
  const live = await open(page);
  const stories = live.getByRole("button", { name: "Stories", exact: true });
  const search = page.locator("#story-search-input");
  try {
    await stories.click();
    expect(requests).toBe(0);
    await page.getByRole("button", { name: "All stories", exact: true }).click();
    await expect(page.getByText("Opening Explore…")).toBeVisible();
    await expect.poll(() => requests).toBeGreaterThan(0);
  } finally {
    release();
  }
  await expect(search).toBeFocused();
  const mounted = await page.locator("#explorer-stories-tab").elementHandle();
  const downloads = requests;
  await page.getByRole("button", { name: /back to the Observatory/ }).click();
  await stories.click();
  await page.getByRole("button", { name: "All stories", exact: true }).click();
  await expect(search).toBeFocused();
  expect(await mounted!.evaluate((node) => node.isConnected)).toBe(true);
  expect(requests).toBe(downloads);
});

test("a blocked Explore panel can return home without replacing the globe", async ({ page }) => {
  await page.route(explorerModule, (route) => route.abort());
  const live = await open(page);
  const globe = await page.locator("#globe-view canvas").first().elementHandle();
  await live.getByRole("button", { name: "Explore", exact: true }).click();
  const unavailable = page.getByRole("region", { name: "Explore unavailable" });
  await unavailable.getByRole("button", { name: "Back to home" }).click();
  await expect(live).toBeVisible();
  expect(await globe!.evaluate((node) => node.isConnected)).toBe(true);
});
