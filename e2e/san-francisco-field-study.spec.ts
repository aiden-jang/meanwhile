import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

test("the coastal marker opens the recorded storm and returns to the same place and camera", async ({
  page,
  isMobile,
}) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const projection = isMobile ? "Map" : "Globe";
  await page.goto("/#v=explore&p=" + projection.toLowerCase() + "&at=-124.85,37.9,2.84&layers=earthquakes");
  const world = page.locator("#globe-view");
  const canvas = world.locator("canvas[data-engine]");
  const original = await canvas.elementHandle();
  const marker = page.getByRole("button", { name: "San Francisco coastal readings" });
  await expect(marker).toBeVisible();
  await expect.poll(() => new URLSearchParams(new URL(page.url()).hash.slice(1)).get("scene")).toBe("live");
  const origin = new URL(page.url()).hash;
  await marker.click();
  const coast = page.getByRole("region", { name: "San Francisco coast" });
  const replay = coast.getByRole("button", { name: /Replay the January 2023 storm/ });
  await expect(coast.getByRole("button", { name: /Weather now/ })).toBeVisible();
  await replay.click();
  const reader = page.getByRole("region", { name: "Rainbelt" });
  const scan = reader.getByRole("slider", { name: "Drag through California storm scans" });
  await expect(scan).toHaveAttribute("aria-valuetext", "00:00 UTC");
  await scan.press("ArrowDown");
  await reader.getByRole("button", { name: isMobile ? "Globe" : "Map", exact: true }).click();
  await expect(scan).toHaveAttribute("aria-valuetext", "00:30 UTC");
  await expect(reader.locator(".rain-city-name")).toBeInViewport();
  await expect(reader.locator(".rain-cell-rate")).toHaveText("≈ 8.9–9.4 mm/h");
  await reader.getByRole("button", { name: /^Back/ }).first().click();
  await expect(replay).toBeFocused();
  await expect(world).toHaveAttribute("aria-label", projection);
  await page.locator("#return-to-context-story").click();
  await expect(marker).toBeFocused();
  await expect.poll(() => new URL(page.url()).hash).toBe(origin);
  expect(await canvas.evaluate((el, prior) => el === prior, original)).toBe(true);
});

test("saving a coast scan preserves its Find row and reopens the same reading from Saved", async ({
  page,
}) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#v=explore&p=map&at=-124.85,37.9,2.84&layers=earthquakes");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  const find = page.getByRole("dialog", { name: "Find", exact: true });
  const query = find.getByRole("searchbox");
  await query.fill("San Francisco");
  const result = find.getByRole("button", { name: "Rainbelt", exact: true });
  await result.focus();
  const rows = () =>
    find
      .locator("[data-find-result]")
      .evaluateAll((items) => items.map((item) => item.getAttribute("data-find-result")));
  const before = await rows();
  await result.click();
  const reader = page.getByRole("region", { name: "Rainbelt" });
  const scan = reader.getByRole("slider", { name: "Drag through California storm scans" });
  await expect(scan).toHaveAttribute("aria-valuenow", "0");
  await scan.press("ArrowDown");
  const reading = "≈ 8.9–9.4 mm/h";
  await expect(reader.locator(".rain-cell-rate")).toHaveText(reading);
  await reader.getByRole("button", { name: "Save this scan", exact: true }).click();
  await expect(reader.getByRole("button", { name: "Update saved scan" })).toBeVisible();
  await page.goBack();
  await expect(result).toBeFocused();
  await expect(query).toHaveValue("San Francisco");
  await expect.poll(rows).toEqual(before);
  await find.getByRole("button", { name: "Close Find" }).click();
  await page.locator("#open-saved-observations").click();
  const kept = page.getByRole("button", { name: "Reopen San Francisco rain at 00:30 UTC" });
  await expect(kept).toContainText(reading);
  await kept.click();
  await expect(scan).toHaveAttribute("aria-valuetext", "00:30 UTC");
  await expect(reader.locator(".rain-cell-rate")).toHaveText(reading);
  await reader.getByRole("button", { name: "Globe", exact: true }).click();
  await expect(page.locator("#globe-view")).toHaveAttribute("aria-label", "Globe");
  await expect(scan).toHaveAttribute("aria-valuetext", "00:30 UTC");
  await page.goBack();
  await expect(kept).toBeFocused();
  await expect(page.locator("#globe-view")).toHaveAttribute("aria-label", "Map");
});
