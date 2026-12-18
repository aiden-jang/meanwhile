import { expect, test, type Page } from "@playwright/test";
import { openEarthquakeTools, openFullReport, reportButtons } from "./earthquakeInspector";
import { openLayer, installFeeds, waitForData } from "./feeds";

test("archived earthquakes stay visible and selectable through projection and zoom @dev", async ({
  page,
}) => {
  await installFeeds(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#v=explore&d=2011-03-11&p=map");
  await expect(page.getByText("2011-03-11 UTC · Full day", { exact: true })).toBeVisible();
  const drawn = () =>
    page.evaluate(
      () =>
        (window as unknown as { __events: { object: { geometry: { drawRange: { count: number } } } } })
          .__events?.object.geometry.drawRange.count ?? 0,
    );
  await expect.poll(drawn).toBeGreaterThan(0);
  for (const name of ["Globe", "Map"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { __globe: { morph: () => number } }).__globe.morph()),
      )
      .toBe(name === "Map" ? 1 : 0);
    await expect.poll(drawn).toBeGreaterThan(0);
    await page.locator("#globe-view").focus();
    await page.keyboard.press("+");
    await expect.poll(drawn).toBeGreaterThan(0);
  }
  const point = await page.evaluate(() => {
    const world = window as unknown as {
      __feed: {
        store: {
          forEach: (fn: (quake: { key: string; primary: { lon: number; lat: number } }) => void) => void;
        };
      };
      __globe: { project: (lon: number, lat: number) => { x: number; y: number } | null };
      __hitTest: (x: number, y: number) => string | null;
    };
    let hit: { x: number; y: number } | null = null;
    world.__feed.store.forEach((q) => {
      const p = world.__globe.project(q.primary.lon, q.primary.lat);
      if (
        !hit &&
        p &&
        document.elementFromPoint(p.x, p.y)?.tagName === "CANVAS" &&
        world.__hitTest(p.x, p.y) === q.key
      )
        hit = p;
    });
    return hit;
  });
  expect(point).not.toBeNull();
  await page.mouse.move(point!.x, point!.y);
  await expect(page.locator("#globe-view .bg-raised")).toHaveCSS("opacity", "1");
  await page.mouse.click(point!.x, point!.y);
  await expect(page.getByRole("button", { name: "Copy link", exact: true })).toBeVisible();
  await openEarthquakeTools(page);
  await page.getByRole("slider", { name: "Time in the window", exact: true }).press("Home");
  await expect
    .poll(() =>
      page.evaluate(() => {
        type Q = { key: string; primary: { lon: number; lat: number; time: number } };
        const world = window as unknown as {
          __feed: { store: { forEach: (fn: (q: Q) => void) => void; get: (id: string) => Q } };
          __globe: { project: (lon: number, lat: number) => { x: number; y: number } | null };
          __hitTest: (x: number, y: number) => string | null;
        };
        let invisibleHits = 0;
        world.__feed.store.forEach((q) => {
          const at = world.__globe.project(q.primary.lon, q.primary.lat);
          const hit = at ? world.__hitTest(at.x, at.y) : null;
          if (hit && world.__feed.store.get(hit).primary.time > Date.parse("2011-03-11T00:00:00Z"))
            invisibleHits++;
        });
        return invisibleHits;
      }),
    )
    .toBe(0);
  await page.getByRole("button", { name: "back to live", exact: true }).click();
  await expect.poll(drawn).toBeGreaterThan(0);
});

