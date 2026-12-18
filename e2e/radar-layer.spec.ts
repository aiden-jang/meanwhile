import type { Object3D } from "three";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { installFeeds, openLayer } from "./feeds";

const pixel = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGOQW///PwAFhwLMAV5hdQAAAABJRU5ErkJggg==",
  "base64",
);
const camera = (page: Page) =>
  page.evaluate(() => {
    const globe = (
      window as unknown as {
        __globe?: { state: () => { lon: number; lat: number; zoom: number }; morph: () => number };
      }
    ).__globe;
    return globe ? { ...globe.state(), morph: globe.morph() } : null;
  });
const marksVisible = (page: Page) =>
  page.evaluate(
    () =>
      (
        window as unknown as {
          __events: { object: { parent: { visible: boolean }; geometry: { drawRange: { count: number } } } };
        }
      ).__events.object.parent.visible,
  );

const quakeOpacity = (page: Page) =>
  page.evaluate(
    () =>
      (
        window as unknown as {
          __events: { object: { material: { uniforms: { uLayerWeight: { value: number } } } } };
        }
      ).__events.object.material.uniforms.uLayerWeight.value,
  );

async function prepareRadar(page: Page, width: number, unavailable = true) {
  await page.setViewportSize({ width, height: 900 });
  await page.emulateMedia({ reducedMotion: width === 390 ? "reduce" : "no-preference" });
  await installFeeds(page, { presentation: "fresh", radar: "default" });
  await page.addInitScript(() => {
    const create = window.createImageBitmap.bind(window);
    window.createImageBitmap = async (...args: Parameters<typeof createImageBitmap>) => {
      const source = args[0];
      if (
        source instanceof HTMLCanvasElement &&
        source.width === 1024 &&
        document.documentElement.dataset["holdRadarImages"] === "true"
      )
        await new Promise<void>((resolve) =>
          window.addEventListener("release-radar-images", () => resolve(), { once: true }),
        );
      return create(...args);
    };
    const close = ImageBitmap.prototype.close;
    ImageBitmap.prototype.close = function () {
      if (this.width === 1024) {
        const root = document.documentElement;
        root.dataset["closedRadarFrames"] = String(Number(root.dataset["closedRadarFrames"] ?? 0) + 1);
      }
      close.call(this);
    };
  });
  let queries = 0;

  const now = Math.floor(Date.now() / 600_000) * 600_000;
  const times = [now - 1200_000, now - 600_000, now];
  await page.route("https://api.rainviewer.com/public/weather-maps.json", (route) => {
    queries++;
    return unavailable
      ? route.fulfill({ status: 503 })
      : route.fulfill({
          json: {
            host: "https://tilecache.rainviewer.com",
            radar: {
              past: times.map((at, index) => ({ time: at / 1000, path: `/v2/radar/frame${index}` })),
            },
          },
        });
  });
  await page.route("https://tilecache.rainviewer.com/**", (route) =>
    route.fulfill({ contentType: "image/png", body: pixel }),
  );
  return {
    times,
    now,
    queries: () => queries,
    recover: () => {
      unavailable = false;
    },
  };
}

test("a short phone keeps the radar heading and coverage in view when the inspector opens", async ({
  page,
}) => {
  const { times } = await prepareRadar(page, 390, false);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/#v=explore");
  const layer = page.getByRole("button", { name: "Storm radar details", exact: true });
  await layer.press("Enter");
  const heading = page.getByRole("heading", { name: "Storm radar", exact: true });
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport({ ratio: 1 });
  const layers = page.getByRole("region", { name: "Map layers" });
  await expect(layers.getByText("RainViewer composites", { exact: true })).toBeInViewport({ ratio: 1 });
  await expect(layers.getByText("Striped areas: No listed coverage", { exact: true })).toBeInViewport({
    ratio: 1,
  });
  const controls = page.getByRole("group", { name: "Radar scan controls" });
  await expect(controls.getByText("Selected scan", { exact: true })).toBeVisible();
  const slider = controls.getByRole("slider", { name: "Radar scan time" });
  await expect(slider).toBeEnabled();
  await slider.press("Home");
  await expect(controls.locator("time")).toHaveAttribute("datetime", new Date(times[0]!).toISOString());
  await expect(slider).toBeInViewport({ ratio: 1 });
  await slider.press("Escape");
  await expect(layer).toBeFocused();
  await expect(layer).toBeInViewport({ ratio: 1 });

  const inset = await page
    .locator("#chrome-rail")
    .evaluate((rail) => getComputedStyle(rail).paddingInlineStart);
  await page.getByRole("button", { name: "meanwhile. Earth, ocean & sky, back to the Observatory" }).click();
  await page
    .getByRole("group", { name: "Explore by subject" })
    .getByRole("button", { name: "After Dark Local sky", exact: true })
    .click();
  await expect(page.getByRole("heading", { name: "Tonight’s Sky" })).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#observatory-intro")).toHaveCSS("padding-inline-start", inset);
});

