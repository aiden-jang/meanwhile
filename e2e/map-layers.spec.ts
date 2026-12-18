import { expect, test } from "@playwright/test";
import { openEarthquakeTools, openFullReport, reportButtons } from "./earthquakeInspector";
import { installFeeds, openLayer, selectScene } from "./feeds";

test("editing a linked layer saves just that device preference", async ({ page }) => {
  await installFeeds(page, { empty: true });
  await page.route("**/api/observations/wind", (route) => route.fulfill({ status: 503 }));
  const saved = { earthquakes: true, radar: true, floods: false };
  await page.addInitScript(
    (layers) => localStorage.setItem("meanwhile.user.mapLayers", JSON.stringify(layers)),
    saved,
  );
  await page.goto("/#v=explore&layers=floods");
  const layers = page.getByRole("region", { name: "Map layers", exact: true });
  const wind = layers.getByRole("button", { name: "Surface wind", exact: true });
  const details = page.getByRole("button", { name: "Surface wind details", exact: true });
  const coverage = "GFS forecast · global, 10 m above surface";
  await expect(wind).toHaveAttribute("aria-pressed", "false");
  await expect(details).toHaveAccessibleDescription(coverage);
  await wind.click();
  await expect(wind).toHaveAttribute("aria-pressed", "true");
  const windRow = layers.locator(".layer-row").filter({ has: details });
  await expect(windRow.getByText(coverage, { exact: true })).toBeVisible();
  await expect(windRow.getByText("Feed unavailable", { exact: true })).toBeVisible();
  await expect(details).toHaveAccessibleDescription(`${coverage} Feed unavailable`);
  await expect(layers.getByRole("button", { name: "Floods", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem("meanwhile.user.mapLayers") ?? "null")),
  ).toEqual({
    ...saved,
    wind: true,
  });
});

test("phone navigation follows the visible layers and the guide explains empty coverage", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page);
  await page.goto("/#v=explore&layers=fires,floods");
  await expect(page.getByRole("button", { name: "Recent earthquakes", exact: true })).toHaveCount(0);
  await page.getByRole("separator", { name: "Sheet height", exact: true }).press("Home");
  const layers = page.getByRole("region", { name: "Map layers", exact: true });
  await expect(layers.getByRole("button", { name: "Wildfires", exact: true })).toBeInViewport();
  await openLayer(page, "Floods");
  await layers.getByText("About this layer & sources", { exact: true }).click();
  await expect(layers.getByText(/Reported flood events, not a map/)).toBeVisible();
  await page.getByRole("button", { name: "Back to layers", exact: true }).click();
  await layers.getByRole("button", { name: "Wildfires", exact: true }).click();
  await layers.getByRole("button", { name: "Floods", exact: true }).click();
  await expect(layers.getByText(/All layers are off/)).toBeVisible();
  await layers.getByRole("button", { name: "Earthquakes", exact: true }).click();
  await openLayer(page);
  await page.getByRole("region", { name: "Recent earthquakes" }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("region", { name: "Recent earthquakes" })).toBeInViewport();
  const status = page.getByRole("button", { name: /^Feed status,/ });
  await status.click();
  await page.setViewportSize({ width: 844, height: 390 });
  const popup = page.getByRole("region", { name: "Background feed status", exact: true });
  await expect(popup).toBeVisible();
  const bounds = await popup.boundingBox();
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(390);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(844);
});

