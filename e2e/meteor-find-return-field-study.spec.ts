import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

for (const projection of ["Map", "Globe"] as const) {
  test(`the radiant returns to local sky, then Find, from ${projection}`, async ({ page }) => {
    await installFeeds(page, { presentation: "fresh", empty: true });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/#v=explore&p=${projection.toLowerCase()}&at=-72.4,32.6,1.73&layers=earthquakes`);
    const canvas = page.locator("#globe-view canvas[data-engine]");
    const original = await canvas.elementHandle();
    const cameraKey = () =>
      page.evaluate(() => {
        const hash = new URLSearchParams(location.hash.slice(1));
        return [hash.get("p"), hash.get("at"), hash.get("layers")];
      });
    const camera = await cameraKey();
    await page.getByRole("button", { name: "Find", exact: true }).click();
    const find = page.getByRole("dialog", { name: "Find" });
    await find.getByRole("searchbox").fill("Meteor Nights");
    const result = find.locator('[data-find-result="story:meteors"]');
    const departure = result.evaluate(
      (el) =>
        new Promise<number>((resolve) => {
          el.addEventListener("click", () => resolve(el.closest("dialog")!.scrollTop), {
            capture: true,
            once: true,
          });
        }),
    );
    await result.click();
    const scroll = await departure;
    const enter = page.getByRole("button", { name: /Trace the radiant over Earth/ });
    const clock = page.getByRole("slider", { name: "City local time" });
    await expect(clock).toBeVisible();
    await clock.focus();
    await clock.press("ArrowRight");
    const localTime = await clock.inputValue();
    await enter.click();
    const projections = page.getByRole("group", { name: "Sky reference projection" });
    await expect(projections.getByRole("button", { name: projection, exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await projections
      .getByRole("button", { name: projection === "Map" ? "Globe" : "Map", exact: true })
      .click();
    await clock.focus();
    await clock.press("ArrowRight");
    await expect(clock).not.toHaveValue(localTime);
    await page.getByRole("button", { name: /Back to .* sky/ }).click();
    await expect(enter).toBeFocused();
    await expect(clock).toHaveValue(localTime);
    await page.goBack();
    await expect(result).toBeFocused();
    await expect(find.getByRole("searchbox")).toHaveValue("Meteor Nights");
    await expect.poll(() => find.evaluate((el) => el.scrollTop)).toBe(scroll);
    await find.getByRole("button", { name: "Close Find" }).click();
    await expect.poll(cameraKey).toEqual(camera);
    expect(await canvas.evaluate((el, prior) => el === prior, original)).toBe(true);
  });
}
