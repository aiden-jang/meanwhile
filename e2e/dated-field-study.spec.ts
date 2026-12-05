import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

const readings = [
  {
    query: "Pangaea",
    story: "Deep Time",
    gesture: "Drag Rio de Janeiro along its plate path",
    opening: "230",
    after: "220",
    key: "ArrowLeft",
  },
  {
    query: "Moon transit",
    story: "Million-Mile View",
    gesture: "Browse camera photographs",
    opening: "8",
    after: "9",
    key: "ArrowRight",
  },
  {
    query: "California storm",
    story: "Rainbelt",
    gesture: "Drag through California storm scans",
    opening: "0",
    after: "1",
    key: "ArrowDown",
  },
];

for (const { query, story, gesture, opening, after, key } of readings) {
  test("a dated field entry keeps the reading and restores Find in " + story, async ({ page, isMobile }) => {
    await installFeeds(page, { presentation: "fresh", empty: true });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const origin = isMobile ? "map" : "globe";
    await page.goto("/#v=explore&p=" + origin + "&at=-124.85,37.9,2.84&layers=earthquakes");
    const world = page.locator("#globe-view");
    const canvas = world.locator("canvas[data-engine]");
    const initial = await canvas.elementHandle();
    await page.getByRole("button", { name: "Find", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Find", exact: true });
    const input = dialog.getByRole("searchbox");
    await input.fill(query);
    const result = dialog.getByRole("button", { name: story, exact: true });
    await result.focus();
    const top = await dialog.evaluate((el) => el.scrollTop);
    await result.click();
    const reader = page.getByRole("region", { name: story, exact: true });
    const slider = reader.getByRole("slider", { name: gesture, exact: true });
    await expect(slider).toHaveAttribute("aria-valuenow", opening);
    await slider.press(key);
    await expect(slider).toHaveAttribute("aria-valuenow", after);
    const next = isMobile ? "Globe" : "Map";
    await reader.getByRole("button", { name: next, exact: true }).click();
    await expect(world).toHaveAttribute("aria-label", next);
    await expect(slider).toHaveAttribute("aria-valuenow", after);
    const sidebar = reader.locator("#observatory-intro");
    await slider.focus();
    const beforeLast = await sidebar.evaluate((el) => el.scrollTop);
    await slider.press("End");
    await expect(reader.locator(".related-stories")).toHaveAttribute("open", "");
    await expect.poll(() => sidebar.evaluate((el) => el.scrollTop)).toBe(beforeLast);
    await page.goBack();
    await expect(input).toHaveValue(query);
    await expect(result).toBeFocused();
    await expect.poll(() => dialog.evaluate((el) => el.scrollTop)).toBe(top);
    await dialog.getByRole("button", { name: "Close Find" }).click();
    await expect(world).toHaveAttribute("aria-label", isMobile ? "Map" : "Globe");
    const hash = () => new URLSearchParams(new URL(page.url()).hash.slice(1));
    await expect.poll(() => hash().get("at")).toBe("-124.85,37.9,2.84");
    expect(hash().get("layers")).toBe("earthquakes");
    expect(await canvas.evaluate((el, first) => el === first, initial)).toBe(true);
  });
}

test("Rainbelt leaves the city pin and the 04:30 reading clear on a short phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#v=explore&p=globe&at=-124.85,37.9,2.84&layers=earthquakes");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  const find = page.getByRole("dialog", { name: "Find", exact: true });
  await find.getByRole("searchbox").fill("California storm");
  await find.getByRole("button", { name: "Rainbelt", exact: true }).click();
  const reader = page.getByRole("region", { name: "Rainbelt", exact: true });
  const scans = reader.getByRole("slider", { name: "Drag through California storm scans" });
  await expect(scans).toHaveAttribute("aria-valuenow", "0");
  for (let i = 0; i < 9; i++) await scans.press("ArrowDown");
  for (const projection of ["Globe", "Map"]) {
    if (projection === "Map") await reader.getByRole("button", { name: "Map", exact: true }).click();
    await expect(page.locator("#globe-view")).toHaveAttribute("aria-label", projection);
    await expect(scans).toHaveAttribute("aria-valuetext", "04:30 UTC");
    const scene = reader.locator(".rain-coast-scene");
    await expect(scene.locator(".rain-cell-ring")).toBeVisible();
    await expect
      .poll(() =>
        scene.evaluate((svg) => {
          const box = (selector: string) => svg.querySelector(selector)!.getBoundingClientRect();
          const strip = box(".rain-strip-matte");
          return [".rain-cell-ring", ".rain-city-name", ".rain-cell-rate"].every((selector) => {
            const reading = box(selector);
            return (
              strip.right + 4 <= reading.left ||
              strip.left >= reading.right + 4 ||
              strip.bottom + 4 <= reading.top ||
              strip.top >= reading.bottom + 4
            );
          });
        }),
      )
      .toBe(true);
  }
});

