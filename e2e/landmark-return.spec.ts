import { expect, test } from "@playwright/test";
import fixes from "../src/app/storm/katrina-fixes.json" with { type: "json" };
import { installFeeds } from "./feeds";

test("browser Back restores a shared Kīlauea reading and its scrolled panel after Find", async ({ page }) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#v=observe&story=kilauea&p=map&chapter=lava:29&t=1528023600000");
  const story = page.getByRole("region", { name: "Kīlauea", exact: true });
  const pin = story.locator("[data-route-hit]");
  const rail = story.locator("#observatory-intro");
  await expect(pin).toHaveAttribute("aria-valuenow", "29");
  await expect(story.getByRole("complementary", { name: "About this shared view" })).toBeVisible();
  const scroll = await rail.evaluate((element) => {
    element.scrollTop = 235;
    return element.scrollTop;
  });
  expect(scroll).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Find", exact: true }).click();
  const search = page.getByRole("dialog", { name: "Find" });
  await search.getByRole("searchbox").fill("Glacier Flow");
  await search.locator('[data-find-result="story:glacier"]').click();
  await expect(page.getByRole("region", { name: "Glacier Flow", exact: true })).toBeVisible();
  await page.goBack();
  await expect(search.getByRole("searchbox")).toHaveValue("Glacier Flow");
  await search.getByRole("button", { name: "Close Find" }).click();
  await expect(pin).toHaveAttribute("aria-valuenow", "29");
  await expect(story.getByRole("complementary", { name: "About this shared view" })).toBeVisible();
  await expect.poll(() => rail.evaluate((element) => element.scrollTop)).toBe(scroll);
});

test("browser Back restores the selected Katrina reading deep in Saved", async ({ page }) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const saved = fixes.map((fix, index) => ({
    id: "katrina",
    seen: Date.UTC(2026, 0, 1) - index * 1000,
    position: { moment: { id: "katrina", at: Date.parse(fix.at), chapter: "compare", map: true } },
  }));
  await page.addInitScript((records) => {
    localStorage.setItem(
      "meanwhile.user.visits-v2",
      JSON.stringify({ version: 2, saved: records, recent: [] }),
    );
  }, saved);
  await page.goto("/#v=explore&at=-91,28,7.4&p=map&layers=earthquakes");
  const world = page.locator("#globe-view");
  await expect(world.locator("canvas[data-engine]")).toBeVisible();
  await page.locator("#open-saved-observations").click();
  const collection = page.getByRole("dialog", { name: "Saved observations", exact: true });
  const row = collection.locator('[id="saved-entry-katrina:1125313800000"]');
  await row.scrollIntoViewIfNeeded();
  await row.focus();
  const scroll = await collection.evaluate((element) => element.scrollTop);
  expect(scroll).toBeGreaterThan(40);
  await row.click();
  const story = page.getByRole("region", { name: "Eye of the Storm", exact: true });
  const reading = story.getByRole("slider", { name: "Recorded fix", exact: true });
  await expect(reading).toHaveValue("6");
  await story.getByRole("button", { name: "Inspect offshore peak" }).click();
  await story.getByRole("button", { name: "Globe", exact: true }).click();
  await expect(reading).toHaveValue("3");
  await page.goBack();
  await expect(row).toBeFocused();
  await expect(world).toHaveAttribute("aria-label", "Map");
  await expect.poll(() => collection.evaluate((element) => element.scrollTop)).toBe(scroll);
  await expect
    .poll(() => new URLSearchParams(new URL(page.url()).hash.slice(1)).get("at"))
    .toBe("-91,28,7.4");
});
