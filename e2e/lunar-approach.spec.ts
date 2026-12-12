import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

test("the lunar camera pauses, seeks and lands in the same sky canvas", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await installFeeds(page, { presentation: "fresh" });
  await page.goto("/#v=observe&story=moonfall&city=New%20York&t=1795666680000&look=107,57");
  const moon = page.getByRole("region", { name: "Moonfall", exact: true });
  await moon.getByRole("button", { name: "Pause approach" }).click();
  const canvas = page.locator("#globe-view canvas");
  const first = await canvas.elementHandle();
  const progress = moon.getByRole("slider", { name: "Approach progress" });
  await moon.getByRole("button", { name: "Lunar orbit" }).click();
  await expect(progress).toHaveValue("460");
  await moon.getByRole("button", { name: "About the data" }).click();
  await expect(page.getByRole("dialog", { name: "Moonfall" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Moonfall" })).toHaveCount(0);
  await expect(progress).toHaveValue("460");
  await moon.getByRole("button", { name: "Local sky", exact: true }).click();
  await expect(progress).toHaveValue("0");
  await moon.getByRole("button", { name: "Play approach" }).click();
  await expect.poll(async () => Number(await progress.inputValue())).toBeGreaterThan(0);
  await moon.getByRole("button", { name: "Landing site", exact: true }).click();
  await expect(moon.getByRole("slider", { name: "Mapped distance" })).toBeVisible();
  expect(await canvas.evaluate((now, previous) => now === previous, first)).toBe(true);
});
