import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

const readings = [
  { query: "Ridgecrest", story: "fault", opener: "open-ridgecrest-study" },
  { query: "Megaflash", story: "megaflash", opener: "open-megaflash-study" },
  { query: "Lights Return", story: "lights", opener: "open-lights-field" },
];

for (const { query, story, opener } of readings) {
  test(`${query} returns through the reading to its original Find result`, async ({ page, isMobile }) => {
    await installFeeds(page, { presentation: "fresh", empty: true });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const projection = isMobile ? "map" : "globe";
    await page.goto(`/#v=explore&p=${projection}&at=-115.2,34.6,3.27&layers=earthquakes`);
    const canvas = page.locator("#globe-view canvas[data-engine]");
    const original = await canvas.elementHandle();
    await page.getByRole("button", { name: "Find", exact: true }).click();
    const find = page.getByRole("dialog", { name: "Find", exact: true });
    const search = find.getByRole("searchbox");
    await search.fill(query);
    const result = find.locator(`[data-find-result="story:${story}"]`);
    await result.scrollIntoViewIfNeeded();
    await result.focus();
    const resultTop = await result.evaluate((el) => el.getBoundingClientRect().top);
    const findScroll = await find.evaluate((el) => el.scrollTop);
    const camera = () => new URLSearchParams(new URL(page.url()).hash.slice(1)).get("at");
    const startingCamera = camera();
    await result.click();
    const enter = page.locator(`#${opener}`);
    await enter.click();
    const stage = page.locator("[data-field-study]");
    await expect(stage).toBeVisible();
    await stage.getByRole("button", { name: isMobile ? "Globe" : "Map", exact: true }).click();
    await page.goBack();
    await expect(stage).toBeHidden();
    await expect(enter).toBeFocused();
    await page.goBack();
    await expect(search).toHaveValue(query);
    await expect(result).toBeFocused();
    await expect.poll(() => find.evaluate((el) => el.scrollTop)).toBe(findScroll);
    await expect
      .poll(() => result.evaluate((el) => el.getBoundingClientRect().top))
      .toBeCloseTo(resultTop, 0);
    await find.getByRole("button", { name: "Close Find" }).click();
    await expect.poll(camera).toBe(startingCamera);
    expect(await canvas.evaluate((el, start) => el === start, original)).toBe(true);
  });
}
