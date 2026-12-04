import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

for (const projection of ["Globe", "Map"] as const) {
  test(`Pacific buoys preserve the measured sample on ${projection} and return to Find`, async ({ page }) => {
    await installFeeds(page, { presentation: "fresh" });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/#v=explore&p=${projection.toLowerCase()}&at=-96,-6,1.60&layers=earthquakes`);
    const canvas = page.locator("#globe-view canvas[data-engine]");
    await expect(canvas).toBeVisible();
    const original = await canvas.elementHandle();
    const url = page.url();
    await page.getByRole("button", { name: "Find", exact: true }).click();
    const find = page.getByRole("dialog", { name: "Find" });
    const query = find.getByRole("searchbox");
    await query.fill("tsunami");
    const result = find.getByRole("button", { name: /Tsunami Arrival/ });
    await result.click();
    const study = page.getByRole("region", { name: "Tsunami Arrival" });
    await study.getByRole("button", { name: "Inspect Off Panama buoy" }).click();
    await study.getByRole("button", { name: "Modeled arrival · 8 h" }).click();
    const trace = study.getByRole("slider", { name: "Scrub buoy record" });
    await expect(trace).toHaveValue("480");
    await trace.focus();
    await trace.press("ArrowRight");
    const reading = await trace.getAttribute("aria-valuetext");
    const stamp = await study.locator(".dart-readout").innerText();
    await study.getByRole("button", { name: projection === "Globe" ? "Map" : "Globe", exact: true }).click();
    await expect(study).toHaveAttribute("data-ready", "true");
    await expect(trace).toHaveValue("481");
    await expect(trace).toHaveAttribute("aria-valuetext", reading!);
    await expect(study.locator(".dart-readout")).toHaveText(stamp, { useInnerText: true });
    await trace.focus();
    await trace.press("End");
    await expect(study.locator(".dart-readout")).toContainText("28 Feb");
    await expect(trace).toHaveAttribute("aria-valuetext", /28 Feb/);
    if (projection === "Globe") await study.getByRole("button", { name: /Back/ }).click();
    else await page.goBack();
    await expect(query).toHaveValue("tsunami");
    await expect(result).toBeFocused();
    await find.getByRole("button", { name: "Close Find" }).click();
    await expect.poll(() => page.url()).toBe(url);
    expect(await canvas.evaluate((node, original) => node === original, original)).toBe(true);
  });
}
