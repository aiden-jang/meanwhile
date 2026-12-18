import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  test(`After Dark leads with a wide aurora cover at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await installFeeds(page, { presentation: "fresh" });
    await page.goto("/?film=discover");
    const covers = page.locator(".film-covers button");
    await expect(covers).toHaveCount(5);
    await expect(covers.locator(".film-cover-title")).toHaveText([
      "Follow the aurora",
      "Meteors",
      "Orbit",
      "Eclipse",
      "Sun Watch",
    ]);
    await page.evaluate(() => document.fonts.ready);
    const intro = (await page.locator(".film-intro").boundingBox())!;
    const lead = (await covers.first().boundingBox())!;
    const second = (await covers.nth(1).boundingBox())!;
    expect(lead.width).toBeGreaterThan(second.width * 1.9);
    expect(intro.y + intro.height).toBeLessThan(lead.y);
    await expect(covers.last()).toBeInViewport({ ratio: 1 });
    await covers.nth(3).click();
    await expect(page.getByRole("heading", { name: "Shadow Chase" })).toBeVisible();
  });

  test(`Cinema keeps the observation and supports paused exploration at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await installFeeds(page, { presentation: "fresh" });
    await page.goto("/");
    const entry = page.getByRole("button", { name: "Illustrated films", exact: true });
    const label = entry.locator("span");
    await expect(label).toBeInViewport({ ratio: 1 });
    await expect(label).toHaveCSS("clip-path", "none");
    expect((await entry.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await entry.click();
    const dialog = page.getByRole("dialog", { name: "Meanwhile Cinema" });
    const action = (name: string) => dialog.getByRole("button", { name, exact: true });
    await expect(action("Play")).toBeVisible();
    await action("Midnight").click();
    await expect(dialog.getByRole("slider")).toHaveValue("500");
    await action("Scene notes").click();
    await expect(dialog.getByText(/illustrated scene/i)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(action("Scene notes")).toBeFocused();
    await action("All scenes").click();
    await dialog.getByRole("button", { name: /City Lights/ }).click();
    await expect(dialog.getByRole("heading", { name: "City Lights" })).toBeVisible();
    await action("Later").click();
    await expect(dialog.getByRole("slider")).toHaveValue("1000");
    await action("Close Cinema").click();
    await expect(dialog).toBeHidden();
    await expect(entry).toBeFocused();
    await page.goForward();
    await expect(dialog.getByRole("heading", { name: "City Lights" })).toBeVisible();
    await page.goBack();
    await expect(entry).toBeVisible();
  });
}

test("Cinema keeps landscape text readable above the playback controls", async ({ page }) => {
  await page.setViewportSize({ width: 812, height: 375 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page, { presentation: "fresh" });
  await page.goto("/?film=time");
  const dialog = page.getByRole("dialog", { name: "Meanwhile Cinema" });
  await expect(dialog.getByRole("heading", { name: "Time Machine" })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const [selector, minimum] of [
    [".film-intro p", 14],
    [".film-counter", 11],
    [".film-source", 11],
  ] as const) {
    const text = dialog.locator(selector);
    await expect(text).toBeInViewport({ ratio: 1 });
    const size = await text.evaluate((el) => {
      const stage = el.closest(".film-stage")!;
      const scale = stage.getBoundingClientRect().width / stage.clientWidth;
      return parseFloat(getComputedStyle(el).fontSize) * scale;
    });
    expect(size, selector).toBeGreaterThanOrEqual(minimum - 0.05);
  }
  const intro = (await dialog.locator(".film-intro").boundingBox())!;
  const era = (await dialog.locator(".film-era").boundingBox())!;
  const player = (await dialog.locator(".film-player").boundingBox())!;
  expect(intro.y + intro.height).toBeLessThan(era.y);
  expect(era.y + era.height).toBeLessThan(player.y);
});

test("a postcard can be exported from a direct film link", async ({ page }) => {
  await installFeeds(page, { presentation: "fresh" });
  await page.goto("/?film=share");
  const dialog = page.getByRole("dialog", { name: "Meanwhile Cinema" });
  await dialog.getByRole("button", { name: "Crop 4:5" }).click();
  await expect(dialog.getByRole("img")).toHaveAttribute("width", "1200");
  const save = dialog.getByRole("button", { name: "Save postcard" });
  await expect(save).toBeEnabled();
  await dialog.getByRole("button", { name: "Close Cinema" }).click();
  await expect(dialog).toBeHidden();
  expect(new URL(page.url()).searchParams.has("film")).toBe(false);
});
