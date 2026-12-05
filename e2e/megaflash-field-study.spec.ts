import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

for (const projection of ["Globe", "Map"] as const) {
  test(`the optical study inspects sampled windows and returns to its ${projection} reading`, async ({
    page,
    isMobile,
  }) => {
    await installFeeds(page, { presentation: "fresh", empty: true });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const selected = Date.parse("2017-10-22T08:56:49.084Z");
    await page.goto(
      `/#v=observe&p=${projection.toLowerCase()}&story=megaflash&chapter=inspect&t=${selected}`,
    );
    const panel = page.getByRole("region", { name: "Megaflash", exact: true });
    const opener = panel.getByRole("button", { name: "Watch the flash" });
    const time = panel.getByRole("slider", { name: "Scrub the flash" });
    const pin = panel.getByRole("button", { name: "Across the Plains, 3.25 s" });
    const canvas = page.locator("#globe-view canvas[data-engine]");
    const prior = await canvas.elementHandle();
    const rail = panel.locator("#observatory-intro");
    await expect(pin).toBeVisible();
    await expect(time).toHaveValue("13");
    await opener.focus();
    await rail.evaluate((el) => {
      el.scrollTop = 14;
    });
    const scroll = await rail.evaluate((el) => el.scrollTop);
    const box = await pin.boundingBox();
    await opener[isMobile ? "tap" : "click"]();
    const study = page.getByRole("region", { name: "Megaflash optical study" });
    const slider = study.getByRole("slider", { name: "Inspect optical windows" });
    await expect(slider).toHaveValue("0");
    await expect(study.getByRole("button", { name: "Play optical trace" })).toBeVisible();
    const flip = projection === "Map" ? "Globe" : "Map";
    for (const name of [projection, flip]) {
      const button = study.getByRole("button", { name, exact: true });
      if (name !== projection) await button[isMobile ? "tap" : "click"]();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      const dallas = study.locator(".flash-study-city").filter({ hasText: "Dallas" }).locator("b");
      const kansas = study.locator(".flash-study-city").filter({ hasText: "Kansas City" }).locator("b");
      await expect(dallas).toBeInViewport({ ratio: 1 });
      await expect(kansas).toBeInViewport({ ratio: 1 });
      const city = await kansas.boundingBox();
      const range = await slider.boundingBox();
      if (!range || !city) throw Error("Missing optical study geography or timeline");
      const y = range.y + range.height / 2;
      const x = (fraction: number) => range.x + fraction * range.width;
      if (isMobile) await page.touchscreen.tap(x(0.15), y);
      else await page.mouse.click(x(0.15), y);
      await page.mouse.move(x(0.15), y);
      await page.mouse.down();
      await page.mouse.move(x(0.78), y, { steps: 15 });
      await page.mouse.up();
      await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(20);
      await slider.press("Home");
      await slider.press("ArrowRight");
      await expect(slider).toHaveAttribute("aria-valuetext", "0.25 to 0.50 seconds, 59 trace samples");
      await expect.poll(() => kansas.boundingBox()).toEqual(city);
    }
    await page.goBack();
    await expect(study).toBeHidden();
    await expect(opener).toBeFocused();
    await expect(time).toHaveValue("13");
    await expect(panel.getByRole("button", { name: projection, exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect.poll(() => rail.evaluate((el) => el.scrollTop)).toBe(scroll);
    await expect
      .poll(async () => {
        const after = await pin.boundingBox();
        return after && box ? Math.hypot(after.x - box.x, after.y - box.y) : Infinity;
      })
      .toBeLessThan(1);
    expect(await canvas.evaluate((node, original) => node === original, prior)).toBe(true);
  });
}

test("the optical clock runs at observed pace and stops at 7.39 s", async ({ page }) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#v=observe&story=megaflash&chapter=inspect");
  await page.getByRole("button", { name: "Watch the flash" }).click();
  const study = page.getByRole("region", { name: "Megaflash optical study" });
  const drift = study.locator("output").evaluate(
    (output) =>
      new Promise<number>((resolve) => {
        let start: { at: number; wall: number } | undefined;
        // Match each displayed reading to its animation frame, even when software rendering delays the test.
        const observer = new MutationObserver(() => {
          const at = Number.parseFloat(output.textContent ?? "");
          const wall = Number(document.timeline.currentTime) / 1000;
          if (!start && at > 0.35 && at < 3.1) start = { at, wall };
          else if (start && at > 3.1 && at < 7.39) {
            observer.disconnect();
            resolve(Math.abs(wall - start.wall - (at - start.at)));
          }
        });
        observer.observe(output, { childList: true, characterData: true, subtree: true });
      }),
  );
  const [error] = await Promise.all([
    drift,
    study.getByRole("button", { name: "Play optical trace" }).click(),
  ]);
  expect(error).toBeLessThan(0.3);
  await expect(study.getByRole("button", { name: "Replay optical trace" })).toBeVisible();
  await expect(study.locator("output")).toHaveText("7.39 s");
  await expect(study.getByText("1,129 samples")).toBeVisible();
});

test("Back returns from the optical study to the open detection report", async ({ page }) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#v=observe&story=megaflash&chapter=inspect&t=1508662609084");
  const panel = page.getByRole("region", { name: "Megaflash", exact: true });
  await panel.getByRole("button", { name: "Inspect this window" }).click();
  const report = panel.getByRole("region", { name: "Optical detection window" });
  await expect(report.getByText("3.25–3.50 s")).toBeVisible();
  const opener = panel.getByRole("button", { name: "Watch the flash" });
  await opener.click();
  const range = page.getByRole("slider", { name: "Inspect optical windows" });
  await range.press("End");
  await page.goBack();
  await expect(opener).toBeFocused();
  await expect(report.getByText("3.25–3.50 s")).toBeVisible();
  await panel.getByRole("button", { name: "Back to flash" }).click();
  await expect(panel.getByRole("slider", { name: "Scrub the flash" })).toHaveValue("13");
});
