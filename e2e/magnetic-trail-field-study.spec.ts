import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

for (const projection of ["Globe", "Map"] as const) {
  test(`Modelled pole follows the Arctic trail in ${projection} and returns to its catalogue row`, async ({
    page,
    hasTouch,
  }) => {
    await installFeeds(page, { presentation: "fresh", empty: true });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(
      `/#v=explore&catalogue=all&p=${projection.toLowerCase()}&at=-72.4,32.6,1.73&layers=earthquakes`,
    );
    const rail = page.locator("#chrome-rail"),
      entry = rail.locator("#open-story-north");
    await expect(entry).toBeEnabled();
    const canvas = page.locator("#globe-view canvas[data-engine]"),
      original = await canvas.elementHandle();
    await entry.scrollIntoViewIfNeeded();
    await entry.focus();
    const screenRow = () =>
      entry.evaluate(
        (el) => el.getBoundingClientRect().top - el.closest("#chrome-rail")!.getBoundingClientRect().top,
      );
    const card = page.getByRole("group", { name: "Story location preview" });
    await expect(card).toContainText("Canadian Arctic");
    const departure = await screenRow();
    await entry.click();
    const story = page.getByRole("region", { name: "Wandering North", exact: true });
    const track = story.getByRole("slider", { name: "Magnetic pole year" });
    await expect(track).toHaveAttribute("d", /L/);
    const hit = await track.evaluate((el) => {
      const line = el as unknown as SVGPathElement,
        box = line.ownerSVGElement!.getBoundingClientRect();
      const point = line.getPointAtLength(line.getTotalLength() * 0.64);
      return { x: box.left + point.x, y: box.top + point.y };
    });
    if (hasTouch) await page.touchscreen.tap(hit.x, hit.y);
    else await page.mouse.click(hit.x, hit.y);
    await expect.poll(async () => Number(await track.getAttribute("aria-valuenow"))).toBeGreaterThan(1900);
    await track.focus();
    await page.keyboard.press("Home");
    await page.keyboard.press("ArrowRight");
    await expect(track).toHaveAttribute("aria-valuenow", "1901");
    const cursor = story.locator("[data-active]");
    await expect(cursor).toHaveAttribute("transform", /^translate/);
    await story.getByRole("button", { name: projection === "Globe" ? "Map" : "Globe", exact: true }).click();
    await expect(track).toHaveAttribute("aria-valuenow", "1901");
    await expect(story.locator("#earth-story-time")).toHaveValue("1");
    if (projection === "Globe") await story.getByRole("button", { name: /Back/ }).first().click();
    else await page.goBack();
    await expect(entry).toBeFocused();
    if (hasTouch) {
      // WebKit can replay its last touch position as mouse hover after focus has been restored.
      await rail
        .locator("#open-story-drifter")
        .dispatchEvent("pointerover", { pointerType: "mouse", bubbles: true });
    }
    await expect(card).toContainText("Canadian Arctic");
    await expect(card.locator(".discovery-pin")).toHaveAttribute("data-lat", "77");
    await expect.poll(async () => Math.abs((await screenRow()) - departure)).toBeLessThanOrEqual(1);
    await expect
      .poll(() => page.evaluate(() => new URLSearchParams(location.hash.slice(1)).get("at")))
      .toBe("-72.4,32.6,1.73");
    await expect
      .poll(() => page.evaluate(() => new URLSearchParams(location.hash.slice(1)).get("p")))
      .toBe(projection.toLowerCase());
    expect(
      await original!.evaluate((el) => el === document.querySelector("#globe-view canvas[data-engine]")),
    ).toBe(true);
  });
}
