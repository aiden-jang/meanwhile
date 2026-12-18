import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`Explore and story readings share a panel surface at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await installFeeds(page, { presentation: "fresh" });
    await page.goto("/");
    const reading = page.locator(".observatory-sidebar:visible");
    await expect(reading).toHaveCSS("background-image", "none");

    await page.getByRole("button", { name: "Explore", exact: true }).click();
    const rail = page.locator("#chrome-rail");
    await expect(rail).toHaveCSS("background-image", /^linear-gradient\(/);
    const surface = await rail.evaluate((node) => getComputedStyle(node).backgroundImage);
    await rail.getByRole("button", { name: "Storm radar details", exact: true }).click();
    await expect(rail).toHaveCSS("background-image", surface);
    await rail.getByRole("tab", { name: "Stories", exact: true }).click();
    await expect(rail).toHaveCSS("background-image", surface);

    for (const [id, region] of [
      ["sky", "Tonight’s Sky"],
      ["float", "Float Dive"],
      ["tonga", "Tonga’s shockwave"],
      ["katrina", "Eye of the Storm"],
    ] as const) {
      await page.goto(`/#v=observe&story=${id}`);
      if (id === "sky") await expect(reading.locator("[data-tonight]")).toBeVisible();
      else await expect(page.getByRole("region", { name: region, exact: true })).toBeVisible();
      if (id === "tonga") {
        const recording = page.locator(".tonga-recording");
        await expect(recording.getByRole("slider", { name: "Replay time" })).toBeVisible();
        await expect(page.getByRole("button", { name: "Explore", exact: true })).toBeVisible();
        await recording.getByRole("button", { name: "Follow the wave" }).click();
        await expect(recording).toHaveCount(0);
      }
      await expect(reading).toHaveCSS("background-image", surface);
      await expect(reading.locator(".observatory-intro")).toHaveCSS("background-image", "none");
    }
  });
}

test("today’s feed discovery restores its disclosure and trigger after a story", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page);
  await page.goto("/");
  await page.getByRole("tab", { name: "Stories", exact: true }).click();
  const today = page.locator(".story-today");
  await today.locator("summary").click();
  const trigger = page.locator("#discovery-aurora");
  await expect(trigger).toBeEnabled();
  await trigger.click();
  await page.getByRole("button", { name: "Back to stories", exact: true }).click();
  await expect(today).toHaveAttribute("open", "");
  await expect(trigger).toBeFocused();
  await expect(trigger).toBeInViewport();
});

