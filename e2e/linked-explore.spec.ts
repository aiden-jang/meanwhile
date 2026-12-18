import { expect, test, type Locator, type Page } from "@playwright/test";
import { installFeeds } from "./feeds";

const world = (page: Page) => page.locator("#globe-view");
const context = (page: Page) => page.getByRole("region", { name: /^From / });
const pose = (page: Page) => page.evaluate(() => new URLSearchParams(location.hash.slice(1)).get("at"));

async function scrubScene(page: Page, surface: Locator, depth: Locator, drag: boolean) {
  await expect(depth).toHaveValue("0");
  const box = (await surface.boundingBox())!;
  const x = box.x + box.width * 0.62;
  const y = box.y + box.height * 0.42;
  expect(await surface.evaluate((el, p) => el === document.elementFromPoint(p.x, p.y), { x, y })).toBe(true);
  const move = async (distance: number) => {
    await page.mouse.move(x, y);
    if (drag) {
      await page.mouse.down();
      await page.mouse.move(x, y + distance, { steps: 6 });
      await page.mouse.up();
    } else await page.mouse.wheel(0, distance);
  };
  await move(112);
  await expect.poll(async () => Number(await depth.inputValue())).toBeGreaterThan(0);
  const held = Number(await depth.inputValue());
  await move(-56);
  await expect.poll(async () => Number(await depth.inputValue())).toBeLessThan(held);
}

