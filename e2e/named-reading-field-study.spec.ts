import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

test("Find opens the named sampling region and returns to the exact result", async ({ page, isMobile }) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const projection = isMobile ? "Map" : "Globe";
  await page.goto(`/#v=explore&p=${projection.toLowerCase()}&at=-123.5,39.2,3.12&layers=earthquakes`);
  const globe = page.locator("#globe-view");
  const canvas = globe.locator("canvas[data-engine]");
  const original = await canvas.elementHandle();
  const view = () => {
    const params = new URLSearchParams(new URL(page.url()).hash.slice(1));
    return [params.get("at"), params.get("p"), params.get("layers")];
  };
  const origin = view();
  await page.getByRole("button", { name: "Find", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Find", exact: true });
  const input = dialog.getByRole("searchbox");
  await input.fill("Central Valley");
  const row = dialog.getByRole("button", { name: "Water Weight", exact: true });
  await expect(row).toHaveAccessibleDescription("Central Valley");
  await row.focus();
  const scroll = await dialog.evaluate((el) => el.scrollTop);
  await row.click();
  const reader = page.getByRole("region", { name: "Water Weight", exact: true });
  const region = reader.getByRole("combobox", { name: "Region", exact: true });
  await expect(region).toHaveValue("Central Valley");
  await expect(globe).toHaveAttribute("aria-label", projection);
  const time = reader.locator("#earth-story-time");
  const record = reader.getByRole("slider", { name: "Scrub regional water storage" });
  await record.press("Home");
  await record.press("ArrowRight");
  await expect(record).toHaveAttribute("aria-valuenow", "1");
  const month = await reader.locator(".story-time time").getAttribute("datetime");
  expect(month).toBeTruthy();
  for (const choice of ["Northern California", "Central Valley"]) {
    await region.selectOption(choice);
    await expect(region).toHaveValue(choice);
    await expect(reader.locator(".story-time time")).toHaveAttribute("datetime", month!);
  }
  const held = await time.inputValue();
  const next = isMobile ? "Globe" : "Map";
  await reader.getByRole("button", { name: next, exact: true }).click();
  await expect(globe).toHaveAttribute("aria-label", next);
  await expect(time).toHaveValue(held);
  await expect(region).toHaveValue("Central Valley");
  await reader.getByRole("button", { name: /^Back/ }).first().click();
  await expect(input).toHaveValue("Central Valley");
  await expect(row).toBeFocused();
  await expect.poll(() => dialog.evaluate((el) => el.scrollTop)).toBe(scroll);
  await dialog.getByRole("button", { name: "Close Find" }).click();
  await expect.poll(view).toEqual(origin);
  expect(await canvas.evaluate((el, first) => el === first, original)).toBe(true);
});
