import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

test("Ridgecrest keeps the surveyed pin registered through the radar wipe and restores its reader", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.goto("/#v=observe&p=map&story=fault&chapter=site:11905");
  const reader = page.getByRole("region", { name: "Fault Offset", exact: true });
  const opener = reader.getByRole("button", { name: "Walk the rupture" });
  const originalSlider = reader.getByRole("slider", { name: "Scrub survey sites" });
  await originalSlider.press("ArrowLeft");
  await expect(originalSlider).toHaveAttribute("aria-valuetext", "Gully · 30377, 1.48 m left");
  const originalPin = reader.getByRole("button", { name: "Inspect Gully · 30377" });
  await expect(originalPin).toBeVisible();
  const originalCanvas = await page.locator("#globe-view canvas").elementHandle();
  await opener.focus();
  const rail = reader.locator("#observatory-intro");
  const scroll = await rail.evaluate((el) => {
    el.scrollTop = 32;
    return el.scrollTop;
  });
  const before = await originalPin.boundingBox();
  await opener.press("Enter");

  const study = page.getByRole("region", { name: "Ridgecrest field study" });
  await expect(study).toHaveAttribute("data-settled-view", "map");
  const traverse = study.getByRole("slider", { name: /Drag through survey sites/ });
  await expect(traverse).toHaveValue("0");
  await study.getByRole("button", { name: /Compare radar/ }).click();
  await expect(study.locator(".ridge-register")).toHaveCount(0);
  await study.getByRole("button", { name: /Back to survey/ }).click();
  await expect(traverse).toHaveValue("0");
  await traverse.press("ArrowRight");
  await traverse.press("ArrowRight");
  const register = study.locator(".ridge-register");
  await expect(register).toHaveAttribute("data-register", "30360");
  await expect(register).toContainText("4.22 m right");
  await expect(register).toContainText("4.02–4.42 m");
  await study.getByRole("button", { name: "Inspect Gully, site 30377" }).click();
  await expect(traverse).toHaveValue("6");
  await expect(register).toContainText("0.89–2.07 m");
  const pin = study.getByRole("button", { name: "Inspect Gully, site 30377" });
  const pinned = await pin.boundingBox();
  await study.getByRole("button", { name: /Compare radar/ }).click();
  const wipe = study.getByRole("slider", { name: "Radar wipe" });
  const originalEdge = Number(await wipe.inputValue());
  const edge = await wipe.boundingBox();
  const x = edge!.x + edge!.width / 2;
  const y = edge!.y + edge!.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 45, y, { steps: 6 });
  await expect.poll(async () => Number(await wipe.inputValue())).toBeGreaterThan(originalEdge);
  await page.mouse.move(x - 45, y, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => Number(await wipe.inputValue())).toBeLessThan(originalEdge);
  expect(await pin.boundingBox()).toEqual(pinned);
  await study.getByRole("button", { name: "Globe" }).click();
  await expect(study).toHaveAttribute("data-settled-view", "globe");
  await expect(pin).toHaveAttribute("aria-pressed", "true");
  await expect(register).toContainText("1.48 m left");
  const north = await study.getByRole("button", { name: "Inspect Road, site 29269" }).boundingBox();
  const south = await study.getByRole("button", { name: "Inspect Dirt road, site 28767" }).boundingBox();
  expect(Math.hypot(north!.x - south!.x, north!.y - south!.y)).toBeGreaterThan(170);

  await page.goBack();
  await expect(study).toHaveCount(0);
  await expect(opener).toBeFocused();
  await expect(originalSlider).toHaveValue("6");
  await expect(reader.getByRole("button", { name: "Map", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect.poll(() => rail.evaluate((el) => el.scrollTop)).toBe(scroll);
  await expect.poll(() => originalPin.boundingBox()).toEqual(before);
  expect(
    await page.locator("#globe-view canvas").evaluate((canvas, old) => canvas === old, originalCanvas),
  ).toBe(true);
});

test("Ridgecrest holds the ordinary reading until the field relief loads and recovers a failed image", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page, { presentation: "fresh", empty: true });
  let fail = true;
  let release!: () => void;
  let requested!: () => void;
  const request = new Promise<void>((resolve) => (requested = resolve));
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route(/ridgecrest-topography[^/]*\.webp(?:\?.*)?$/, async (route) => {
    if (route.request().resourceType() !== "image" || !fail) return route.continue();
    requested();
    await gate;
    return route.abort();
  });
  await page.goto("/#v=observe&p=map&story=fault&chapter=site:11905");
  const opener = page.getByRole("button", { name: "Walk the rupture" });
  await opener.click();
  await request;
  await expect(opener).toBeVisible();
  await expect(page.locator("[data-field-study=ridgecrest]")).toHaveCount(0);
  release();
  const retry = page.getByRole("button", { name: "Retry terrain" });
  await expect(retry).toBeVisible();
  await page.getByRole("button", { name: "Back to reading" }).click();
  await expect(opener).toBeFocused();
  await expect(retry).toHaveCount(0);
  await opener.click();
  await expect(retry).toBeVisible();
  fail = false;
  await retry.click();
  await expect(page.locator(".ridge-study")).toHaveAttribute("data-settled-view", "map");
  await page.getByRole("button", { name: "Back to reading" }).click();
  await expect(opener).toBeFocused();
});
