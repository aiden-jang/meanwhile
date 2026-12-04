import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

for (const projection of ["globe", "map"] as const) {
  test(`Meteor Nights returns the held sky and catalogue place from ${projection}`, async ({ page }) => {
    await installFeeds(page, { presentation: "fresh", empty: true });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.clock.setFixedTime(new Date("2026-12-04T16:00:00Z"));
    await page.goto(`/#v=explore&catalogue=all&p=${projection}&at=-72.4,32.6,1.73&layers=earthquakes`);

    const row = page.locator("#open-meteor-nights");
    await expect(row).toBeEnabled();
    await row.scrollIntoViewIfNeeded();
    const rowOffset = () =>
      row.evaluate(
        (el) => el.getBoundingClientRect().top - el.closest("#chrome-rail")!.getBoundingClientRect().top,
      );
    const top = await rowOffset();
    const canvas = await page.locator("#globe-view canvas[data-engine]").elementHandle();
    await row.click();
    const open = page.getByRole("button", { name: /Trace the radiant over Earth/ });
    const slider = page.getByRole("slider", { name: "City local time" });
    await expect(open).toBeVisible();
    const sourceTime = await slider.inputValue();
    const aim = () => page.evaluate(() => new URLSearchParams(location.hash.slice(1)).get("look"));
    const east = page.getByRole("button", { name: "Look east" });
    if (!(await east.isVisible()))
      await page.getByRole("button", { name: "Directions", exact: true }).click();
    await east.click();
    await expect.poll(aim).toBe("90,16");
    const look = await aim();
    await open.click();
    const controls = page.getByRole("group", { name: "Sky reference projection" });
    const fromMap = projection === "map";
    await expect(controls.getByRole("button", { name: fromMap ? "Map" : "Globe" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.locator(".meteor-ground-track .radiant-future")).toHaveAttribute("d", /L/);
    const reading = page.locator(".radiant-reading strong");
    const first = await reading.textContent();
    await slider.focus();
    await slider.press("Home");
    await expect(reading).not.toHaveText(first!);
    const selected = await reading.textContent();
    await controls.getByRole("button", { name: fromMap ? "Globe" : "Map" }).click();
    await expect(reading).toHaveText(selected!);
    await page.getByRole("button", { name: "Back to New York sky" }).click();
    await expect(open).toBeFocused();
    await expect(slider).toHaveValue(sourceTime);
    await expect.poll(aim).toBe(look);
    await page.goBack();
    await expect(row).toBeFocused();
    await expect.poll(async () => Math.abs((await rowOffset()) - top)).toBeLessThanOrEqual(1);
    const restored = () =>
      page.evaluate(() => {
        const params = new URLSearchParams(location.hash.slice(1));
        return [params.get("p"), params.get("at")];
      });
    await expect.poll(restored).toEqual([projection, "-72.4,32.6,1.73"]);
    expect(
      await canvas!.evaluate((el) => el === document.querySelector("#globe-view canvas[data-engine]")),
    ).toBe(true);
  });
}
