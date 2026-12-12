import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

test("the landing highlight opens the same agency report in Explore", async ({ page }) => {
  const now = Date.now();
  const time = now - 2 * 3_600_000;
  const usgs = [
    {
      id: "landing-highlight",
      properties: {
        mag: 5.4,
        magType: "mww",
        type: "earthquake",
        place: "Near The East Coast Of Honshu, Japan",
        time,
        updated: now,
      },
      geometry: { coordinates: [141, 38, 26] },
    },
  ];
  await page.setViewportSize({ width: 390, height: 844 });
  await installFeeds(page, { now, presentation: "fresh", usgs, empty: true });
  await page.goto("/#v=observe&layers=earthquakes");
  const shortcut = page.getByRole("button", { name: /Open earthquake report/ });
  await expect(shortcut).toBeInViewport({ ratio: 1 });
  await expect(shortcut).toContainText("M 5.4");
  await expect(shortcut).toContainText("Honshu, Japan · east coast");
  await expect(shortcut).toContainText("USGS · mww");
  await expect(shortcut.locator("time")).toHaveAttribute("datetime", new Date(time).toISOString());
  await shortcut.click();
  await expect(page.getByRole("complementary", { name: "Pinned earthquake" })).toContainText(/Honshu/i);
  await expect
    .poll(() => {
      const hash = new URLSearchParams(new URL(page.url()).hash.slice(1));
      return [hash.get("v"), hash.get("e")];
    })
    .toEqual(["explore", "usgs:landing-highlight"]);
});

test("the landing keeps a route to Explore when the feeds report no earthquakes", async ({ page }) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: /^Feed status,.*7\/7 available|^Feed status,.*All feeds available/ }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Open earthquake report/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Earth Live layers", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Layers", exact: true })).toBeVisible();
});