test("hidden base layers stay hidden through landing, scene categories and both projections @dev", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page);
  await page.goto("/");
  const layers = page.getByRole("region", { name: "Map layers", exact: true });
  const counts = () =>
    page.evaluate(() => {
      const world = window as unknown as {
        __events?: { object: { geometry: { drawRange: { count: number } } } };
        __marks?: () => { id: string }[];
        __rings?: { object: { geometry: { drawRange: { count: number } } } };
      };
      if (!world.__events || !world.__marks || !world.__rings) return null;
      return {
        quakes: world.__events.object.geometry.drawRange.count,
        rings: world.__rings.object.geometry.drawRange.count,
        hazards: world.__marks().filter(({ id }) => /^(cyclone|fire|flood|volcano):/.test(id)).length,
      };
    });
  await expect.poll(async () => (await counts())?.quakes ?? 0).toBeGreaterThan(0);
  await expect.poll(async () => (await counts())?.hazards ?? 0).toBeGreaterThan(0);
  await page.evaluate(() => {
    const world = window as unknown as {
      __feed: {
        store: {
          forEach: (
            fn: (q: { key: string; primary: { lon: number; lat: number; magnitude: number } }) => void,
          ) => void;
        };
      };
      __rings: {
        spawn: (lon: number, lat: number, mag: number, key: string) => void;
        step: (dt: number) => void;
      };
      __drawOnce: () => void;
    };
    world.__feed.store.forEach((q) =>
      world.__rings.spawn(q.primary.lon, q.primary.lat, q.primary.magnitude, q.key),
    );
    world.__rings.step(0.1);
    world.__drawOnce();
  });
  expect((await counts())?.rings).toBeGreaterThan(0);
  await layers.getByRole("button", { name: "Earthquakes", exact: true }).click();
  expect((await counts())?.rings, "turning earthquakes off removes their existing wavefronts").toBe(0);
  for (const name of ["Tropical cyclones", "Wildfires", "Floods", "Volcanoes", "Aurora forecast"]) {
    await layers.getByRole("button", { name, exact: true }).click();
  }
  await expect.poll(counts).toEqual({ quakes: 0, rings: 0, hazards: 0 });
  await page.getByRole("button", { name: "Map", exact: true }).click();
  await expect.poll(counts).toEqual({ quakes: 0, rings: 0, hazards: 0 });
  await page
    .getByRole("button", {
      name: "meanwhile. Earth, ocean & sky, back to the Observatory",
      exact: true,
    })
    .click();
  for (const name of ["Earth", "Below the Surface", "After Dark"]) {
    await selectScene(page, name as "Earth" | "Below the Surface" | "After Dark");
    await expect.poll(counts).toEqual({ quakes: 0, rings: 0, hazards: 0 });
    await selectScene(page, name as "Earth" | "Below the Surface" | "After Dark");
    await expect.poll(counts).toEqual({ quakes: 0, rings: 0, hazards: 0 });
  }
  await page.getByRole("button", { name: "Explore", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { __globe: { morph: () => number } }).__globe.morph()),
    )
    .toBe(1);
  await expect(page.getByRole("button", { name: "Globe", exact: true })).toBeVisible();
});

