import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

for (const projection of ["Globe", "Map"] as const) {
  test(`Florida Keys scrubs the archived reef pixel in ${projection} and restores Find`, async ({
    page,
    hasTouch,
  }) => {
    await installFeeds(page, { presentation: "fresh" });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/#v=explore&p=${projection.toLowerCase()}&at=-77.3,22.7,1.6&layers=earthquakes`);
    const canvas = page.locator("#globe-view canvas[data-engine]");
    await expect(canvas).toBeVisible();
    const world = await canvas.elementHandle();
    const pose = () =>
      page.evaluate(() => {
        const hash = new URLSearchParams(location.hash.slice(1));
        return [hash.get("at"), hash.get("p"), hash.get("layers")];
      });
    const before = await pose();
    await page.getByRole("button", { name: "Find", exact: true }).click();
    const find = page.getByRole("dialog", { name: "Find" }),
      search = find.getByRole("searchbox");
    await search.fill("Florida Keys");
    const hit = find.getByRole("button", { name: /Heat off the Florida Keys/ });
    const departure = hit.evaluate(
      (b) =>
        new Promise<number>((resolve) =>
          b.addEventListener("click", () => resolve(b.closest("dialog")!.scrollTop), {
            once: true,
            capture: true,
          }),
        ),
    );
    await hit.click();
    const scroll = await departure;
    const panel = page.getByRole("region", { name: "Reef Heat", exact: true });
    await expect(panel.getByRole("combobox", { name: "Heat stress" })).toHaveValue("2023 archive");
    await expect(panel.getByRole("button", { name: projection, exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const track = panel.locator(".reef-touch");
    await expect(panel.locator("[data-reef-record]")).toHaveAttribute("transform", /^translate/);
    const box = await track.boundingBox();
    expect(box).toBeTruthy();
    const target = { position: { x: 3 + ((box!.width - 6) * 16) / 19, y: box!.height / 2 } };
    if (hasTouch) await track.tap(target);
    else await track.click(target);
    await expect(panel.getByRole("slider", { name: "Observation time" })).toHaveValue("16");
    await expect(panel.locator(".reef-value")).toHaveText("15.0 °C-weeks");
    const at = Date.parse("2023-09-21T12:00:00Z").toString();
    await expect(panel.locator(".reef-record")).toHaveAttribute("data-reading-at", at);
    await panel.getByRole("button", { name: projection === "Map" ? "Globe" : "Map", exact: true }).click();
    await expect(panel.locator(".reef-record")).toHaveAttribute("data-reading-at", at);
    if (projection === "Map") await page.goBack();
    else await panel.getByRole("button", { name: /Back/ }).first().click();
    await expect(hit).toBeFocused();
    await expect(search).toHaveValue("Florida Keys");
    expect(await find.evaluate((e) => e.scrollTop)).toBe(scroll);
    await find.getByRole("button", { name: "Close Find" }).click();
    await expect.poll(pose).toEqual(before);
    expect(await canvas.evaluate((el, previous) => previous === el, world)).toBe(true);
  });
}
