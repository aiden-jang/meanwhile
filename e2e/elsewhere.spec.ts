import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  test(`Elsewhere shares the Cinema index, adjusts clocks and restores the globe at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await installFeeds(page, { presentation: "fresh" });
    await page.goto("/");
    await page.getByRole("button", { name: "Illustrated films", exact: true }).click();
    const cinema = page.getByRole("dialog", { name: "Meanwhile Cinema" });
    const button = (name: string) => cinema.getByRole("button", { name, exact: true });
    async function choose(name: RegExp) {
      await button("All scenes").click();
      await cinema.getByRole("region", { name: "Cinema scenes" }).getByRole("button", { name }).click();
    }
    await choose(/Two worlds/);
    const ny = cinema.getByRole("slider", { name: "Local time in New York" });
    await button("Noon").click();
    await expect(ny).toHaveValue("720");
    await button("Swap city positions").click();
    await expect(button("Swap city positions")).toHaveAttribute("aria-pressed", "true");
    await button("Scene notes").click();
    await expect(cinema.getByText(/13 hours ahead/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button("Scene notes")).toBeFocused();
    await ny.focus();
    await page.keyboard.press("ArrowRight");
    await expect(ny).toHaveValue("721");
    await choose(/24 hours on Earth/);
    await button("12:00").click();
    await expect(cinema.getByRole("slider", { name: "Time in UTC" })).toHaveValue("720");
    await button("All scenes").focus();
    await page.keyboard.press("ArrowRight");
    await button("Tokyo").click();
    await expect(cinema.getByRole("slider", { name: "Distance along route" })).toHaveValue("1000");
    await expect(button("Replay")).toBeVisible();
    await choose(/My Earth/);
    await cinema.getByRole("button", { name: /Tokyo/ }).click();
    await button("Save to My Earth").click();
    await choose(/Since you left/);
    await button("Next moment").click();
    await expect(cinema.getByText(/Lightning lit/)).toBeVisible();
    await choose(/My Earth/);
    await expect(button("Saved to My Earth")).toHaveAttribute("aria-pressed", "true");
    await choose(/Atmospheric audio/);
    await button("Ocean").click();
    await expect(cinema.getByRole("heading", { name: "Open water" })).toBeVisible();
    await expect(button("Play sound")).toBeVisible();
    await button("Play sound").click();
    await expect(button("Pause sound")).toBeVisible();
    await button("Scene notes").click();
    await button("Back to scene").click();
    await expect(button("Play sound")).toBeVisible();
    await choose(/Planetary screensaver/);
    await expect(cinema.locator(".orbit-disc")).toHaveAttribute("data-painted", "true");
    await button("Hide controls").click();
    await expect(button("Close Cinema")).toBeHidden();
    await button("Show controls").click();
    await expect(button("Hide controls")).toBeVisible();
    await choose(/Living postcards/);
    await button("Postcard format 4:5").click();
    await expect(button("Postcard format 4:5")).toHaveAttribute("aria-pressed", "true");
    const download = page.waitForEvent("download");
    await button("Save postcard").click();
    expect((await download).suggestedFilename()).toMatch(/\.html$/);
    await button("Close Cinema").click();
    await expect(cinema).toBeHidden();
    await expect(page.getByRole("button", { name: "Illustrated films", exact: true })).toBeFocused();
    await page.goForward();
    await expect(button("Save postcard")).toBeVisible();
  });
}
