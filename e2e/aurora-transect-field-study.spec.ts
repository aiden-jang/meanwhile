import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

test("the local aurora cell follows the slider in both projections and Back restores its layer", async ({
  page,
  isMobile,
}) => {
  const projection = isMobile ? "map" : "globe";
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.goto(`/#v=explore&p=${projection}&at=-149.9,64.8,3.5&layers=aurora`);
  const canvas = page.locator("#globe-view canvas[data-engine]");
  const original = await canvas.elementHandle();
  await page.getByRole("button", { name: "Aurora forecast details", exact: true }).click();
  const open = page.getByRole("button", { name: /Trace the auroral oval/ });
  await open.scrollIntoViewIfNeeded();
  const rail = page.locator("#chrome-rail");
  const offset = await rail.evaluate((el) => el.scrollTop);
  await open.click();
  const slider = page.getByRole("slider", { name: "Trace the auroral oval" });
  await slider.focus();
  await slider.press("Home");
  const first = await slider.getAttribute("aria-valuetext");
  await slider.press("ArrowRight");
  await expect(slider).not.toHaveAttribute("aria-valuetext", first!);
  const selected = await slider.getAttribute("aria-valuetext");
  const projections = page.getByRole("group", { name: "Aurora projection" });
  await projections.getByRole("button", { name: isMobile ? "Globe" : "Map", exact: true }).click();
  await expect(slider).toHaveAttribute("aria-valuetext", selected!);
  await expect(page.locator(".aurora-survey-pin")).toBeVisible();
  await page.getByRole("button", { name: "Back to layers", exact: true }).click();
  await expect(open).toBeFocused();
  await expect.poll(() => rail.evaluate((el) => el.scrollTop)).toBe(offset);
  await expect.poll(() => new URLSearchParams(new URL(page.url()).hash.slice(1)).get("p")).toBe(projection);
  expect(await canvas.evaluate((el, before) => el === before, original)).toBe(true);
});