test("a quiet landing opens the story catalogue and each scene remains available @dev", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page, { presentation: "fresh" });
  await page.goto("/");
  const scenes = page.getByRole("group", { name: "Story categories", exact: true });
  await expect(scenes).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Story catalogue", exact: true })).toHaveCount(0);
  await expect(page.locator(".story-continue")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Explore", exact: true })).toBeInViewport();
  await page.getByRole("button", { name: "All stories", exact: true }).click();
  await expect(page.getByRole("searchbox", { name: "Find a story", exact: true })).toBeFocused();
  const canvas = await page.locator("canvas").elementHandle();
  await scenes.getByRole("button", { name: "Earth", exact: true }).click();
  await expect(scenes.locator('[aria-pressed="true"]')).toHaveCount(1);
  await page.goBack();
  await expect(scenes.getByRole("button", { name: "All topics", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await scenes.getByRole("button", { name: "Earth", exact: true }).click();
  await page.getByRole("button", { name: "Iceberg Drift", exact: true }).click();
  await page.getByRole("button", { name: "Back to stories", exact: true }).click();
  await expect(scenes.locator('[aria-pressed="true"]')).toHaveCount(1);
  await expect(page.locator("#continue-story-iceberg")).toBeFocused();
  await scenes.getByRole("button", { name: "After Dark", exact: true }).click();
  await expect(scenes.locator('[aria-pressed="true"]')).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Shadow Chase", exact: true })).toBeVisible();
  await page.getByRole("button", { name: /^View all \d+ stories$/ }).click();
  await expect(page.getByRole("button", { name: "Sun Watch", exact: true })).toBeVisible();
  await scenes.getByRole("button", { name: "Below the Surface", exact: true }).click();
  await expect(page.getByRole("button", { name: /^(Trace the rupture: )?Rupture Reveal$/ })).toBeVisible();
  expect(await canvas!.evaluate((node) => node === document.querySelector("canvas"))).toBe(true);
});

test("Explore switches independent layers without rebuilding the globe @dev", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page);
  await page.goto("/");
  const layers = page.getByRole("region", { name: "Map layers", exact: true });
  const earthquakes = layers.getByRole("button", { name: "Earthquakes", exact: true });
  await expect(earthquakes).toHaveAttribute("aria-pressed", "true");
  const canvas = await page.locator("canvas").elementHandle();
  const drawnEarthquakes = () =>
    page.evaluate(
      () =>
        (window as unknown as { __events: { object: { geometry: { drawRange: { count: number } } } } })
          .__events.object.geometry.drawRange.count,
    );
  await expect.poll(drawnEarthquakes).toBeGreaterThan(0);
  await openLayer(page);
  await reportButtons(page).first().click();
  await openFullReport(page);
  await page.getByRole("button", { name: "Back to layers", exact: true }).click();
  const selection = page.locator(".zone-panel");
  await expect(selection).toBeVisible();
  const title = selection.getByRole("heading", { level: 2 });
  const selectedPlace = await title.innerText();
  const selectedTime = await selection.locator("time").first().getAttribute("datetime");
  await layers.getByRole("button", { name: "Wildfires", exact: true }).click();
  await expect(selection).toBeVisible();
  await expect(title).toHaveText(selectedPlace);
  await expect(selection.locator("time").first()).toHaveAttribute("datetime", selectedTime!);
  await earthquakes.click();
  await expect(selection).toBeHidden();
  await expect.poll(drawnEarthquakes).toBe(0);
  await expect(page.locator("#mag")).toHaveCount(0);
  await openLayer(page, "Tropical cyclones");
  await page.getByRole("button", { name: /^Time window,/ }).click();
  await expect(page.getByRole("region", { name: "Layer time window", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Back to layers", exact: true }).click();
  await expect(layers.getByRole("button", { name: "Tropical cyclones", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await earthquakes.click();
  await openLayer(page);
  await openEarthquakeTools(page);
  await expect(page.locator("#mag")).toBeVisible();
  await page.getByRole("button", { name: "Back to layers", exact: true }).click();
  await expect.poll(drawnEarthquakes).toBeGreaterThan(0);
  const storms = layers.getByRole("button", { name: "Tropical cyclones", exact: true });
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as unknown as { __marks: () => { id: string }[] })
            .__marks()
            .filter(({ id }) => id.startsWith("cyclone:")).length,
      ),
    )
    .toBeGreaterThan(0);
  await storms.click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as unknown as { __marks: () => { id: string }[] })
            .__marks()
            .filter(({ id }) => id.startsWith("cyclone:")).length,
      ),
    )
    .toBe(0);
  expect(await canvas!.evaluate((node) => node === document.querySelector("canvas"))).toBe(true);
  await page.reload();
  await expect(storms).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("tab", { name: "Stories", exact: true }).click();
  await expect(page.getByRole("region", { name: "Story catalogue", exact: true })).toBeVisible();
});

test("the full catalogue returns to its original entry after a story @dev", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page);
  await page.goto("/");
  await page.getByRole("tab", { name: "Stories", exact: true }).click();
  const allStories = page
    .getByRole("group", { name: "Story categories", exact: true })
    .getByRole("button", { name: "All topics", exact: true });
  await page.getByRole("button", { name: "More stories", exact: true }).click();
  const entry = page.getByRole("button", { name: "Iceberg Drift", exact: true });
  await entry.click();
  await page.getByRole("button", { name: "Back to stories", exact: true }).click();
  await expect(entry).toBeFocused();
  await expect(allStories).toHaveAttribute("aria-pressed", "true");
});

