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

test("a long earthquake location leaves both phone story actions clear of the footer", async ({ page }) => {
  const now = Date.now();
  const place = "Rat Islands, Aleutian Islands, Alaska";
  const usgs = [
    {
      id: "landing-long-name",
      properties: {
        mag: 5.7,
        magType: "mww",
        type: "earthquake",
        place,
        time: now - 19 * 3_600_000,
        updated: now,
      },
      geometry: { coordinates: [178, 51, 26] },
    },
  ];
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page, { now, presentation: "fresh", usgs, empty: true });
  await page.goto("/#v=observe&layers=earthquakes");
  const location = page.locator(".landing-report-copy strong");
  await expect(location).toHaveText(place);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  for (const [width, height] of [
    [390, 844],
    [375, 667],
    [320, 640],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(location).toBeInViewport({ ratio: 1 });
    expect(await location.evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
    const stories = page.locator(".landing-stories");
    const card = (await stories.locator(".landing-story").boundingBox())!;
    const footer = (await page.locator(".creator-credit").boundingBox())!;
    expect(card.width).toBeCloseTo((await stories.boundingBox())!.width, 0);
    for (const name of ["Illustrated films", "All stories"]) {
      const action = stories.getByRole("button", { name, exact: true });
      await expect(action).toBeInViewport({ ratio: 1 });
      const bounds = (await action.boundingBox())!;
      expect(bounds.y).toBeGreaterThanOrEqual(card.y + card.height);
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(footer.y);
    }
  }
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
