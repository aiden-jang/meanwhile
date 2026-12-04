import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

test("the arrival clock plays from a modeled fault reading and returns to its own time", async ({ page }) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#v=observe&p=map&story=rupture&chapter=fault");
  const reading = page.getByRole("region", { name: "The Tōhoku rupture", exact: true });
  const faultTime = reading.getByRole("slider", { name: "Modeled rupture time" });
  await faultTime.fill("67");
  const open = reading.getByRole("button", { name: "Watch the arrivals" });
  await open.click();
  const stage = page.getByRole("region", { name: "Tōhoku station arrivals", exact: true });
  const arrival = stage.getByRole("slider", { name: "Arrival time" });
  await expect.poll(async () => Number(await arrival.inputValue())).toBeGreaterThan(0);
  await stage.getByRole("button", { name: "Pause arrivals" }).click();
  await arrival.press("End");
  await expect(arrival).toHaveValue("360");
  await stage.getByRole("button", { name: "Replay arrivals" }).click();
  await expect.poll(async () => Number(await arrival.inputValue())).toBeLessThan(54);
  await stage.getByRole("button", { name: "Back to reading" }).click();
  await expect(open).toBeFocused();
  await expect(faultTime).toHaveValue("67");
  await expect(reading.getByRole("button", { name: "Modeled fault movement" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

for (const projection of ["Globe", "Map"] as const) {
  test(`the station arrivals restore the exact full recording on ${projection}`, async ({
    page,
    isMobile,
  }) => {
    await installFeeds(page, { presentation: "fresh", empty: true });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const recordedAt = Date.UTC(2011, 2, 11, 5, 46, 24) + 1_200_000;
    await page.goto(
      `/#v=observe&p=${projection.toLowerCase()}&at=131.25,31.13,1.52&story=rupture&chapter=waves&choice=1,0&t=${recordedAt}`,
    );
    const panel = page.getByRole("region", { name: "The Tōhoku rupture", exact: true });
    const recording = panel.getByRole("slider", { name: "Recording time" });
    const open = panel.getByRole("button", { name: "Watch the arrivals" });
    const rail = panel.locator("#observatory-intro");
    const scroll = () => rail.evaluate((el) => el.scrollTop);
    const pin = panel.locator('[data-wave-station="TATO"]');
    await expect(recording).toHaveValue("1200");
    await expect(recording).toHaveAttribute("max", "5400");
    await open.scrollIntoViewIfNeeded();
    await open.focus();
    await rail.evaluate((el) => {
      el.scrollTop = 28;
    });
    await expect(pin).toBeVisible();
    const before = await pin.boundingBox();
    const offset = await scroll();
    expect(offset).toBe(28);
    const canvas = page.locator("#globe-view canvas[data-engine]");
    const original = await canvas.elementHandle();
    await open.click();

    const stage = page.locator(".arrival-theatre");
    const time = stage.getByRole("slider", { name: "Arrival time" });
    const taipei = stage.getByRole("button", { name: /Taipei|TATO/i });
    const japan = stage.getByRole("button", { name: /Matsushiro|MAJO/i });
    await expect(time).toHaveValue("0");
    await expect(time).toHaveAttribute("max", "360");
    for (const face of [projection, projection === "Globe" ? "Map" : "Globe"]) {
      const faceButton = stage.getByRole("button", { name: face, exact: true });
      if (face !== projection) await faceButton.click();
      await expect(faceButton).toHaveAttribute("aria-pressed", "true");
      await expect(taipei).toBeInViewport({ ratio: 1 });
      await expect(japan).toBeInViewport({ ratio: 1 });
      if (isMobile) await taipei.tap();
      else await taipei.click();
      await expect(time).toHaveValue("288");
      await expect(taipei).toHaveAttribute("data-reached", "true");
      await expect(japan).toHaveAttribute("data-reached", "true");
      if (isMobile) await japan.tap();
      else await japan.click();
      await expect(time).toHaveValue("54");
      await expect(japan).toHaveAttribute("data-reached", "true");
      await expect(taipei).not.toHaveAttribute("data-reached");
      const track = await time.boundingBox();
      if (!track) throw new Error("Arrival time control is outside the viewport");
      const midpoint = { x: track.x + track.width / 2, y: track.y + track.height / 2 };
      const anchor = await japan.boundingBox();
      if (isMobile) await page.touchscreen.tap(midpoint.x, midpoint.y);
      else await page.mouse.click(midpoint.x, midpoint.y);
      await expect.poll(async () => Math.abs(Number(await time.inputValue()) - 180)).toBeLessThan(5);
      await expect.poll(() => japan.boundingBox()).toEqual(anchor);
      if (isMobile) {
        await japan.tap();
        await expect(time).toHaveValue("54");
        await taipei.locator(".station-field-caption").tap();
        await expect(time).toHaveValue("288");
      }
      await time.press("Home");
      await expect(time).toHaveValue("0");
    }

    if (projection === "Map") await page.goBack();
    else if (isMobile) await page.keyboard.press("Escape");
    else await stage.getByRole("button", { name: "Back to reading" }).click();
    await expect(stage).toBeHidden();
    await expect(open).toBeFocused();
    await expect(panel.getByRole("button", { name: projection, exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(recording).toHaveValue("1200");
    await expect(recording).toHaveAttribute("max", "5400");
    await expect(panel.getByRole("combobox", { name: "First station" })).toHaveValue("1");
    await expect(panel.getByRole("combobox", { name: "Second station" })).toHaveValue("0");
    await expect.poll(scroll).toBe(offset);
    await expect
      .poll(async () => {
        const after = await pin.boundingBox();
        return before && after ? Math.hypot(after.x - before.x, after.y - before.y) : Infinity;
      })
      .toBeLessThan(1);
    expect(await canvas.evaluate((el, original) => el === original, original)).toBe(true);
  });
}
