import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

for (const projection of ["Globe", "Map"] as const) {
  test(`Dixie heat samples stay on the terrain in ${projection} and return to Find`, async ({ page }) => {
    await installFeeds(page, { presentation: "fresh" });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/#v=explore&p=${projection.toLowerCase()}&at=-122.7,37.7,1.65&layers=earthquakes`);
    const canvas = page.locator("#globe-view canvas[data-engine]");
    await expect(canvas).toBeVisible();
    const scene = await canvas.elementHandle();
    const pose = () =>
      page.evaluate(() => {
        const state = new URLSearchParams(location.hash.slice(1));
        return [state.get("at"), state.get("p"), state.get("layers")];
      });
    const before = await pose();
    await page.getByRole("button", { name: "Find", exact: true }).click();
    const search = page.getByRole("dialog", { name: "Find" }).getByRole("searchbox");
    await search.fill("Fire Front");
    const result = page.locator('[data-find-result="story:fire"]');
    await result.click();
    const region = page.getByRole("region", { name: "Fire Front", exact: true });
    const projectionButton = (label: string) => region.getByRole("button", { name: label, exact: true });
    await expect(projectionButton(projection)).toHaveAttribute("aria-pressed", "true");
    const field = region.locator(".fire-field");
    await expect(field.locator(".fire-power")).toHaveText("155.7 MW");
    const sample = field.getByRole("button").nth(1);
    await sample.click();
    await expect(sample).toHaveAttribute("aria-pressed", "true");
    const key = await field.getAttribute("data-sample");
    await projectionButton(projection === "Map" ? "Globe" : "Map").click();
    await expect(field).toHaveAttribute("data-sample", key!);
    await expect(sample).toBeVisible();
    const scan = region.getByRole("slider", { name: "Satellite pass" });
    await scan.focus();
    await scan.press("Home");
    await expect(field).toHaveAttribute("data-scan", String(Date.parse("2021-07-14T09:11:00Z")));
    await expect(field.locator(".fire-power")).toHaveText("34.1 MW");
    await region.getByRole("button", { name: /Back/ }).first().click();
    await expect(search).toHaveValue("Fire Front");
    await expect(result).toBeFocused();
    await page.getByRole("button", { name: "Close Find" }).click();
    await expect.poll(pose).toEqual(before);
    expect(await canvas.evaluate((node, original) => node === original, scene)).toBe(true);
  });
}

test("the active heat pixel and its reading stay inside the short phone stage", async ({
  page,
  hasTouch,
}) => {
  test.skip(!hasTouch, "Short touch layout");
  await page.setViewportSize({ width: 375, height: 667 });
  await installFeeds(page, { presentation: "fresh" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#v=observe&p=map&story=fire");
  const plot = page.locator(".fire-field");
  await expect(plot.locator(".fire-power")).toHaveText("155.7 MW");
  const pin = plot.locator('[data-fire-pin="0"]');
  await expect(pin).toHaveAttribute("transform", /^translate/);
  await expect(pin).not.toHaveAttribute("data-off", "");
  const inside = await plot.evaluate((svg) => {
    const stage = svg.getBoundingClientRect();
    const tag = svg.querySelector("[data-fire-caption]")!.getBoundingClientRect();
    return (
      tag.top >= stage.top && tag.bottom <= stage.bottom && tag.left >= stage.left && tag.right <= stage.right
    );
  });
  expect(inside).toBe(true);
});