for (const sample of [
  {
    story: "Rainbelt",
    hash: "story=rain&choice=california-2023&t=1672876800000",
    image: "0030",
    stage: "Drag through California storm scans",
    transport: "Satellite estimate time",
    from: "0",
    to: "1",
    reading: ["≈ 4.7–5.0 mm/h", "≈ 8.9–9.4 mm/h"],
    date: ["00:00 UTC", "00:30 UTC"],
    retry: "Retry satellite frame",
  },
  {
    story: "Deep Time",
    hash: "story=deep&choice=Rio+de+Janeiro&t=22",
    image: "230",
    stage: "Drag Rio de Janeiro along its plate path",
    transport: "Reconstruction age",
    from: "220",
    to: "230",
    reading: ["-44.8°, -22.7°", "-47.5°, -22.7°"],
    date: ["220 million years ago", "230 million years ago"],
    retry: "Retry reconstruction",
  },
]) {
  test(
    sample.story + " keeps its visible reading while a frame loads, fails and retries",
    async ({ page }) => {
      await installFeeds(page, { presentation: "fresh", empty: true });
      await page.emulateMedia({ reducedMotion: "reduce" });
      let fail = true;
      let release!: () => void;
      const pending = new Promise<void>((resolve) => (release = resolve));
      await page.route(new RegExp("/" + sample.image + "(?:-[\\w-]+)?\\.webp(?:\\?.*)?$"), async (route) => {
        if (route.request().resourceType() !== "image" || !fail) return route.continue();
        await pending;
        await route.abort();
      });
      await page.goto("/#v=observe&p=map&" + sample.hash, { waitUntil: "domcontentloaded" });
      const reader = page.getByRole("region", { name: sample.story, exact: true });
      const stage = reader.getByRole("slider", { name: sample.stage, exact: true });
      const transport = reader.getByRole("slider", { name: sample.transport, exact: true });
      const measurement = reader.locator(".observation-values dd").first();
      const displayedTime = reader.locator(".observation-transport");
      try {
        await expect(stage).toHaveAttribute("aria-valuenow", sample.from);
        await transport.press("ArrowRight");
        await expect(transport).toHaveAttribute("aria-valuetext", new RegExp(sample.date[1]!));
        await expect(reader.getByRole("status").filter({ hasText: "Loading" })).toContainText(
          "Still showing",
        );
        await expect(stage).toHaveAttribute("aria-valuenow", sample.from);
        await expect(displayedTime).toContainText(sample.date[0]!);
        await expect(measurement).toHaveText(sample.reading[0]!);
      } finally {
        release();
      }
      const retry = reader.getByRole("button", { name: sample.retry });
      await expect(retry).toBeVisible();
      const note = reader.getByRole("status").filter({ hasText: "Couldn’t load the image" });
      await expect(note).toContainText(sample.date[1]!);
      await expect(note).toContainText(sample.date[0]!);
      await expect(stage).toHaveAttribute("aria-valuenow", sample.from);
      await expect(measurement).toHaveText(sample.reading[0]!);
      fail = false;
      await retry.click();
      await expect(stage).toHaveAttribute("aria-valuenow", sample.to);
      await expect(displayedTime).toContainText(sample.date[1]!);
      await expect(measurement).toHaveText(sample.reading[1]!);
      await expect(retry).toHaveCount(0);
    },
  );
}
