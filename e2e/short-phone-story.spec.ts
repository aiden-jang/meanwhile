import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

test("a short phone shows the first catalogue pick on arrival", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "All stories", exact: true }).click();
  const topics = page.locator(".story-topic-jump");
  await expect(topics).toHaveAttribute("aria-expanded", "false");
  await topics.click();
  await page
    .getByRole("group", { name: "Story categories" })
    .getByRole("button", { name: "After Dark" })
    .click();
  await expect(topics).toContainText("After Dark");
  await expect(topics).toBeFocused();
  await topics.click();
  await page
    .getByRole("group", { name: "Story categories" })
    .getByRole("button", { name: "All topics" })
    .click();
  const action = page.locator("#open-story-float");
  await expect(action).toBeInViewport({ ratio: 1 });
  const button = (await action.boundingBox())!;
  const rail = (await page.locator("#chrome-rail").boundingBox())!;
  expect(button.y + button.height).toBeLessThanOrEqual(rail.y + rail.height - 4);
});

test("Iceberg Drift keeps mobile landscape playback inside the reading panel", async ({ page }) => {
  await page.setViewportSize({ width: 812, height: 375 });
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#v=observe&story=iceberg");
  const panel = page.getByRole("region", { name: "Iceberg Drift", exact: true });
  const playback = panel.getByRole("group", { name: "Story playback" });
  await expect(playback).toHaveCount(0);
  await panel.getByRole("button", { name: "Replay controls" }).click();
  const start = playback.getByRole("button", { name: "Follow the drift" });
  await expect(start).toBeVisible();
  expect(await start.evaluate((node) => !!node.closest("#observatory-intro"))).toBe(true);
  await start.click();
  await expect(playback.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(panel.getByRole("slider", { name: "Track date" })).toBeVisible();
  await expect(
    panel.getByRole("complementary", { name: "About this shared view" }).locator("details"),
  ).toBeVisible();
});

for (const [story, reading] of [
  ["ice", ".earth-moments"],
  ["epic", ".observation-values"],
  ["katrina", ".storm-measurements"],
  ["meteors", "#meteor-earth-entry"],
  ["aurora", ".aurora-source"],
] as const) {
  test(`the ${story} reading and main controls fit above the footer on a short phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.clock.setFixedTime(new Date("2026-12-26T06:00:00Z"));
    await installFeeds(page, { presentation: "fresh", empty: true });
    await page.goto(`/#v=observe&story=${story}`);
    const detail = page.locator("#observatory-intro").locator(reading).first();
    await expect(detail).toBeInViewport({ ratio: 1 });
    await page.evaluate(() => document.fonts.ready);
    const controls = page.locator(
      story === "aurora" ? ".aurora-flight-actions .observatory-primary" : ".story-dock",
    );
    const footer = page.locator(".creator-credit");
    await expect(controls).toBeInViewport({ ratio: 1 });
    await expect
      .poll(async () => {
        const [area, credit] = await Promise.all([controls.boundingBox(), footer.boundingBox()]);
        return !!area && !!credit && area.y + area.height <= credit.y + 1;
      })
      .toBe(true);
    await expect(detail).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    if (story === "meteors") {
      await page.setViewportSize({ width: 812, height: 375 });
      const radiant = page.locator(".tonight-labels [data-target]");
      await expect(radiant).toBeVisible();
      await expect
        .poll(async () => {
          const [point, compass, dock] = await Promise.all([
            radiant.boundingBox(),
            page.locator(".tonight-compass").boundingBox(),
            controls.boundingBox(),
          ]);
          return (
            !!point &&
            !!compass &&
            !!dock &&
            compass.y + compass.height <= point.y &&
            point.y + point.height <= dock.y
          );
        })
        .toBe(true);
      await page.setViewportSize({ width: 320, height: 568 });
      const west = page.getByRole("button", { name: "Look west" });
      await west.click();
      await expect(west).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator(".tonight-compass")).toContainText("270°");
    }
    if (story === "epic") {
      const caption = await page.locator(".epic-caption").boundingBox();
      const projection = await page.locator(".story-projection").boundingBox();
      expect(caption!.x + caption!.width).toBeLessThanOrEqual(projection!.x);
    }
  });
}
