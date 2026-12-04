import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

for (const projection of ["Globe", "Map"] as const) {
  test(`Luxor opens in ${projection} from Find and returns to the same place`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await installFeeds(page, { presentation: "fresh" });
    await page.goto(`/#v=explore&p=${projection.toLowerCase()}&at=30.2,27.1,1.8&layers=earthquakes`);
    const canvas = page.locator("#globe-view canvas[data-engine]");
    await expect(canvas).toBeVisible({ timeout: 30_000 });
    const original = await canvas.elementHandle();
    const location = () =>
      page.evaluate(() => {
        const params = new URLSearchParams(window.location.hash.slice(1));
        return [params.get("at"), params.get("p"), params.get("layers")];
      });
    const before = await location();
    await page.getByRole("button", { name: "Find", exact: true }).click();
    const find = page.getByRole("dialog", { name: "Find" });
    const search = find.getByRole("searchbox");
    await search.fill("Lux");
    const result = find.getByRole("button", { name: /Total eclipse over Luxor/ });
    await expect(result).toBeVisible();
    await search.fill("Luxor");
    // Pointer activation can scroll the keyboard-open sheet before the browser delivers the click.
    // Compare against the exact scroll the visitor leaves at that moment.
    const departure = result.evaluate(
      (button) =>
        new Promise<number>((resolve) => {
          button.addEventListener("click", () => resolve(button.closest("dialog")!.scrollTop), {
            capture: true,
            once: true,
          });
        }),
    );
    await result.click();
    const scroll = await departure;
    const crossing = page.getByRole("region", { name: "Luxor eclipse crossing" });
    await expect(crossing.getByRole("button", { name: projection, exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(crossing.locator(".luxor-pin")).toHaveCSS("visibility", "visible");
    await crossing.getByRole("button", { name: /Totality ·/ }).click();
    await expect(crossing).toHaveAttribute("data-total", "true");
    const time = await crossing.getByRole("slider").inputValue();
    const other = projection === "Map" ? "Globe" : "Map";
    await crossing.getByRole("button", { name: other, exact: true }).click();
    await expect(crossing).toHaveAttribute("data-ready", "true");
    await expect(crossing.getByRole("slider")).toHaveValue(time);
    await crossing.getByRole("slider").focus();
    await page.keyboard.press("End");
    await expect(crossing).toContainText("After totality");
    if (projection === "Map") await page.goBack();
    else await crossing.getByRole("button", { name: /Back/ }).click();
    await expect(search).toHaveValue("Luxor");
    await expect(result).toBeFocused();
    expect(await find.evaluate((panel) => panel.scrollTop)).toBe(scroll);
    await find.getByRole("button", { name: "Close Find" }).click();
    await expect.poll(location).toEqual(before);
    expect(await canvas.evaluate((current, previous) => current === previous, original)).toBe(true);
  });
}