for (const width of [1440, 390]) {
  test(`radar starts on in Explore and plays without moving the camera at ${width}px @dev`, async ({
    page,
  }) => {
    const { times, now, queries, recover } = await prepareRadar(page, width);
    await page.goto("/");
    await expect.poll(queries).toBe(1);
    await expect(page.locator("#radar-layer-controls")).toBeHidden();
    await page.getByRole("button", { name: "Explore", exact: true }).click();
    await expect.poll(async () => (await camera(page))?.zoom).toBe(1);
    const originalCamera = await camera(page);
    const canvas = await page.locator("#globe-view canvas").elementHandle();
    const layers = page.getByRole("region", { name: "Map layers", exact: true });
    const toggle = layers.getByRole("button", { name: "Storm radar", exact: true });
    const controls = page.locator("#radar-layer-controls");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(controls).toBeHidden();
    const player = await controls.elementHandle();
    await openLayer(page, "Storm radar");
    await expect(controls).toBeVisible();
    expect(await controls.evaluate((node, original) => node === original, player)).toBe(true);
    const status = controls.getByRole("status", { name: "Radar status" });
    await expect(status).toHaveText("Couldn’t reach RainViewer radar.");
    await expect(controls.getByRole("slider")).toHaveCount(0);
    expect(await quakeOpacity(page)).toBe(1);
    expect(queries()).toBe(1);
    expect(await page.evaluate(() => localStorage.getItem("meanwhile.user.mapLayers"))).toBeNull();
    const feedToggle = page.getByRole("button", { name: /^Feed status,/ });
    const feedPanel = page.getByRole("region", { name: "Background feed status", exact: true });
    const radarFeed = feedPanel.getByRole("listitem").filter({ hasText: "RainViewer storm radar" });
    await expect(feedToggle).toHaveAccessibleName(/7(?: of |\/)8/);
    await feedToggle.click();
    await expect(radarFeed).toContainText("Couldn’t reach feed");
    const radarCheck = feedPanel
      .locator("dl > div")
      .filter({ hasText: "RainViewer storm radar" })
      .locator("time");
    await expect(radarCheck).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(page.locator(".frame")).toHaveAttribute("data-presentation", "explore");
    expect(await marksVisible(page)).toBe(true);
    expect(await camera(page)).toEqual(originalCamera);
    recover();
    await controls.getByRole("button", { name: "Retry RainViewer" }).click();
    await expect(status).toHaveCount(0);
    await expect.poll(() => quakeOpacity(page)).toBeLessThan(0.5);
    await expect(feedToggle).toHaveAccessibleName(/All feeds available|8\/8 available/);
    await feedToggle.click();
    await expect(radarFeed).toContainText("Available");
    await expect(radarCheck).toBeHidden();
    await feedPanel.getByText("About these feeds", { exact: true }).click();
    await expect(radarCheck).toBeVisible();
    await page.keyboard.press("Escape");
    const transport = width === 390 ? page.getByRole("group", { name: "Radar scan controls" }) : controls;
    const time = transport.locator(".radar-clock time");
    await expect(time).toHaveAttribute("datetime", new Date(now).toISOString());
    if (width === 390) {
      expect((await page.locator(".layer-readout").boundingBox())!.height).toBeLessThanOrEqual(44);
      await page.getByRole("button", { name: "Sources & legend", exact: true }).click();
      const reading = page.getByRole("region", { name: "Sources & legend" }).locator("time");
      await expect(reading).toBeVisible();
      await expect(reading).toHaveAttribute("datetime", new Date(now).toISOString());
      await page.keyboard.press("Escape");
    }
    const slider = transport.getByRole("slider", { name: "Radar scan time" });
    if (width === 390) {
      const rail = page.locator("#chrome-rail");
      const before = (await transport.boundingBox())!;
      const reading = (await rail.boundingBox())!;
      expect(before.y).toBeGreaterThanOrEqual(reading.y);
      expect(before.y + before.height).toBeLessThanOrEqual(reading.y + reading.height);
      await rail.evaluate((element) => element.scrollTo({ top: 70 }));
      await expect.poll(async () => (await transport.boundingBox())?.y).toBeLessThan(before.y);
      await rail.evaluate((element) => element.scrollTo({ top: 0 }));
      await expect(slider).toBeInViewport();
    }
    await slider.press("Home");
    await expect(time).toHaveAttribute("datetime", new Date(times[0]!).toISOString());
    await transport.getByRole("button", { name: "Play", exact: true }).click();
    await expect(transport.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    await expect(time).toHaveAttribute("datetime", new Date(now).toISOString());
    await expect(transport.getByRole("button", { name: "Replay", exact: true })).toBeVisible();
    expect(await camera(page)).toEqual(originalCamera);
    await page.getByRole("button", { name: "Map", exact: true }).click();
    await expect.poll(async () => (await camera(page))?.morph).toBe(1);
    const mapCamera = await camera(page);
    await slider.press("ArrowLeft");
    await expect(time).toHaveAttribute("datetime", new Date(times[1]!).toISOString());
    expect(await marksVisible(page)).toBe(true);
    if (width === 390) {
      await slider.press("Escape");
      await expect(transport).toHaveCount(0);
      await expect(layers.getByRole("button", { name: "Storm radar details" })).toBeFocused();
    } else await page.getByRole("button", { name: "Back to layers", exact: true }).click();
    await expect.poll(() => quakeOpacity(page)).toBe(1);
    await expect(layers.getByRole("button", { name: "Earthquakes", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await openLayer(page, "Storm radar");
    if (process.env["MEANWHILE_CAPTURE_UI"])
      await page.screenshot({ path: `${process.env["MEANWHILE_CAPTURE_UI"]}/radar-layer-${width}.png` });
    const audit = new AxeBuilder({ page }).include(".map-layers");
    expect((await audit.analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    const closed = Number(await page.locator("html").getAttribute("data-closed-radar-frames"));
    await toggle.click();
    await expect(controls).toHaveCount(0);
    await expect(feedToggle).toHaveAccessibleName(/All feeds available|7\/7 available/);
    await feedToggle.click();
    await expect(radarFeed).toContainText("Off");
    await page.keyboard.press("Escape");
    await expect
      .poll(async () => Number(await page.locator("html").getAttribute("data-closed-radar-frames")))
      .toBeGreaterThanOrEqual(closed + 3);
    const stoppedAt = queries();
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await expect.poll(queries).toBe(stoppedAt);
    expect(await camera(page)).toEqual(mapCamera);
    expect(await canvas!.evaluate((node) => node === document.querySelector("#globe-view canvas"))).toBe(
      true,
    );
    await page.reload();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(queries()).toBe(stoppedAt);
  });

  test(`radar detours preserve the selected scan, camera and return focus at ${width}px @dev`, async ({
    page,
  }) => {
    const { times } = await prepareRadar(page, width, false);
    await page.goto("/#v=explore&at=15,25,1");
    const canvas = await page.locator("#globe-view canvas").elementHandle();
    const layers = page.getByRole("region", { name: "Map layers", exact: true });
    await openLayer(page, "Storm radar");
    const controls = layers.getByRole("region", { name: "Storm radar playback" });
    const transport = width === 390 ? page.getByRole("group", { name: "Radar scan controls" }) : controls;
    const time = transport.locator(".radar-clock time");
    await expect(time).toHaveAttribute("datetime", new Date(times[2]!).toISOString());
    await page.getByRole("button", { name: "Map", exact: true }).click();
    await expect.poll(async () => (await camera(page))?.morph).toBe(1);
    const mapCamera = await camera(page);
    await transport.getByRole("slider", { name: "Radar scan time" }).press("ArrowLeft");
    await expect(time).toHaveAttribute("datetime", new Date(times[1]!).toISOString());
    await page.evaluate(() => (document.documentElement.dataset["holdRadarImages"] = "true"));
    const follow = layers.getByRole("button", { name: /Follow a radar region/ });
    const nearby = layers.getByRole("button", { name: /^Nearby earthquakes/ });
    await expect(nearby).toHaveAttribute("aria-expanded", "false");
    await follow.press("Tab");
    await expect(nearby).toBeFocused();
    await nearby.press("Shift+Tab");
    await expect(follow).toBeFocused();
    await follow.press("Enter");
    const guided = page.getByRole("region", { name: "Storm Radar", exact: true });
    await expect(guided.getByRole("combobox", { name: "Radar region", exact: true })).toHaveValue("current");
    await expect.poll(() => camera(page)).toEqual(mapCamera);
    await expect(guided.locator(".radar-clock time")).toHaveAttribute(
      "datetime",
      new Date(times[1]!).toISOString(),
    );
    await expect(guided.getByRole("status", { name: "Radar status" })).toHaveText(
      "Loading the selected scan…",
    );
    await guided.getByRole("button", { name: "Back to layers", exact: true }).click();
    await expect(time).toHaveAttribute("datetime", new Date(times[1]!).toISOString());
    await page.evaluate(() => {
      delete document.documentElement.dataset["holdRadarImages"];
      window.dispatchEvent(new Event("release-radar-images"));
    });
    await expect.poll(() => camera(page)).toEqual(mapCamera);
    await expect(page.locator("#open-explorer-radar")).toBeFocused();
    await page.locator("#open-explorer-radar").click();
    await expect(guided.locator(".radar-clock time")).toHaveAttribute(
      "datetime",
      new Date(times[1]!).toISOString(),
    );
    await expect(guided.getByRole("button", { name: "Map", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await guided.getByRole("combobox", { name: "Radar region", exact: true }).selectOption("world");
    await expect.poll(async () => (await camera(page))?.lon).toBe(0);
    await guided.getByRole("button", { name: "Back to layers", exact: true }).click();
    await expect(page.locator("#open-explorer-radar")).toBeFocused();
    await expect.poll(() => camera(page)).toEqual(mapCamera);
    await page.getByRole("tab", { name: "Stories", exact: true }).click();
    await expect(page.getByRole("button", { name: "Storm Radar", exact: true })).toHaveCount(0);
    await page.getByRole("tab", { name: "Layers", exact: true }).click();
    await expect(time).toHaveAttribute("datetime", new Date(times[1]!).toISOString());
    await expect.poll(() => camera(page)).toEqual(mapCamera);

    expect(await canvas!.evaluate((node) => node === document.querySelector("#globe-view canvas"))).toBe(
      true,
    );
  });
}

for (const { width, map } of [
  { width: 1440, map: false },
  { width: 390, map: true },
]) {
  test(`Back from a nearby earthquake restores the radar reading at ${width}px @dev`, async ({ page }) => {
    const { times } = await prepareRadar(page, width, false);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/#v=explore&at=141,38,1.64&p=${map ? "map" : "globe"}&layers=earthquakes,radar&s=usgs`);
    await openLayer(page, "Storm radar");
    const controls = page.getByRole("group", { name: "Radar scan controls" });
    const slider = controls.getByRole("slider", { name: "Radar scan time" });
    const displayed = page.locator(".radar-canvas-credit time");
    const selected = new Date(times[0]!).toISOString();
    await slider.press("Home");
    await expect(displayed).toHaveAttribute("datetime", selected);
    const rail = page.locator("#chrome-rail");
    const sheet = page.getByRole("separator", { name: "Sheet height", exact: true });
    if (map) await sheet.press("Shift+ArrowUp");
    const nearby = page.getByRole("region", { name: /^Nearby earthquakes/ });
    const toggle = nearby.getByRole("button", { name: /^Nearby earthquakes/ });
    const row = nearby.getByRole("list").getByRole("button").first();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(row).toBeHidden();
    await toggle.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(row).toBeVisible();
    const reportCount = await nearby.getByRole("listitem").count();
    await expect(toggle).toHaveAccessibleName(new RegExp(`^Nearby earthquakes\\s*${reportCount}$`));
    await rail.evaluate((node) => node.scrollTo(0, 55));
    await row.scrollIntoViewIfNeeded();
    await row.focus();
    const rowId = await row.getAttribute("id");
    const offset = await rail.evaluate((node) => node.scrollTop);
    const height = map ? await sheet.getAttribute("aria-valuenow") : null;
    const pose = await camera(page);
    const canvas = await page.locator("#globe-view canvas").elementHandle();
    await row.press("Enter");
    await expect(page.locator("#field-reading-title")).toBeFocused();
    expect(await camera(page)).toEqual(pose);
    await page.getByRole("button", { name: map ? "Locate on map" : "Locate on globe", exact: true }).click();
    await expect.poll(() => camera(page)).not.toEqual(pose);
    await page.evaluate(() =>
      (
        window as unknown as { __globe: { flyTo: (lon: number, lat: number, zoom: number) => void } }
      ).__globe.flyTo(90, 30, 2.5),
    );
    await expect.poll(async () => (await camera(page))?.lon).toBe(90);
    if (map) {
      await sheet.press("Shift+ArrowDown");
      await page.goBack();
    } else {
      await page.getByRole("button", { name: "Back to radar", exact: true }).click();
    }
    await expect.poll(() => camera(page)).toEqual(pose);
    await expect(controls.locator("time")).toHaveAttribute("datetime", selected);
    await expect(displayed).toHaveAttribute("datetime", selected);
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator(`#${rowId}`)).toBeFocused();
    await expect.poll(() => rail.evaluate((node) => node.scrollTop)).toBe(offset);
    if (height) await expect(sheet).toHaveAttribute("aria-valuenow", height);
    expect(
      await canvas!.evaluate((element) => element === document.querySelector("#globe-view canvas")),
    ).toBe(true);
    await toggle.press("Space");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(row).toBeHidden();
  });
}

test("the default radar layer stays off in the earthquake archive @dev", async ({ page }) => {
  await installFeeds(page, { radar: "default" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  let requests = 0;
  await page.route("https://api.rainviewer.com/public/weather-maps.json", (route) => {
    requests++;
    return route.fulfill({ json: { host: "https://tilecache.rainviewer.com", radar: { past: [] } } });
  });
  await page.goto("/#d=2011-03-11");
  await page.getByRole("button", { name: "Back to layers", exact: true }).click();
  const radar = page.getByRole("button", { name: "Storm radar", exact: true });
  const radarDetails = page.getByRole("button", { name: "Storm radar details", exact: true });
  const fires = page.getByRole("button", { name: "Wildfires details", exact: true });
  const rows = page.getByRole("tabpanel", { name: "Layers", exact: true }).locator(".layer-row");
  const radarRow = rows.filter({ has: radarDetails });
  const fireRow = rows.filter({ has: fires });
  await expect(radar).toBeDisabled();
  await expect(radar).toHaveAttribute("aria-pressed", "false");
  await expect(radarRow.getByText("Unavailable in this archive", { exact: true })).toBeVisible();
  await expect(radarDetails).toHaveAccessibleDescription(/Unavailable in this archive/);
  await expect(fireRow.getByText("Reported fire locations via EONET", { exact: true })).toBeVisible();
  await expect(fires).toHaveAccessibleDescription(/Reported fire locations via EONET/);
  await expect(page.getByRole("region", { name: "Storm radar playback" })).toHaveCount(0);
  expect(requests).toBe(0);
  await page.getByRole("button", { name: "back to live", exact: true }).click();
  await expect(radar).toHaveAttribute("aria-pressed", "true");
  await expect(fireRow.getByText("Reported fire locations via GDACS", { exact: true })).toBeVisible();
  await expect(fires).toHaveAccessibleDescription(/Reported fire locations via GDACS/);
  await openLayer(page, "Storm radar");
  await expect(page.getByRole("status", { name: "Radar status" })).toHaveText(
    "No recent radar scans available.",
  );
  expect(requests).toBe(1);
});

for (const width of [1440, 390]) {
  test(`story browsing hides layers and restores the held layer view at ${width}px @dev`, async ({
    page,
  }) => {
    const { queries, times } = await prepareRadar(page, width, false);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/#v=explore&at=15,25,1.5${width === 390 ? "&p=map" : ""}`);
    await expect.poll(async () => (await camera(page))?.zoom).toBe(1.5);
    const pose = await camera(page);
    const canvas = await page.locator("#globe-view canvas").elementHandle();
    const layers = page.getByRole("tabpanel", { name: "Layers", exact: true });
    await layers.getByRole("button", { name: "Wildfires", exact: true }).click();
    const preferences = await page.evaluate(() => localStorage.getItem("meanwhile.user.mapLayers"));
    const controls = page.locator("#radar-layer-controls");
    await openLayer(page, "Storm radar");
    const transport = width === 390 ? page.getByRole("group", { name: "Radar scan controls" }) : controls;
    const time = page.locator("#radar-layer-controls .radar-clock time, .radar-dock .radar-clock time");
    await expect(controls.locator(".radar-warning")).toHaveCount(0);
    await expect(transport.getByRole("slider", { name: "Radar scan time" })).toBeEnabled();
    await transport.getByRole("slider", { name: "Radar scan time" }).press("ArrowLeft");
    const held = new Date(times[1]!).toISOString();
    await expect(time).toHaveAttribute("datetime", held);
    const player = await controls.elementHandle();
    await page.getByRole("button", { name: "Back to layers", exact: true }).click();
    const counts = () =>
      page.evaluate(() => {
        const world = window as unknown as {
          __events: { object: Object3D & { geometry: { drawRange: { count: number } } } };
          __marks: () => { id: string }[];
        };
        let root = world.__events.object as Object3D;
        while (root.parent) root = root.parent;
        return {
          radar: root.getObjectByName("storm-radar")?.visible ?? false,
          quakes: world.__events.object.geometry.drawRange.count,
          hazards: world.__marks().filter(({ id }) => /^(cyclone|fire|flood|volcano):/.test(id)).length,
        };
      });
    await expect.poll(async () => (await counts()).radar).toBe(true);
    await expect.poll(async () => (await counts()).quakes).toBeGreaterThan(0);
    await expect.poll(async () => (await counts()).hazards).toBeGreaterThan(0);
    await page.getByRole("tab", { name: "Stories", exact: true }).click();
    await expect.poll(counts).toEqual({ radar: false, quakes: 0, hazards: 0 });
    await expect(page.locator(".layer-readout")).toHaveCount(0);
    expect(await controls.evaluate((node, original) => node === original, player)).toBe(true);
    expect(queries()).toBe(1);
    await page.getByRole("button", { name: width === 390 ? "Globe" : "Map", exact: true }).click();
    await page.evaluate(() =>
      (
        window as unknown as { __globe: { flyTo: (lon: number, lat: number, zoom: number) => void } }
      ).__globe.flyTo(80, -20, 2),
    );
    await expect.poll(async () => (await camera(page))?.lon).toBe(80);
    const storiesTab = page.getByRole("tab", { name: "Stories", exact: true });
    await storiesTab.focus();
    await storiesTab.press("ArrowLeft");
    await expect.poll(() => camera(page)).toEqual(pose);
    await expect(time).toHaveAttribute("datetime", held);
    await expect(layers.getByRole("button", { name: "Wildfires", exact: true })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await expect.poll(async () => (await counts()).radar).toBe(true);
    await expect.poll(async () => (await counts()).quakes).toBeGreaterThan(0);
    await expect.poll(async () => (await counts()).hazards).toBeGreaterThan(0);
    expect(await page.evaluate(() => localStorage.getItem("meanwhile.user.mapLayers"))).toEqual(preferences);
    expect(await canvas!.evaluate((node) => node === document.querySelector("#globe-view canvas"))).toBe(
      true,
    );
    await openLayer(page, "Storm radar");
    // Keep the replay on its middle scan while clicking into Stories, even on a slow renderer.
    await page.clock.install();
    await page.clock.pauseAt(new Date(Date.now() + test.info().timeout + 1000));
    await transport.getByRole("button", { name: "Play", exact: true }).click();
    await expect(transport.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    await storiesTab.click();
    await page.clock.runFor(50);
    await page.clock.fastForward(1200);
    await expect(time).toHaveAttribute("datetime", held);
    await page.getByRole("tab", { name: "Layers", exact: true }).click();
    await page.clock.runFor(50);
    await page.clock.fastForward(1200);
    await expect(time).toHaveAttribute("datetime", new Date(times[2]!).toISOString());
  });
}