test.beforeEach(async ({ page }) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.addInitScript(() => localStorage.setItem("meanwhile.user.landingRotation", "0"));
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("Hawaiʻi story markers return to the same view and recover focus", async ({ page, isMobile }) => {
  const projection = isMobile ? "map" : "globe";
  const at = isMobile ? "-155.7,19.73,6.2" : "-155.03,19.52,1.88";
  await page.addInitScript(() => localStorage.setItem("meanwhile.user.railOpen", "0"));
  await page.goto(`/#v=explore&p=${projection}&at=${at}&layers=earthquakes,volcanoes`);
  const canvas = await world(page).locator("canvas[data-engine]").elementHandle();
  const origin = () =>
    page.evaluate(() => {
      const params = new URLSearchParams(location.hash.slice(1));
      return [params.get("at"), params.get("p"), params.get("layers")];
    });
  for (const id of ["world-kilauea", "world-aloha"]) {
    const marker = page.locator("#" + id);
    await expect(marker).toBeVisible();
    if (isMobile) await marker.tap();
    else await marker.click();
    if (id === "world-kilauea") {
      const story = page.getByRole("region", { name: "Kīlauea", exact: true });
      await expect(story.getByRole("slider", { name: "Follow the mapped lava" })).toBeVisible();
      await story.getByRole("button", { name: "Back to Explore", exact: true }).click();
    } else {
      const descent = page.getByRole("dialog", { name: "Through the Pacific" });
      await expect(descent.getByRole("slider", { name: "Descent position" })).toHaveValue("0");
      await expect(marker).toBeHidden();
      await descent.getByRole("button", { name: "Back", exact: true }).click();
    }
    await expect.poll(origin).toEqual([at, projection, "earthquakes,volcanoes"]);
    await expect(marker).toBeFocused();
    expect(
      await canvas!.evaluate((el) => el === document.querySelector("#globe-view canvas[data-engine]")),
    ).toBe(true);
  }
});

test("ALOHA carries a recorded profile into Explore and returns to the exact sample", async ({
  page,
  isMobile,
}) => {
  await page.goto("/#v=observe&at=-121,41,1.17");
  const launch = page.getByRole("button", { name: "Through the Pacific", exact: true });
  const canvas = await world(page).locator("canvas").elementHandle();
  await launch.click();
  const descent = page.getByRole("dialog", { name: "Through the Pacific" });
  const depth = descent.getByRole("slider", { name: "Descent position" });
  await scrubScene(page, descent.locator(".pacific-gesture"), depth, isMobile);
  await depth.press("End");
  await depth.press("ArrowLeft");
  await descent.getByRole("button", { name: /Recorded profile/ }).click();
  const profile = descent.getByRole("region", { name: "Station ALOHA" });
  const surface = profile.getByRole("button", { name: "Surface at Station ALOHA" });
  await expect(surface).toBeInViewport({ ratio: 1 });
  await expect(profile).toContainText("1.52 °C");
  await profile.getByRole("button", { name: "Save view", exact: true }).click();
  await expect(profile.getByRole("button", { name: "Update saved view" })).toBeVisible();
  await surface.click();

  const origin = context(page);
  await expect(page.getByRole("heading", { name: "Station ALOHA", exact: true })).toBeVisible();
  await expect(origin.locator("time")).toHaveAttribute("datetime", "2024-12-19T00:00:00.000Z");
  await expect(origin).toContainText("1.52 °C");
  await expect.poll(() => pose(page)).toBe("-158,22.75,1.85");
  await expect(page.locator(".place-reticle-label")).toHaveText("Station ALOHA");
  await origin.getByRole("button", { name: "Surface wind" }).click();
  await expect(page.getByRole("heading", { name: "Surface wind", exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem("meanwhile.user.mapLayers") ?? "{}").wind),
  ).not.toBe(true);
  const scene = world(page).locator(".globe-scene");
  const extent = (await scene.boundingBox())!.height;
  await origin.getByRole("button", { name: "Related stories" }).click();
  const related = page.getByRole("region", { name: "Related to Station ALOHA" });
  await expect(related.getByRole("button", { name: "Float Dive", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Float Dive", exact: true })).toHaveCount(1);
  await expect(page.locator(".place-reticle-label")).toBeVisible();
  expect((await scene.boundingBox())!.height).toBeCloseTo(extent, 0);
  await related.getByRole("button", { name: "All stories", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Start here", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Back to Through the Pacific" }).click();
  await expect(depth).toHaveValue("999");
  await expect(profile).toContainText("1.52 °C");
  await expect(surface).toBeFocused();
  await descent.getByRole("button", { name: "Back", exact: true }).click();
  await expect(launch).toBeFocused();
  await expect.poll(() => pose(page)).toBe("-121,41,1.17");

  await page.getByRole("button", { name: "Saved observations and recent visits" }).click();
  const saved = page.getByRole("dialog", { name: "Saved" });
  const entry = saved.locator("#saved-entry-pacific");
  await expect(saved).toContainText("1.52 °C");
  await entry.click();
  await expect(depth).toHaveValue("999");
  await descent.getByRole("button", { name: "Back", exact: true }).click();
  await expect(entry).toBeFocused();
  expect(await canvas!.evaluate((node) => node === document.querySelector("#globe-view canvas"))).toBe(true);
});

test("the deepest Pacific sample surfaces directly and restores the keyboard action", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Through the Pacific", exact: true }).click();
  const descent = page.getByRole("dialog", { name: "Through the Pacific" });
  const depth = descent.getByRole("slider", { name: "Descent position" });
  await depth.press("End");
  const surface = descent.getByRole("button", { name: "Surface at Station ALOHA", exact: true });
  const profile = descent.getByRole("region", { name: "Station ALOHA" });
  await expect(profile).toBeHidden();
  await surface.press("Enter");
  const reading = context(page);
  await expect(reading).toContainText("1.52 °C · 4,720 m");
  await expect(reading.locator("time")).toHaveAttribute("datetime", "2024-12-19T00:00:00.000Z");
  await page.getByRole("button", { name: "Back to Through the Pacific" }).click();
  await expect(depth).toHaveValue("1000");
  await expect(profile).toBeHidden();
  await expect(surface).toBeFocused();
});

test("the Pacific depth stops move the instrument and the reading without losing the section", async ({
  page,
}) => {
  await page.goto("/#v=observe&story=pacific&choice=754&chapter=descent");
  const story = page.getByRole("dialog", { name: "Through the Pacific" });
  const button = (name: string) => story.getByRole("button", { name, exact: true });
  const slider = story.getByRole("slider", { name: "Descent position" });
  const instrument = story.getByRole("img", { name: /sampling instrument/ });
  await expect(button("Dive")).toHaveAttribute("aria-pressed", "true");
  await button("1 km").click();
  await expect(slider).toHaveValue("655");
  await expect(instrument).toBeInViewport({ ratio: 1 });
  const shallow = (await instrument.boundingBox())!;
  await button("4 km").click();
  await expect(slider).toHaveValue("943");
  await expect.poll(async () => (await instrument.boundingBox())!.y).toBeGreaterThan(shallow.y);
  await button("Map").click();
  await expect(instrument).toBeHidden();
  await expect(slider).toHaveValue("943");
  await button("Dive").click();
  await button("Recorded profile").click();
  const sheet = story.getByRole("region", { name: "Station ALOHA" });
  await expect(sheet).toContainText("4,050 dbar");
  const graph = (await sheet.getByRole("img").boundingBox())!;
  const pressure = (await sheet.getByText("Pressure · dbar").boundingBox())!;
  expect(graph.y + graph.height).toBeLessThanOrEqual(pressure.y);
  await button("2 km").click();
  await expect(slider).toHaveValue("764");
  await expect(sheet).toContainText("2,050 dbar");
  await expect(sheet.getByRole("img")).toHaveAccessibleName(/2.13 °C at 2,050 decibars/);
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(button("Recorded profile")).toBeFocused();
  await expect(slider).toHaveValue("764");
});

test("the Pacific cast stays registered to Station ALOHA across projections and browser history", async ({
  page,
}) => {
  await page.goto("/#v=observe&at=60,-23,1.32");
  const launch = page.getByRole("button", { name: "Through the Pacific", exact: true });
  await launch.click();
  const story = page.getByRole("dialog", { name: "Through the Pacific" });
  const slider = story.getByRole("slider");
  const pin = story.locator("[data-station] circle").first();
  const instrument = story.locator("[data-package] image");
  const projection = story.getByRole("group", { name: "Pacific projection" });
  const height = async () => (await instrument.boundingBox())!.y;
  await story.getByRole("button", { name: "Waterline", exact: true }).click();
  await expect(pin).toBeInViewport({ ratio: 1 });
  await expect(story.locator("[data-station] text")).toBeInViewport({ ratio: 1 });
  const surface = await height();
  await story.getByRole("button", { name: "Deep ocean", exact: true }).click();
  await expect.poll(height).toBeGreaterThan(surface + 15);
  const original = (await pin.boundingBox())!;
  await projection.getByRole("button", { name: "Map" }).click();
  await expect(world(page)).toHaveAttribute("aria-label", "Map");
  await expect(slider).toHaveValue("754");
  expect((await projection.boundingBox())!.height).toBeLessThan(62);
  await expect(story.locator("[data-island] text")).toBeInViewport({ ratio: 1 });
  await expect
    .poll(async () => {
      const mapPin = (await pin.boundingBox())!;
      return Math.hypot(original.x - mapPin.x, original.y - mapPin.y);
    })
    .toBeLessThan(2);
  await slider.press("ArrowLeft");
  await expect(slider).toHaveValue("753");
  await story.getByRole("button", { name: "Back", exact: true }).click();
  await expect(launch).toBeFocused();
  await expect(world(page)).toHaveAttribute("aria-label", "Globe");
  await expect.poll(() => pose(page)).toBe("60,-23,1.32");
  await page.goForward();
  await expect(slider).toHaveValue("753");
  await expect(world(page)).toHaveAttribute("aria-label", "Map");
  await expect(pin).toBeInViewport({ ratio: 1 });
  await projection.getByRole("button", { name: "Globe" }).click();
  await expect(story.locator(".pacific-section")).toHaveAttribute("data-located", "");
  await expect(story.locator("[data-island] text")).toBeVisible();
});

test("Honolulu separates the recorded pressure from Explore and restores the minute and map", async ({
  page,
}) => {
  await page.goto("/#v=explore&p=map&at=-156,-4,1.33&layers=earthquakes");
  const marker = world(page).getByRole("button", { name: "Follow Tonga’s shockwave" });
  await marker.click();
  const passage = page.getByRole("region", { name: "Tonga to Honolulu" });
  const time = passage.getByRole("slider");
  await time.press("End");
  await time.press("ArrowLeft");
  await expect(passage.locator(".passage-clock")).toHaveText("09:53 UTC");
  const explore = passage.getByRole("button", { name: "Explore Honolulu" });
  await explore.click();
  await expect(page.getByRole("heading", { name: "Honolulu", exact: true })).toBeVisible();
  const origin = context(page);
  await expect(origin.locator("time")).toHaveAttribute("datetime", "2022-01-15T09:53:00.000Z");
  await expect(origin).toContainText("Recorded station pressure");
  await expect(world(page)).toHaveAttribute("aria-label", "Map");
  await page.getByRole("button", { name: "Back to Tonga’s shockwave" }).click();
  await expect(time).toHaveValue("593");
  await expect(world(page)).toHaveAttribute("aria-label", "Map");
  await expect(explore).toBeFocused();
  await passage.getByRole("button", { name: "Back", exact: true }).click();
  await expect(marker).toBeFocused();
  await expect.poll(() => pose(page)).toBe("-156,-4,1.33");
});

test("Fiji carries the held earthquake to Layers and returns to its depth after switching projections", async ({
  page,
  isMobile,
}) => {
  await page.goto("/#v=observe&at=155,-14,1");
  const launch = page.getByRole("button", { name: "Below the Surface Quake depths", exact: true });
  await launch.click();
  const fiji = page.getByRole("region", { name: "Beneath Fiji" });
  const depth = fiji.getByRole("slider");
  await scrubScene(page, world(page).locator("canvas[data-engine]"), depth, isMobile);
  await depth.press("End");
  const explore = fiji.getByRole("button", { name: "Explore nearby earthquakes" });
  await expect(explore).toBeInViewport({ ratio: 1 });
  await explore.click();
  const origin = context(page);
  await expect(origin).toContainText("670.8 km deep");
  await expect(page.locator("#cutaway-nearby-title")).toBeVisible();
  await expect(page.locator(".place-reticle-label")).toHaveText("Fiji region");
  await expect.poll(async () => (await pose(page))?.split(",").slice(0, 2).join(",")).toBe("179.35,-18.47");
  await expect(world(page)).toHaveAttribute("aria-label", "Globe");
  await page.getByRole("button", { name: "Map", exact: true }).click();
  await expect(world(page)).toHaveAttribute("aria-label", "Map");
  await page.getByRole("button", { name: "Back to Fiji" }).click();
  await expect(depth).toHaveValue("670.8");
  await expect(world(page)).toHaveAttribute("aria-label", "Globe");
  await expect(explore).toBeFocused();
  await fiji.getByRole("button", { name: "Back to previous view" }).click();
  await expect(launch).toBeFocused();
  await expect.poll(() => pose(page)).toBe("155,-14,1");
});

test("shared Pacific and Fiji readings reopen at their exact depths", async ({ page }) => {
  await page.goto("/#v=observe&story=pacific&choice=999&chapter=profile&p=map");
  const descent = page.getByRole("dialog", { name: "Through the Pacific" });
  await expect(descent.getByRole("slider")).toHaveValue("999");
  await expect(descent.getByRole("region", { name: "Station ALOHA" })).toBeVisible();
  await expect(world(page)).toHaveAttribute("aria-label", "Map");

  await page.goto("/#v=observe&scene=depth&depthEvent=us2000h9e2&descent=670.8&p=map");
  const fiji = page.getByRole("region", { name: "Beneath Fiji" });
  await expect(fiji.getByRole("slider")).toHaveValue("670.8");
  await expect(world(page)).toHaveAttribute("aria-label", "Map");
  await fiji.getByRole("button", { name: "Back to previous view" }).click();
  await expect(page.getByRole("button", { name: "Through the Pacific", exact: true })).toBeVisible();
});

test.describe("the Pacific reading on a short viewport", () => {
  test.use({ viewport: { width: 390, height: 420 }, isMobile: false });

  test("scrolling the cast keeps the held depth", async ({ page }) => {
    await page.goto("/#v=observe&story=pacific&choice=917&chapter=profile");
    const descent = page.getByRole("dialog", { name: "Through the Pacific" });
    const profile = descent.getByRole("region", { name: "Station ALOHA" });
    await expect(profile).toBeVisible();
    const top = await profile.evaluate((el) => el.scrollTop);
    const box = (await profile.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 160);
    await expect.poll(() => profile.evaluate((el) => el.scrollTop)).toBeGreaterThan(top);
    await expect(descent.getByRole("slider")).toHaveValue("917");
  });
});

test("Find offers Station ALOHA as a place and a story and returns to either result", async ({ page }) => {
  await page.goto("/#v=observe&at=-121,41,1.17");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  const find = page.getByRole("dialog", { name: "Find", exact: true });
  const search = find.getByRole("searchbox");
  await search.fill("Station ALOHA");
  const place = find.locator('[data-find-result="place:Station ALOHA"]');
  const story = find.locator('[data-find-result="story:pacific"]');
  await expect(place).toBeVisible();
  await expect(story).toBeVisible();
  await place.click();
  await expect(page.getByRole("heading", { name: "Around Station ALOHA", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Back to Find", exact: true }).click();
  await expect(search).toHaveValue("Station ALOHA");
  await expect(place).toBeFocused();
  await story.click();
  const descent = page.getByRole("dialog", { name: "Through the Pacific" });
  await expect(descent.getByRole("slider")).toHaveValue("0");
  await descent.getByRole("button", { name: "Back", exact: true }).click();
  await expect(search).toHaveValue("Station ALOHA");
  await expect(story).toBeFocused();
  await expect.poll(() => pose(page)).toBe("-121,41,1.17");
});
