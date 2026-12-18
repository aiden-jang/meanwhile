import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page);
});

test("Explore remembers hidden story shortcuts independently of live layers", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/#v=explore&p=globe&at=141,14,1.25");
  const options = page.getByRole("button", { name: "View options", exact: true });
  const toggle = page.getByRole("button", { name: "Story markers", exact: true });
  const markers = page.locator(".world-story-markers");
  const quakes = page
    .locator(".layer-row")
    .filter({ has: page.locator("#inspect-earthquakes") })
    .locator(".layer-visibility");
  await expect(page.locator(".layer-row .layer-preview")).toHaveCount(9);
  await expect(markers).toHaveCount(1);
  await expect(quakes).toHaveAttribute("aria-pressed", "true");
  await options.click();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(markers).toHaveCount(0);
  await page.reload();
  await options.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(markers).toHaveCount(0);
  await expect(quakes).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(markers).toHaveCount(1);
});

test("a phone can restore the split or reveal the globe by selecting a report", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/#v=explore&p=globe&layers=earthquakes");
  const full = page.getByRole("button", { name: "Full panel", exact: true });
  const grip = page.locator(".mobile-sheet-grip");
  const world = page.locator("#globe-view");
  await expect(grip).toBeVisible();
  const split = await grip.getAttribute("aria-valuenow");
  await full.click();
  await expect(world).toBeHidden();
  await page.getByRole("button", { name: "Restore panel", exact: true }).press("Escape");
  await expect(grip).toHaveAttribute("aria-valuenow", String(split));
  await expect(world).toBeVisible();
  await full.click();
  await page.locator("#inspect-earthquakes").click();
  const report = page.locator("#recent-earthquakes li > button").first();
  await report.click();
  await expect(report).toHaveAttribute("aria-current", "true");
  await expect(world).toBeVisible();
  await expect(full).toBeVisible();
});

test("each inspector preserves its catalogue switch and returns to the same layer", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/#v=explore");
  const controls = page.locator(".layer-row [id^='inspect-']");
  await expect(controls).toHaveCount(9);
  for (const control of await controls.all()) {
    const row = page
      .locator(".layer-row")
      .filter({ has: page.locator("#" + (await control.getAttribute("id"))) });
    const toggle = row.locator(".layer-visibility");
    const state = await toggle.getAttribute("aria-pressed");
    await control.click();
    const detail = page.locator(".map-layers[data-layer] .layer-visibility:visible");
    await expect(detail).toHaveAttribute("aria-pressed", state!);
    await expect(detail.locator(".layer-switch")).toHaveCSS("width", "37px");
    await expect(detail.locator(".layer-switch")).toHaveCSS("height", "22px");
    await page.locator(".layer-inspector-return .reading-back").click();
    await expect(control).toBeFocused();
  }
});
