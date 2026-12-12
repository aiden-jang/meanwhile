import { expect, test } from "@playwright/test";
import { installFeeds, openLayer } from "./feeds";
import { openEarthquakeTools } from "./earthquakeInspector";

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page);
});

test("the floating and inline timeline share speed and held time", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/#v=explore&w=24&layers=earthquakes");
  await openLayer(page);
  const launch = page.getByRole("button", { name: "Timeline", exact: true });
  const dock = page.getByRole("region", { name: "Earthquake timeline", exact: true });
  const slider = page.getByRole("slider", { name: "Time in the window" });
  const speed = page.getByRole("combobox", { name: "Playback speed" });
  await launch.click();
  await expect(dock).toBeVisible();
  await slider.fill("500");
  await speed.selectOption("2");
  await expect(slider).toHaveValue("500");
  await slider.press("Escape");
  await expect(dock).toBeHidden();
  await expect(launch).toBeFocused();
  await openEarthquakeTools(page);
  await expect(slider).toHaveValue("500");
  await expect(speed).toHaveValue("2");
  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "Live");
});

test("the phone timeline opens completed UTC dates and distinguishes day end from live", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/#v=explore&layers=earthquakes");
  await openLayer(page);
  const launch = page.getByRole("button", { name: "Timeline", exact: true });
  await launch.click();
  await page.getByRole("button", { name: "Open archive calendar" }).click();
  await expect(page.locator("#archive-day")).toBeFocused();
  const yesterday = page.getByRole("button", { name: /^Yesterday, .* UTC$/ });
  const date = yesterday.locator("time");
  const iso = await date.getAttribute("datetime");
  await expect(yesterday).toHaveAccessibleName(
    `Yesterday, ${await date.innerText()} ${iso?.slice(0, 4)} UTC`,
  );
  await yesterday.click();
  const back = page.locator("#archive-return");
  await expect(back).toBeVisible();
  await launch.click();
  const slider = page.getByRole("slider", { name: "Time in the window" });
  await slider.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", "00:00 UTC");
  const dayEnd = page.getByRole("button", { name: "Day end", exact: true });
  await expect(dayEnd).toHaveAccessibleDescription("Jump to end of day");
  await dayEnd.click();
  await expect(slider).toHaveAttribute("aria-valuetext", "End of day");
  await page.getByRole("button", { name: "Close timeline" }).click();
  await back.click();
  await expect(back).toBeHidden();
});
