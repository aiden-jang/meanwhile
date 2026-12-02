import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

for (const motion of ["reduce", "no-preference"] as const) {
  test(`the eruption keeps the world, selected minute and exact return across projections (${motion})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: motion });
    if (motion === "no-preference") await page.setViewportSize({ width: 390, height: 664 });
    await installFeeds(page, { presentation: "fresh", empty: true });
    await page.goto("/#v=explore&p=map&at=-156,-4,1.33&layers=earthquakes");
    const world = page.locator("#globe-view");
    const rail = page.locator("#chrome-rail");
    const marker = world.getByRole("button", { name: "Follow Tonga’s shockwave" });
    const pose = () => page.evaluate(() => new URLSearchParams(location.hash.slice(1)).get("at"));
    await expect(world).toHaveAttribute("aria-label", "Map");
    await expect(marker).toBeVisible();
    await expect.poll(pose).toBe("-156,-4,1.33");
    const fiji = world.getByRole("button", { name: "Descend beneath Fiji" });
    if (test.info().project.use.isMobile) {
      await expect(fiji).toBeVisible();
      await expect(marker).toBeInViewport({ ratio: 1 });
      const a = (await marker.boundingBox())!,
        b = (await fiji.boundingBox())!;
      expect(
        a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y,
      ).toBe(true);
    }
    await rail.evaluate((el) => el.scrollTo(0, 93));
    const scroll = await rail.evaluate((el) => el.scrollTop);
    const source = await pose();
    const canvas = await world.locator("canvas").elementHandle();
    const before = (await marker.boundingBox())!;
    await marker.click();
    const passage = page.getByRole("region", { name: "Tonga to Honolulu" });
    await expect(passage).toHaveAttribute("data-beat", "pressure");
    const originClearsReading = () =>
      passage.evaluate((panel) => {
        const origin = panel.querySelector<HTMLElement>(".passage-origin")!;
        const text = document.createRange();
        text.selectNodeContents(origin);
        const label = text.getBoundingClientRect();
        const card = panel.querySelector(".passage-reading")!.getBoundingClientRect();
        return (
          Number(getComputedStyle(origin).opacity) < 0.02 ||
          label.right <= card.left ||
          label.left >= card.right ||
          label.bottom <= card.top ||
          label.top >= card.bottom
        );
      });
    await expect.poll(originClearsReading).toBe(true);
    const sample = passage.getByRole("slider");
    await sample.press("End");
    await sample.press("ArrowLeft");
    await expect(passage.locator(".passage-clock")).toHaveText("09:53 UTC");
    await passage.getByRole("button", { name: "Globe", exact: true }).click();
    await expect(world).toHaveAttribute("aria-label", "Globe");
    await expect.poll(originClearsReading).toBe(true);
    await expect(sample).toHaveValue("593");
    await sample.press("Home");
    await expect(passage).toHaveAttribute("data-minute", "495");
    await passage.getByRole("button", { name: "Back", exact: true }).click();
    await expect(world).toHaveAttribute("aria-label", "Map");
    await expect(marker).toBeFocused();
    await expect.poll(pose).toBe(source);
    await expect.poll(() => rail.evaluate((el) => el.scrollTop)).toBe(scroll);
    await world.evaluate(async (el) => {
      const flight = el.getAnimations().find((animation) => animation.id === "globe-presentation");
      if (flight) await Promise.allSettled([flight.finished]);
    });
    await expect
      .poll(async () => {
        const after = await marker.boundingBox();
        return after ? Math.hypot(after.x - before.x, after.y - before.y) : Infinity;
      })
      .toBeLessThan(1);
    expect(await canvas!.evaluate((el) => el === document.querySelector("#globe-view canvas"))).toBe(true);
  });
}

test("the Honolulu record can be scrubbed when satellite imagery cannot load", async ({ page }) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.route(/\/infrared[^/]*\.webp(?:\?.*)?$/, (route) => route.abort());
  await page.goto("/#v=explore&p=map&at=-156,-4,1.33&layers=earthquakes");
  const feature = page.getByRole("button", { name: "Follow Tonga’s shockwave" });
  await feature.click();
  const passage = page.getByRole("region", { name: "Tonga to Honolulu" });
  await expect(passage.getByRole("status")).toContainText("Satellite scans unavailable");
  await expect(passage.getByRole("status")).toBeVisible();
  await passage.getByRole("slider").press("Home");
  await expect(passage.locator(".passage-clock")).toHaveText("08:15 UTC");
  await page.goBack();
  await expect(feature).toBeFocused();
});

test("Find keeps Tonga in view while scrubbing and restores the exact search", async ({ page }) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.goto("/#v=explore&p=globe&at=-168.45,-6.6,1.24&layers=earthquakes");
  const world = page.locator("#globe-view");
  const canvas = await world.locator("canvas[data-engine]").elementHandle();
  const rail = page.locator("#chrome-rail");
  await rail.evaluate((el) => el.scrollTo(0, 89));
  const railScroll = await rail.evaluate((el) => el.scrollTop);
  await page.getByRole("button", { name: "Find", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Find", exact: true });
  const search = dialog.getByRole("searchbox");
  await search.fill("Tonga");
  const result = dialog.getByRole("button", { name: "Tonga’s shockwave", exact: true });
  const pin = world.locator("[data-find-locator]:not([hidden])").getByText("Hunga Tonga");
  await expect(pin).toBeInViewport();
  await dialog.evaluate(async (panel) => {
    await Promise.allSettled(panel.getAnimations().map((motion) => motion.finished));
  });
  const source = page.url();
  const resultBox = await result.boundingBox();
  const findScroll = await dialog.evaluate((el) => el.scrollTop);
  const pinBox = await pin.boundingBox();
  await result.click();

  const passage = page.getByRole("region", { name: "Tonga to Honolulu" });
  const back = passage.getByRole("button", { name: "Back to Find" });
  await expect(passage).toHaveAttribute("data-beat", "pressure");
  const scrub = passage.getByRole("slider");
  const clock = passage.locator(".passage-clock");
  const markerClear = () =>
    passage.evaluate((panel) => {
      const origin = panel.querySelector(".passage-origin")!;
      const { x, y, width, height } = origin.querySelector("i")!.getBoundingClientRect();
      const dotX = x + width / 2;
      const dotY = y + height / 2;
      const reading = panel.querySelector(".passage-reading")!.getBoundingClientRect();
      return (
        Number(getComputedStyle(origin).opacity) > 0.5 &&
        dotX > 0 &&
        dotX < innerWidth &&
        dotY > 0 &&
        dotY < innerHeight &&
        (dotX < reading.left || dotX > reading.right || dotY < reading.top || dotY > reading.bottom)
      );
    });
  await scrub.press("Home");
  await expect(clock).toHaveText("08:15 UTC");
  await expect.poll(markerClear).toBe(true);
  await passage.getByRole("button", { name: "Map", exact: true }).click();
  await expect(world).toHaveAttribute("aria-label", "Map");
  await expect(clock).toHaveText("08:15 UTC");
  await scrub.press("End");
  await expect(clock).toHaveText("09:54 UTC");
  await expect.poll(markerClear).toBe(true);
  await back.click();

  await expect(page).toHaveURL(source);
  await expect(world).toHaveAttribute("aria-label", "Globe");
  await expect(search).toHaveValue("Tonga");
  await expect(result).toBeFocused();
  await expect.poll(() => rail.evaluate((el) => el.scrollTop)).toBe(railScroll);
  await expect.poll(() => dialog.evaluate((el) => el.scrollTop)).toBe(findScroll);
  await expect.poll(() => result.boundingBox()).toEqual(resultBox);
  await expect.poll(() => pin.boundingBox()).toEqual(pinBox);
  expect(await canvas!.evaluate((el) => el === document.querySelector("#globe-view canvas"))).toBe(true);
});