test("an unavailable hazard feed can be retried without leaving the current region", async ({ page }) => {
  await installFeeds(page);
  let floods = 0;
  await page.route(/geteventlist.*eventlist=FL/, async (route) => {
    floods++;
    if (floods === 1) await route.abort();
    else await route.fulfill({ json: { type: "FeatureCollection", features: [] } });
  });
  await page.goto("/#v=explore&at=100.5,13.7,5.5&p=map&layers=floods");
  await openLayer(page, "Floods");
  const reports = page.getByRole("region", { name: "Floods reports" });
  await expect(reports).toContainText("GDACS didn’t respond.");
  const view = new URLSearchParams(new URL(page.url()).hash.slice(1));
  const scene = await page.locator("canvas[data-engine]").elementHandle();
  await reports.getByRole("button", { name: "Check again" }).click();
  await expect(page.locator(".layer-inspector-heading")).toContainText(
    "No matching reports in this time window",
  );
  await expect(reports.getByRole("button", { name: "Check again" })).toHaveCount(0);
  expect(floods).toBe(2);
  const restored = new URLSearchParams(new URL(page.url()).hash.slice(1));
  for (const key of ["at", "p", "layers"]) expect(restored.get(key)).toBe(view.get(key));
  expect(await scene!.evaluate((node) => node === document.querySelector("canvas[data-engine]"))).toBe(true);
});