test("a lost graphics context restores the same scene and view @dev", async ({ page }) => {
  await installFeeds(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#v=explore&p=map&at=175,25,2&layers=earthquakes,fires");
  await waitForData(page);
  const canvas = page.locator("#globe-view canvas");
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { __globe?: { morph: () => number } }).__globe?.morph()),
    )
    .toBe(1);
  const before = await canvas.elementHandle();
  const lose = await canvas.evaluate((node) => {
    const context = (node as HTMLCanvasElement).getContext("webgl2")!;
    const extension = context.getExtension("WEBGL_lose_context");
    if (!extension) return false;
    extension.loseContext();
    return true;
  });
  expect(lose).toBe(true);
  await expect(page.getByText("The globe’s graphics were interrupted.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Try the globe again", exact: true }).click();
  await expect(page.getByText("The globe’s graphics were interrupted.", { exact: true })).toBeHidden();
  expect(await before!.evaluate((node) => node === document.querySelector("#globe-view canvas"))).toBe(true);
  expect(
    await page.evaluate(() =>
      (
        window as unknown as {
          __globe: { state: () => { lon: number; lat: number; zoom: number }; morph: () => number };
        }
      ).__globe.state(),
    ),
  ).toMatchObject({ lon: 175, lat: 25, zoom: 2 });
  const layers = page.getByRole("region", { name: "Map layers", exact: true });
  await expect(layers.getByRole("button", { name: "Wildfires", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(layers.getByRole("button", { name: "Floods", exact: true })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

test("a delayed linked earthquake cannot replace a manual selection", async ({ page }) => {
  await installFeeds(page, { empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const time = Date.now() - 60_000;
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/all_week\.geojson/, async (route) => {
    await held;
    await route.fulfill({
      json: {
        features: [
          {
            id: "us-late",
            geometry: { coordinates: [142, 39, 33] },
            properties: { mag: 5, place: "Delayed Japan report", time, type: "earthquake" },
          },
        ],
      },
    });
  });
  await page.route(/seismicportal\.eu.*[?&]start=/, (route) =>
    route.fulfill({
      json: {
        features: [
          {
            properties: {
              unid: "em-first",
              lon: -72,
              lat: -13,
              depth: 21,
              mag: 4.5,
              magtype: "mb",
              flynn_region: "Manual Peru report",
              time: new Date(time).toISOString(),
            },
          },
        ],
      },
    }),
  );
  await page.goto("/#v=explore&e=usgs:us-late");
  await openLayer(page);
  const recent = page.getByRole("region", { name: "Recent earthquakes" });
  const manual = recent.getByRole("button", { name: /Manual Peru report/ });
  const selected = () => new URLSearchParams(new URL(page.url()).hash.slice(1)).get("e");
  await expect(manual).toBeVisible();
  expect(selected()).toBe("usgs:us-late");
  await manual.click();
  await openFullReport(page);
  await expect.poll(selected).toBe("emsc:em-first");
  release();
  await expect(recent.getByRole("button", { name: /Delayed Japan report/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Manual Peru report/ })).toBeVisible();
});

test("refreshing while a shared archive loads keeps the date, reading and cursor", async ({ page }) => {
  await installFeeds(page, { empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const day = "2011-03-11";
  const time = Date.parse(`${day}T10:00:00Z`);
  const cursor = String(Date.parse(`${day}T14:00:00Z`) / 1000);
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  const archiveQuery = (url: URL) => url.searchParams.get("starttime")?.slice(0, 10) === day;
  await page.route(/fdsnws\/event\/1\/query/, async (route) => {
    const url = new URL(route.request().url());
    if (!archiveQuery(url)) return route.fallback();
    await held;
    const features =
      url.hostname === "earthquake.usgs.gov"
        ? [
            {
              id: "linked-archive-report",
              geometry: { coordinates: [142, 39, 33] },
              properties: { mag: 5, place: "Linked Archive Report", time, type: "earthquake" },
            },
          ]
        : [];
    await route.fulfill({ json: { features } }).catch(() => {});
  });
  const mark = "fire:EONET_F2";
  const event = "usgs:linked-archive-report";
  const readLink = () => {
    const params = new URLSearchParams(new URL(page.url()).hash.slice(1));
    return { d: params.get("d"), e: params.get("e"), k: params.get("k"), c: params.get("c") };
  };
  try {
    const started = page.waitForRequest((request) => archiveQuery(new URL(request.url())));
    await page.goto(`/#v=explore&d=${day}&e=${event}&k=${mark}&c=${cursor}`);
    await started;
    expect(readLink()).toEqual({ d: day, e: event, k: mark, c: cursor });
    const restarted = page.waitForRequest((request) => archiveQuery(new URL(request.url())));
    await page.reload();
    await restarted;
    expect(readLink()).toEqual({ d: day, e: event, k: mark, c: cursor });
  } finally {
    release();
  }
  await openLayer(page);
  await expect(page.getByText(`${day} UTC · Full day`, { exact: true })).toBeVisible();
  const report = page
    .getByRole("region", { name: "Recent earthquakes" })
    .getByRole("button", { name: /Linked Archive Report/ });
  await expect(report).toBeVisible();
  await expect(report).toHaveAttribute("aria-current", "true");
  expect(readLink()).toEqual({ d: day, e: event, k: mark, c: cursor });
});

test("resetting Explore cancels its initial archive request", async ({ page }) => {
  await installFeeds(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    // Keep the held requests pending until the user resets, even on a slow renderer.
    const deadline = AbortSignal.timeout.bind(AbortSignal);
    AbortSignal.timeout = (ms) => (ms === 12_000 ? new AbortController().signal : deadline(ms));
  });
  const day = "2011-03-11";
  const archiveQuery = (url: URL) => url.searchParams.get("starttime")?.slice(0, 10) === day;
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  let started = 0;
  let cancelled = 0;
  page.on("requestfailed", (request) => {
    if (archiveQuery(new URL(request.url()))) cancelled++;
  });
  await page.route(/fdsnws\/event\/1\/query/, async (route) => {
    if (!archiveQuery(new URL(route.request().url()))) return route.fallback();
    started++;
    await held;
    await route.fallback();
  });
  try {
    await page.goto(`/#v=explore&d=${day}&e=usgs:arc0`);
    await expect.poll(() => started).toBe(2);
    await openLayer(page);
    const archiveField = page.getByLabel("Open archive date", { exact: true });
    await expect(archiveField).toHaveValue(day);
    await page.getByRole("button", { name: "View options", exact: true }).click();
    expect(cancelled).toBe(0);
    await page.getByRole("button", { name: "Reset view & filters", exact: true }).click();
    await expect(archiveField).toHaveValue("");
    await expect.poll(() => cancelled).toBe(2);
  } finally {
    release();
  }
  await waitForData(page);
  const params = new URLSearchParams(new URL(page.url()).hash.slice(1));
  expect(params.has("d")).toBe(false);
  expect(params.has("e")).toBe(false);
  await expect(page.getByText(`${day} UTC · Full day`, { exact: true })).toBeHidden();
});

test("a fresh search excludes reports that aged out without a feed update", async ({ page }) => {
  const now = Date.now();
  await page.clock.setFixedTime(now);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page, {
    empty: true,
    usgs: [
      {
        id: "us-expiring",
        geometry: { coordinates: [142, 39, 33] },
        properties: { mag: 5, place: "Window Edge Test", time: now - 86_400_000 + 1_000, type: "earthquake" },
      },
    ],
  });
  await page.goto("/#v=explore&w=24");
  await openLayer(page);
  const list = page.getByRole("region", { name: "Recent earthquakes" });
  await expect(list.getByRole("button", { name: /Window Edge Test/ })).toBeVisible();
  await openEarthquakeTools(page);
  await page.getByRole("slider", { name: "Time in the window", exact: true }).press("ArrowLeft");
  const count = page.locator("[data-event-count]");
  await expect(count).toHaveText("1");
  await page.clock.setFixedTime(now + 2_000);
  await page.getByLabel("Find earthquake reports").fill("Window Edge Test");
  await expect(page.getByText(/No matching earthquake reports in this view/)).toBeVisible();
  await expect(count).toHaveText("0");
});

async function blockStartupGraphics(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...args: Parameters<typeof original>) {
      if (String(args[0]).startsWith("webgl")) return null;
      return original.apply(this, args);
    } as typeof original;
    (window as unknown as { restoreGraphics: () => void }).restoreGraphics = () => {
      HTMLCanvasElement.prototype.getContext = original;
    };
  });
}

async function retryGraphics(page: Page) {
  await page.evaluate(() => (window as unknown as { restoreGraphics: () => void }).restoreGraphics());
  await page.getByRole("button", { name: "Try the globe again", exact: true }).click();
  await expect(page.getByText("The globe could not start.", { exact: true })).toBeHidden();
}

test("WebGL failure leaves events usable and can recover", async ({ page }) => {
  await blockStartupGraphics(page);
  await installFeeds(page);
  await page.goto("/");
  await expect(page.getByText("The globe could not start.", { exact: true })).toBeVisible();
  await waitForData(page);
  await openLayer(page);
  const event = reportButtons(page).first();
  await expect(event).toBeVisible();
  await event.click();
  await openFullReport(page);
  await expect(page.getByRole("button", { name: "Copy link", exact: true })).toBeVisible();
  await retryGraphics(page);
  await expect(page.locator("canvas").first()).toBeVisible();
});

test("WebGL startup retry applies saved colors and loaded constellations @dev", async ({ page }) => {
  await installFeeds(page, { empty: true });
  await blockStartupGraphics(page);
  await page.addInitScript(() => {
    localStorage.setItem("meanwhile.user.ramp", "cividis");
    localStorage.setItem("meanwhile.user.figures", "1");
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const figureTable = page.waitForResponse((response) =>
    new URL(response.url()).pathname.endsWith("/figures.json"),
  );
  await page.goto("/#v=explore");
  await expect(page.getByText("The globe could not start.", { exact: true })).toBeVisible();
  await (await figureTable).finished();
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await retryGraphics(page);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const world = window as unknown as {
          __events?: {
            object: { material: { uniforms: { uRamp: { value: { image: { data: Uint8Array } } } } } };
          };
          __figuresVisible?: () => boolean;
        };
        const ramp = world.__events?.object.material.uniforms.uRamp.value.image.data;
        return { firstColor: ramp && [...ramp.slice(0, 3)], figures: world.__figuresVisible?.() };
      }),
    )
    .toEqual({ firstColor: [0, 34, 78], figures: true });
});

test("an archive response cannot undo returning to live", async ({ page }) => {
  await installFeeds(page);
  await page.goto("/");
  await waitForData(page);
  await openLayer(page);
  await page.getByLabel("Open archive date", { exact: true }).fill("2011-03-11");
  await page.getByRole("button", { name: "Open date", exact: true }).click();
  await expect(page.getByText("2011-03-11 UTC · Full day", { exact: true })).toBeVisible();
  await openEarthquakeTools(page);
  await page.getByRole("slider", { name: "Time in the window", exact: true }).press("Home");
  let release!: () => void;
  const barrier = new Promise<void>((resolve) => {
    release = resolve;
  });
  let arrived = 0;
  let released = 0;
  let aborted = 0;
  const nextDay = (url: string) => new URL(url).searchParams.get("starttime")?.startsWith("2011-03-10");
  page.on("requestfailed", (request) => {
    if (nextDay(request.url())) aborted += 1;
  });
  await page.route(/fdsnws\/event\/1\/query/, async (route) => {
    if (!nextDay(route.request().url())) return route.fallback();
    arrived += 1;
    await barrier;
    released += 1;
    await route.fallback();
  });
  await page.getByRole("button", { name: "‹ 2011-03-10", exact: true }).click();
  // Hold both agency requests until returning to live cancels the whole archive load.
  try {
    await expect.poll(() => arrived).toBe(2);
    const link = () => new URLSearchParams(new URL(page.url()).hash.slice(1));
    await expect.poll(() => link().get("d"), { timeout: 4_000 }).toBe("2011-03-10");
    expect(link().get("c")).toBeNull();
    await page.getByRole("button", { name: "back to live", exact: true }).click();
    await expect.poll(() => aborted).toBe(2);
  } finally {
    release();
  }
  await expect.poll(() => released).toBe(2);
  await waitForData(page);
  await expect(page.getByRole("button", { name: "back to live", exact: true })).toBeHidden();
  await expect(page.getByLabel("Open archive date", { exact: true })).toHaveValue("");
  await openEarthquakeTools(page);
  await expect(page.getByRole("slider", { name: "Time in the window", exact: true })).toHaveValue("1000");
  await expect(page.locator(".stamp").getByText("2011-03-11 UTC · Full day", { exact: true })).toBeHidden();
});

test("adjacent UTC archives count each report on its own day", async ({ page }) => {
  await installFeeds(page, { empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const midnight = Date.parse("2011-03-11T00:00:00Z");
  const features = ["Before UTC midnight", "At UTC midnight"].map((place, i) => ({
    id: `midnight-${i}`,
    geometry: { coordinates: [142, 39, 33] },
    properties: { mag: 5, place, time: midnight - 1 + i, type: "earthquake" },
  }));
  await page.route(
    (url) => url.pathname === "/fdsnws/event/1/query" && url.searchParams.has("starttime"),
    (route) =>
      route.fulfill({
        json: { features: new URL(route.request().url()).hostname === "earthquake.usgs.gov" ? features : [] },
      }),
  );
  await page.goto("/#v=explore&d=2011-03-10");
  await openLayer(page);
  const rail = page.getByRole("complementary", { name: "Map layers and recent activity" });
  const headline = rail.locator("[data-event-count]");
  const recent = rail.getByRole("region", { name: "Recent earthquakes" });
  await expect(page.getByText("2011-03-10 UTC · Full day", { exact: true })).toBeVisible();
  await expect(headline).toHaveText("1");
  await expect(recent.getByRole("button", { name: /Before UTC midnight/ })).toBeVisible();
  await expect(recent.getByRole("button", { name: /At UTC midnight/ })).toHaveCount(0);
  await expect(rail.getByText(/USGS · 1 reports/)).toBeVisible();

  await rail.getByRole("button", { name: "2011-03-11 ›", exact: true }).click();
  await expect(page.getByText("2011-03-11 UTC · Full day", { exact: true })).toBeVisible();
  await expect(headline).toHaveText("1");
  await expect(recent.getByRole("button", { name: /At UTC midnight/ })).toBeVisible();
  await expect(recent.getByRole("button", { name: /Before UTC midnight/ })).toHaveCount(0);
  await expect(rail.getByText(/USGS · 1 reports/)).toBeVisible();
});

test("the shared URL follows a held cursor and returning to live", async ({ page }) => {
  await installFeeds(page);
  await page.goto("/");
  await waitForData(page);
  await openLayer(page);
  await openEarthquakeTools(page);
  const cursor = page.getByRole("slider", { name: "Time in the window", exact: true });
  await cursor.press("Home");
  await expect.poll(() => new URLSearchParams(new URL(page.url()).hash.slice(1)).has("c")).toBe(true);
  await cursor.press("End");
  await expect.poll(() => new URLSearchParams(new URL(page.url()).hash.slice(1)).has("c")).toBe(false);
});

test("an unchanged USGS poll removes expired markers with one buffer update @dev", async ({ page }) => {
  const now = Date.UTC(2026, 0, 1);
  await page.clock.install({ time: now });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page, {
    empty: true,
    now,
    usgs: [
      {
        id: "us-window-edge",
        geometry: { coordinates: [142, 39, 33] },
        properties: { mag: 4, place: "Window edge", time: now - 86_400_000 + 30_000, type: "earthquake" },
      },
    ],
  });
  let release!: () => void;
  const hold = new Promise<void>((resolve) => (release = resolve));
  let pollStarted = false;
  await page.route(/all_hour\.geojson/, async (route) => {
    pollStarted = true;
    await hold;
    await route.fallback();
  });
  const geometry = () =>
    page.evaluate(() => {
      const world = window as unknown as {
        __events?: {
          object: {
            geometry: { drawRange: { count: number }; attributes: { position: { version: number } } };
          };
        };
        __feed?: { snapshot: () => { revision: number; checked: { usgs?: number } } };
      };
      const drawn = world.__events?.object.geometry;
      const snapshot = world.__feed?.snapshot();
      return {
        count: drawn?.drawRange.count ?? 0,
        version: drawn?.attributes.position.version ?? 0,
        revision: snapshot?.revision ?? 0,
        checked: snapshot?.checked.usgs ?? 0,
      };
    });
  try {
    await page.goto("/#v=explore&w=24&s=usgs&at=142,39,2.6&layers=earthquakes");
    await openLayer(page);
    const headline = page.locator("[data-event-count]");
    const row = page
      .getByRole("region", { name: "Recent earthquakes" })
      .getByRole("button", { name: /Window edge/ });
    await expect(headline).toHaveText("1");
    await expect(row).toBeVisible();
    await expect.poll(async () => (await geometry()).count).toBe(1);
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
    await page.clock.fastForward(60_000);
    await expect.poll(() => pollStarted).toBe(true);
    await page.clock.runFor(100);
    const previousVersion = (await geometry()).version;
    await page.getByRole("button", { name: "Map", exact: true }).click();
    await expect
      .poll(async () => {
        await page.clock.runFor(32);
        return (await geometry()).version;
      })
      .toBeGreaterThan(previousVersion);
    await page.clock.runFor(100);
    const before = await geometry();
    expect(before.count).toBe(1);
    await expect(headline).toHaveText("1");
    await expect(row).toBeVisible();

    release();
    await expect.poll(async () => (await geometry()).checked).toBeGreaterThan(before.checked);
    await page.clock.runFor(100);
    expect(await geometry()).toMatchObject({
      count: 0,
      version: before.version + 1,
      revision: before.revision,
    });
    await expect(headline).toHaveText("0");
    await expect(row).toHaveCount(0);
  } finally {
    release();
  }
});