test("phone sheet offers three sizes without losing the globe or covering its controls @dev", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page);
  await page.goto("/#v=explore&at=15,25,1.5");
  const sheet = page.getByRole("separator", { name: "Sheet height", exact: true });
  await expect(sheet).toHaveCount(1);
  const canvas = await page.locator("#globe-view canvas").elementHandle();
  const header = (await page.locator("#chrome-head").boundingBox())!;
  expect((await canvas!.boundingBox())!.y).toBeCloseTo(header.y);
  expect((await page.locator("#globe-view").boundingBox())!.y).toBeCloseTo(header.y + header.height);
  const size = () => sheet.getAttribute("aria-valuenow");
  const defaultSize = "459";
  await expect(sheet).toHaveAttribute("aria-valuenow", defaultSize);
  const projection = page.getByRole("button", { name: "Map", exact: true });
  const sources = page.getByRole("button", { name: "Sources & legend", exact: true });
  await expect(projection).toBeInViewport();
  await expect(sources).toBeInViewport();
  const mapControl = (await projection.boundingBox())!;
  const sourceControl = (await sources.boundingBox())!;
  expect(mapControl.y).toBeCloseTo(sourceControl.y);
  expect((await sheet.boundingBox())!.y - mapControl.y - mapControl.height).toBeGreaterThanOrEqual(8);
  for (const control of [projection, sources]) {
    expect(
      await control.evaluate((element) => {
        const r = element.getBoundingClientRect();
        return element.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      }),
    ).toBe(true);
  }
  await page.getByRole("tab", { name: "Stories", exact: true }).click();
  await expect(sheet).toHaveAttribute("aria-valuenow", defaultSize);
  const stories = page.getByRole("tabpanel", { name: "Stories", exact: true });
  const firstRow = stories.locator(".catalogue-pick").first();
  await expect(firstRow).toBeInViewport({ ratio: 1 });
  const row = (await firstRow.boundingBox())!;
  expect(row.y + row.height).toBeLessThanOrEqual((await page.locator(".creator-credit").boundingBox())!.y);
  expect(
    Math.abs((await page.locator("#chrome-rail").boundingBox())!.y - Number(await size())),
  ).toBeLessThanOrEqual(1);
  await page.getByRole("tab", { name: "Layers", exact: true }).click();
  await expect(sheet).toHaveAttribute("aria-valuenow", defaultSize);
  await sheet.click();
  const collapsed = Number(await size());
  await sheet.press("Enter");
  const half = Number(await size());
  if (process.env["MEANWHILE_CAPTURE_UI"])
    await page.screenshot({ path: `${process.env["MEANWHILE_CAPTURE_UI"]}/sheet-390.png` });
  await sheet.press("Home");
  await expect(sheet).toBeFocused();
  await expect(sheet).toHaveCSS("outline-style", "none");
  await expect(sheet.locator("span").last()).toHaveCSS("outline-width", "2px");
  const expanded = Number(await size());
  expect(collapsed).toBeGreaterThan(half);
  expect(half).toBeGreaterThan(expanded);
  await expect(page.getByRole("tab", { name: "Layers", exact: true })).toBeInViewport();
  const legend = page.getByRole("region", { name: "Sources & legend", exact: true });
  await page.getByRole("button", { name: "Sources & legend", exact: true }).click();
  await expect(legend).toBeInViewport({ ratio: 1 });
  await expect(legend.getByRole("button", { name: "Close sources and legend" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(legend).toBeHidden();
  await expect(page.getByRole("button", { name: "Sources & legend", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Sources & legend", exact: true }).click();
  await page.getByRole("button", { name: "View options", exact: true }).click();
  await expect(legend).toBeHidden();
  await page.keyboard.press("Escape");
  await sheet.press("End");
  await expect(sheet).toHaveAttribute("aria-valuenow", String(collapsed));
  await sheet.press("Home");
  await expect(sheet).toHaveAttribute("aria-valuenow", String(expanded));
  const grip = (await sheet.boundingBox())!;
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(grip.x + grip.width / 2, half + 20, { steps: 8 });
  await page.mouse.up();
  await expect(sheet).toHaveAttribute("aria-valuenow", String(half));
  await page.getByRole("tab", { name: "Stories", exact: true }).click();
  await expect(sheet).toHaveAttribute("aria-valuenow", String(half));
  await page.getByRole("tab", { name: "Layers", exact: true }).click();
  await sheet.press("End");
  await page.setViewportSize({ width: 667, height: 375 });
  await expect(sheet).toHaveAttribute("aria-valuenow", String(Math.round(375 * 0.82) - 60));
  await sheet.press("Enter");
  await expect(page.getByRole("tab", { name: "Layers", exact: true })).toBeInViewport();
  if (process.env["MEANWHILE_CAPTURE_UI"])
    await page.screenshot({ path: `${process.env["MEANWHILE_CAPTURE_UI"]}/sheet-667.png` });
  expect(await canvas!.evaluate((node) => node === document.querySelector("#globe-view canvas"))).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await page.getByRole("button", { name: "View options", exact: true }).click();
  await page.getByText("Keyboard shortcuts", { exact: true }).filter({ visible: true }).click();
  await expect(page.locator(".view-keyboard-help .keyboard-controls")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Sources & legend", exact: true }).click();
  await expect(legend).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 812, height: 375 });
  await expect(legend).toBeInViewport({ ratio: 1 });
  await expect(legend.getByRole("heading", { name: "Legend", exact: true })).toBeVisible();
  await legend.getByRole("button", { name: "Close sources and legend", exact: true }).click();
});

test("keyboard shortcuts stay in View options without moving the world footer", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page, { radar: "default" });
  for (const view of [
    { width: 1440, height: 900, projection: "globe", action: "Orbit the globe" },
    { width: 812, height: 375, projection: "map", action: "Pan the map" },
  ]) {
    await page.setViewportSize(view);
    await page.goto(`/?projection=${view.projection}#v=explore&p=${view.projection}&at=15,25,1.5`);
    await expect(page.getByRole("separator", { name: "Sheet height", exact: true })).toBeHidden();
    const options = page.getByRole("button", { name: "View options", exact: true });
    const panel = page.getByRole("region", { name: "View options", exact: true });
    const sources = page.getByRole("button", { name: "Sources & legend", exact: true });
    const geometry = () => Promise.all([options.boundingBox(), sources.boundingBox()]);
    await expect(page.locator("#globe-view")).not.toContainText("Keyboard shortcuts");
    await expect(sources).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const before = await geometry();
    await options.click();
    const trigger = panel.getByText("Keyboard shortcuts", { exact: true });
    await trigger.click();
    await expect(panel.getByText(view.action, { exact: true })).toBeVisible();
    await expect(panel.getByText(view.action, { exact: true })).toBeInViewport();
    await expect.poll(geometry).toEqual(before);
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(options).toBeFocused();
    await expect.poll(geometry).toEqual(before);
  }
});

for (const width of [1440, 812, 390]) {
  test(`Explore separates layer visibility, inspection and stories at ${width}px @dev`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 812 ? 375 : 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await installFeeds(page);
    await page.goto("/#v=explore&at=15,25,1.5");
    const layers = page.getByRole("tabpanel", { name: "Layers", exact: true });
    await expect(layers).toBeVisible();
    await expect(layers.getByRole("button", { name: / details$/ })).toHaveCount(9);
    await expect(layers.getByRole("region", { name: "Weather & sky", exact: true })).toBeVisible();
    await expect(layers.getByRole("region", { name: "Reported events", exact: true })).toBeVisible();
    if (width === 1440)
      await expect(layers.getByRole("button", { name: "Volcanoes details", exact: true })).toBeInViewport();
    await expect
      .poll(() => page.evaluate(() => Boolean((window as unknown as { __globe?: unknown }).__globe)))
      .toBe(true);
    if (process.env["MEANWHILE_CAPTURE_UI"])
      await page.screenshot({ path: `${process.env["MEANWHILE_CAPTURE_UI"]}/layers-${width}.png` });
    await expect(page.getByRole("region", { name: "Earthquake activity" })).toBeHidden();
    const canvas = await page.locator("#globe-view canvas").elementHandle();
    const panelSurface = () =>
      page.locator("#chrome-rail").evaluate((element) => {
        const panel = getComputedStyle(element);
        const tabs = getComputedStyle(element.querySelector(".explorer-tabs")!);
        return [panel.backgroundImage, panel.borderColor, tabs.backgroundImage, tabs.marginBottom];
      });
    const layerSurface = await panelSurface();
    if (width >= 768) {
      const rail = (await page.locator("#chrome-rail").boundingBox())!;
      const globe = (await page.locator("#globe-view").boundingBox())!;
      const overlap = rail.x + rail.width - globe.x;
      if (width >= 900) {
        expect(overlap).toBeGreaterThan(rail.width / 2);
        expect(overlap).toBeLessThan(rail.width);
      } else expect(overlap).toBeLessThanOrEqual(0);
      expect(globe.width).toBeGreaterThan(300);
    }
    const camera = () =>
      page.evaluate(() => (window as unknown as { __globe: { state: () => unknown } }).__globe.state());
    const pose = await camera();
    const switches = layers.locator(".layer-row .layer-visibility");
    const switchPositions = () =>
      switches.evaluateAll((buttons) =>
        buttons.map((button) => [(button as HTMLElement).offsetTop, (button as HTMLElement).offsetLeft]),
      );
    await expect(page.getByRole("button", { name: /^Feed status,/ })).toHaveAccessibleName(
      /^Feed status, (All feeds available|7\/7 available)$/,
    );
    const before = await switchPositions();
    await layers.getByRole("button", { name: "Wildfires", exact: true }).click();
    await expect(layers.getByRole("button", { name: "Wildfires", exact: true })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(await switchPositions()).toEqual(before);
    await expect(layers.getByRole("button", { name: / details$/ })).toHaveCount(9);
    await layers.getByRole("button", { name: "Tropical cyclones details", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Tropical cyclones", exact: true })).toBeFocused();
    await expect(page.getByRole("region", { name: "Tropical cyclones reports" })).toBeVisible();
    await page.getByText("About this layer & sources", { exact: true }).click();
    await expect(page.getByText(/Reported tropical cyclone tracks, not rainfall radar/)).toBeVisible();
    await page.getByRole("button", { name: "Show only this layer", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Only tropical cyclones" })).toBeVisible();
    await page.getByRole("button", { name: "Restore layers", exact: true }).click();
    await page.getByRole("button", { name: "Back to layers", exact: true }).click();
    await expect(
      layers.getByRole("button", { name: "Tropical cyclones details", exact: true }),
    ).toBeFocused();
    await expect(layers.getByRole("button", { name: "Wildfires", exact: true })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await layers.getByRole("button", { name: "Earthquakes details", exact: true }).click();
    await expect(page.getByRole("region", { name: "Earthquake activity" })).toBeVisible();
    await page.getByRole("heading", { name: "Earthquakes", exact: true }).press("Escape");
    await expect(layers.getByRole("button", { name: "Earthquakes details", exact: true })).toBeFocused();
    await page.evaluate(() => document.fonts.ready);
    const tabs = page.getByRole("tablist", { name: "Explore panel" }).getByRole("tab");
    await expect(tabs).toHaveCount(2);
    const tabPositions = () =>
      tabs.evaluateAll((buttons) =>
        buttons.map((button) => {
          const { x, width } = button.getBoundingClientRect();
          return [x, width];
        }),
      );
    const layerTabs = await tabPositions();
    await page.getByRole("tab", { name: "Stories", exact: true }).click();
    expect(await tabPositions()).toEqual(layerTabs);
    expect(await panelSurface()).toEqual(layerSurface);
    const stories = page.getByRole("tabpanel", { name: "Stories", exact: true });
    const category = stories.getByRole("group", { name: "Story categories", exact: true });
    const allStories = category.getByRole("button", { name: "All topics", exact: true });
    const afterDark = category.getByRole("button", { name: "After Dark", exact: true });
    const search = stories.getByRole("searchbox", { name: "Find a story", exact: true });
    await expect(category).toBeInViewport({ ratio: 1 });
    await expect(category.getByRole("button")).toHaveText([
      "All topics",
      "Earth",
      "Below the Surface",
      "After Dark",
    ]);
    await page.locator("#chrome-rail").evaluate((rail) => rail.scrollTo({ top: 0 }));
    await page.evaluate(() => document.fonts.ready);
    const categoryBox = await category.boundingBox();
    const searchBox = await search.boundingBox();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    for (const name of ["Earth", "Below the Surface", "After Dark", "All topics"]) {
      const filter = category.getByRole("button", { name, exact: true });
      await filter.click();
      await expect(filter).toHaveAttribute("aria-pressed", "true");
      expect(await category.boundingBox()).toEqual(categoryBox);
      expect(await search.boundingBox()).toEqual(searchBox);
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator(".frame")).toHaveAttribute("data-presentation", "explore");
    await expect(stories.getByRole("region", { name: "Start here" }).locator(".catalogue-pick")).toHaveCount(
      3,
    );
    await expect(stories.getByRole("button", { name: "Preview Rupture Reveal", exact: true })).toBeVisible();
    if (width !== 812) {
      const firstRow = stories.locator(".catalogue-pick").first();
      await expect(firstRow).toBeInViewport({ ratio: 1 });
      const row = (await firstRow.boundingBox())!;
      const credit = (await page.locator(".creator-credit").boundingBox())!;
      expect(row.y + row.height).toBeLessThanOrEqual(credit.y);
      if (width === 1440)
        await expect(stories.getByRole("button", { name: "More stories", exact: true })).toBeInViewport({
          ratio: 1,
        });
    }
    if (process.env["MEANWHILE_CAPTURE_UI"])
      await page.screenshot({ path: `${process.env["MEANWHILE_CAPTURE_UI"]}/stories-${width}.png` });
    const saved = page.getByRole("button", { name: "Saved observations and recent visits" });
    await saved.click();
    const collection = page.getByRole("dialog", { name: "Saved observations" });
    await expect(collection).toBeVisible();
    await collection.getByRole("button", { name: "Close saved observations" }).click();
    await expect(saved).toBeFocused();
    await expect(allStories).toHaveAttribute("aria-pressed", "true");
    await afterDark.click();
    await expect(afterDark).toHaveAttribute("aria-pressed", "true");
    await expect(stories.getByRole("button", { name: /^(Follow the rover: )?Moonfall$/ })).toBeVisible();
    await allStories.click();
    await expect(stories.getByRole("button", { name: "Float Dive", exact: true })).toBeVisible();
    await afterDark.click();
    await expect(afterDark).toHaveAttribute("aria-pressed", "true");
    expect(await camera()).toEqual(pose);
    await search.fill("Vanishing Sea");
    await expect(stories.getByRole("region", { name: "Search results" })).toContainText(
      "No matches in After Dark",
    );
    await allStories.click();
    await expect(search).toHaveValue("Vanishing Sea");
    await expect(stories.getByRole("region", { name: "Search results" })).toContainText("1 match");
    const story = stories.getByRole("region", { name: "Search results" }).getByRole("button").first();
    const trigger = await story.getAttribute("id");
    await story.click();
    const panel = page.getByRole("region", { name: "Vanishing Sea", exact: true });
    await expect(panel.getByRole("slider")).toBeVisible();
    await page.getByRole("button", { name: "Back to stories", exact: true }).click();
    await expect(search).toHaveValue("Vanishing Sea");
    await expect(page.locator(`#${trigger}`)).toBeFocused();
    await expect(allStories).toHaveAttribute("aria-pressed", "true");
    await expect.poll(camera).toEqual(pose);
    expect(
      await canvas!.evaluate((element) => element === document.querySelector("#globe-view canvas")),
    ).toBe(true);
    await search.fill("");
    await page.getByRole("tab", { name: "Layers", exact: true }).click();
    await expect(layers.getByRole("button", { name: "Wildfires", exact: true })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    const aurora = page.getByRole("button", { name: "Aurora forecast details", exact: true });
    const coverage = "NOAA probability forecast · polar regions";
    await expect(
      layers.locator(".layer-row").filter({ has: aurora }).getByText(coverage, { exact: true }),
    ).toBeVisible();
    await expect(aurora).toHaveAccessibleDescription(coverage);
    expect((await new AxeBuilder({ page }).include("#chrome-rail").analyze()).violations).toEqual([]);
  });
}

for (const title of ["Lights Return", "Shadow Chase"]) {
  test(`${title} returns to its Explore search with an accurate label @dev`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await installFeeds(page);
    await page.goto("/#v=explore");
    await page.getByRole("tab", { name: "Stories", exact: true }).click();
    const search = page.getByRole("searchbox", { name: "Find a story", exact: true });
    await search.fill(title);
    const trigger = page.getByRole("region", { name: "Search results" }).getByRole("button").first();
    await expect(trigger).toBeEnabled();
    await trigger.click();
    const panel = page.getByRole("region", { name: title, exact: true });
    await panel.getByRole("button", { name: "Back to stories", exact: true }).click();
    await expect(search).toHaveValue(title);
    await expect(trigger).toBeFocused();
    await search.fill("");
    await expect(page.getByRole("button", { name: "Float Dive", exact: true })).toHaveAccessibleDescription(
      "Trace temperature and salinity as the float rises.",
    );
    await expect(page.getByRole("button", { name: "Storm Radar", exact: true })).toHaveCount(0);
    expect((await new AxeBuilder({ page }).include("#chrome-rail").analyze()).violations).toEqual([]);
  });
}

test("panel arrivals work in both directions and settle without replacing the canvas @dev", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page);
  await page.addInitScript(() => {
    const arrivals: string[] = [];
    Object.assign(window, { panelArrivals: arrivals });
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      if (this.id === "explorer-layers" || this.id === "explorer-stories") arrivals.push(this.id);
      return animate.call(this, frames, options);
    };
  });
  await page.goto("/#v=explore&at=15,25,1");
  const canvas = await page.locator("#globe-view canvas").elementHandle();
  await expect(page.getByRole("button", { name: "Volcanoes details", exact: true })).toBeVisible();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const arrivals = () =>
    page.evaluate(() => (window as unknown as { panelArrivals: string[] }).panelArrivals);
  await page.getByRole("tab", { name: "Stories", exact: true }).click();
  await expect.poll(arrivals).toEqual(["explorer-stories"]);
  await page.getByRole("tab", { name: "Layers", exact: true }).click();
  await expect.poll(arrivals).toEqual(["explorer-stories", "explorer-layers"]);
  await expect
    .poll(() => page.locator("#explorer-layers").evaluate((node) => node.getAnimations().length))
    .toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const stories = page.getByRole("tab", { name: "Stories", exact: true });
  const layers = page.getByRole("tab", { name: "Layers", exact: true });
  await stories.click();
  await expect(page.getByRole("tabpanel", { name: "Stories", exact: true })).toBeVisible();
  expect(await arrivals()).toEqual(["explorer-stories", "explorer-layers"]);
  expect(await canvas!.evaluate((node) => node === document.querySelector("#globe-view canvas"))).toBe(true);
  expect(await stories.evaluate((tab) => tab.matches(":focus-visible"))).toBe(false);
  await stories.press("ArrowLeft");
  await expect(layers).toBeFocused();
  await layers.press("ArrowRight");
  await expect(stories).toBeFocused();
  expect(await stories.evaluate((tab) => getComputedStyle(tab, "::before").borderTopWidth)).toBe("2px");

  const rail = page.locator("#chrome-rail");
  await page.getByRole("button", { name: "More stories", exact: true }).click();
  await rail.evaluate((node) => node.scrollTo({ top: 160 }));
  await expect(rail).toHaveAttribute("data-scrolled", "");
  await rail.evaluate((node) => node.scrollTo({ top: 0 }));
  await expect(rail).not.toHaveAttribute("data-scrolled");
});

test("clearing search and dismissing a transient location preview keep keyboard focus @dev", async ({
  page,
}) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "All stories", exact: true }).click();
  const search = page.getByRole("searchbox", { name: "Find a story", exact: true });
  await expect(search).toBeFocused();
  await search.fill("Tonga");
  const result = page.locator("#search-story-tonga");
  await expect(result).toBeEnabled();
  await result.focus();
  await expect(result).toBeFocused();
  const dismiss = page.getByRole("button", { name: "Dismiss location preview", exact: true });
  await dismiss.press("Enter");
  await expect(result).toBeFocused();
  await expect(dismiss).toHaveCount(0);
  await page.getByRole("button", { name: "Clear search", exact: true }).press("Enter");
  await expect(search).toHaveValue("");
  await expect(search).toBeFocused();
});