test("a pinned flood report stays in Layers at full zoom in both projections", async ({ page }) => {
  await installFeeds(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#v=explore&at=100.4,13.6,12&p=globe&layers=floods");
  await openLayer(page, "Floods");
  const row = page.locator('#chrome-rail [data-hazard-row="flood:9004"]');
  const hash = () => new URLSearchParams(new URL(page.url()).hash.slice(1));
  const departure = hash().get("at");
  await row.click();
  const reading = page.locator("#chrome-rail .report-reading");
  await expect(reading).toContainText("Fixtureland");
  const text = await reading.innerText();
  await expect.poll(() => hash().get("at")).not.toBe(departure);
  const pose = hash().get("at");
  expect(Number(pose?.split(",")[2])).toBe(12);
  for (const projection of ["map", "globe"]) {
    await page.locator("#view-projection").click();
    await expect.poll(() => hash().get("p")).toBe(projection);
    expect(hash().get("at")).toBe(pose);
    expect(await reading.innerText()).toBe(text);
    await expect(page.locator(".reported-location")).toBeVisible();
  }
  await reading.getByRole("button", { name: /Back to reports/ }).click();
  await expect(row).toBeFocused();
  await expect.poll(() => hash().get("at")).toBe(departure);
});

test("GDACS reports survive an outage and reload with their original fetch time", async ({ page }) => {
  await installFeeds(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const layers = [
    ["cyclones", "Tropical cyclones", "cyclone:9001"],
    ["fires", "Wildfires", "fire:9003"],
    ["floods", "Floods", "flood:9004"],
    ["volcanoes", "Volcanoes", "volcano:9002"],
  ] as const;
  let unavailable = false;
  await page.route(/geteventlist/, (route) => (unavailable ? route.abort("timedout") : route.fallback()));
  await page.goto("/#v=explore&at=100.5,13.7,12&p=globe");
  await expect
    .poll(
      () =>
        page.evaluate(
          (keys) => keys.map((key) => !!localStorage.getItem("meanwhile.gdacs." + key)),
          layers.map(([key]) => key),
        ),
      { timeout: 30_000 },
    )
    .toEqual([true, true, true, true]);
  unavailable = true;
  await page.reload();
  for (const [, name, id] of layers) {
    await openLayer(page, name);
    const section = page.getByRole("region", { name: name + " reports", exact: true });
    await expect(section.getByRole("status")).toContainText("Reports fetched");
    await expect(section.locator(`[data-hazard-row="${id}"]`)).toBeVisible();
    if (name !== "Floods") {
      await page.getByRole("button", { name: "Back to layers", exact: true }).click();
      continue;
    }
    await section.locator(`[data-hazard-row="${id}"]`).click();
    const reading = page.locator("#chrome-rail .report-reading");
    await expect(reading).toBeVisible();
    const position = await reading.locator(".report-position").innerText();
    const cachedAt = await page.locator(".report-source-state:visible time").getAttribute("datetime");
    expect(cachedAt).toBeTruthy();
    const pose = () => new URLSearchParams(new URL(page.url()).hash.slice(1)).get("at");
    const start = pose();
    await page.locator("#view-projection").click();
    await expect(page.locator(".report-source-state:visible time")).toHaveAttribute("datetime", cachedAt!);
    expect(pose()).toBe(start);
    unavailable = false;
    const retry = page.getByRole("button", { name: "Check again", exact: true });
    await retry.click();
    await expect(retry).toBeHidden();
    await expect(page.locator(".report-source-state:visible")).toHaveCount(0);
    await expect(reading.getByRole("heading")).toHaveText("Fixtureland");
    await expect(reading.locator(".report-position")).toHaveText(position);
    expect(pose()).toBe(start);
    unavailable = true;
    await reading.getByRole("button", { name: /Back to reports/ }).click();
    await page.getByRole("button", { name: "Back to layers", exact: true }).click();
  }
});

test("the world picker opens a reported fire in Layers and Back restores the world @dev", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1360, height: 820 });
  await installFeeds(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const coords = [
    [125.2833, -15.4412],
    [125.4068, -15.468],
  ] as const;
  await page.route(/geteventlist.*eventlist=WF/, (route) =>
    route.fulfill({
      json: {
        type: "FeatureCollection",
        features: coords.map((coordinates, index) => ({
          type: "Feature",
          geometry: { type: "Point", coordinates },
          properties: {
            eventid: index + 1,
            country: "Australia",
            severitydata: { severity: index === 0 ? 7132 : 7716 },
            iscurrent: "true",
            todate: new Date().toISOString(),
          },
        })),
      },
    }),
  );
  await page.goto("/#v=explore&at=125.345,-15.455,12&w=168&p=globe&layers=fires");
  const rail = page.locator("#chrome-rail");
  await expect(page.getByRole("button", { name: /^Feed status,/ })).toHaveAccessibleName(
    /All feeds available/,
  );
  await page.getByRole("button", { name: "Hide Layers" }).click();
  await expect(rail).toBeHidden();
  await page.waitForFunction(() => {
    const world = window as unknown as { __marks?: () => { id: string }[] };
    return world.__marks?.().filter(({ id }) => id.startsWith("fire:")).length === 2;
  });
  const scene = await page.evaluate((points) => {
    const world = window as unknown as {
      __globe: { project: (lon: number, lat: number) => { x: number; y: number } };
    };
    const [a, b] = points.map(([lon, lat]) => world.__globe.project(lon, lat));
    return { x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2 };
  }, coords);
  const hash = () => new URLSearchParams(new URL(page.url()).hash.slice(1));
  const departure = hash().get("at");
  await page.mouse.click(scene.x, scene.y);
  const picker = page.getByRole("group", { name: "Nearby observations" });
  await expect(picker.getByRole("button", { name: /Wildfire · 71 km²/ })).toBeVisible();
  await picker.getByRole("button", { name: /Wildfire · 77 km²/ }).click();
  const reading = rail.getByRole("region", { name: "Wildfire report" });
  await expect(reading).toContainText("7,716 ha");
  await expect(page.locator(".reported-location")).toBeVisible();
  expect(hash().get("at")).toBe(departure);
  await page.locator("#view-projection").click();
  await expect.poll(() => hash().get("p")).toBe("map");
  await expect(reading).toContainText("7,716 ha");
  await reading.getByRole("button", { name: /Back to previous view/ }).click();
  await expect(rail).toBeHidden();
  await expect.poll(() => hash().get("p")).toBe("globe");
  expect(hash().get("at")).toBe(departure);
});
