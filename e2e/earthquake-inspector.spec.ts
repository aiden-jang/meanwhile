import { expect, test } from "@playwright/test";
import {
  openEarthquakeTools,
  openFullReport,
  openNearbyEarthquakes,
  reportButtons,
} from "./earthquakeInspector";
import { installFeeds, openLayer } from "./feeds";

for (const viewport of [
  { width: 1440, height: 900, visible: 5 },
  { width: 390, height: 844, visible: 3 },
]) {
  test(`recent earthquake reports stay distinct at ${viewport.width}px`, async ({ page }) => {
    const now = Date.now();
    const place = "9 km WSW of Manhattan Beach, CA";
    const events = Array.from({ length: 6 }, (_, i) => ({
      id: `report-${i}`,
      properties: {
        mag: i === 0 ? 2.18 : 3.4,
        place: i < 2 ? place : `Other location ${i}`,
        time: now - (i + 1) * 600_000,
        updated: now,
        magType: "ml",
        type: "earthquake",
      },
      geometry: { coordinates: [i === 0 ? -118.5 : -118.55, 33.88, i === 0 ? 10.57 : 20.4] },
    }));
    const counterpart = {
      unid: "recent-emsc",
      lat: 33.89,
      lon: -118.49,
      depth: 13.8,
      mag: 2.4,
      magtype: "mb",
      time: new Date(events[0]!.properties.time + 7_000).toISOString(),
      flynn_region: "SOUTHERN CALIFORNIA",
      evtype: "ke",
    };
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await installFeeds(page, { now, usgs: events, empty: true });
    await page.route("**/www.seismicportal.eu/fdsnws/event/1/query**", (route) =>
      route.fulfill({ json: { features: [{ properties: counterpart }] } }),
    );
    await page.goto("/#v=explore&layers=earthquakes");
    await openLayer(page);

    const rows = reportButtons(page);
    await expect(rows).toHaveCount(5);
    await expect(rows.nth(viewport.visible - 1)).toBeInViewport({ ratio: 1 });
    await page.getByRole("button", { name: "More reports" }).click();
    await expect(rows).toHaveCount(6);
    await expect(rows.nth(5)).toBeFocused();

    await page.getByRole("button", { name: "Filter recent reports" }).click();
    await page.getByRole("searchbox", { name: "Find recent reports by place" }).fill("manhattan");
    await expect(rows).toHaveCount(2);
    await rows.nth(0).click();
    const facts = page.locator('#recent-earthquakes li:has(> button[aria-expanded="true"]) dl');
    const field = (name: string) => new URLSearchParams(new URL(page.url()).hash.slice(1)).get(name);
    await expect(facts).toContainText(/USGS reading\s*ml\s*2\.2.*10\.6 km/i);
    await expect(facts).toContainText(/EMSC reading\s*mb\s*2\.4.*13\.8 km/i);
    await expect(facts.locator("time").first()).toHaveAttribute(
      "datetime",
      new Date(events[0]!.properties.time).toISOString(),
    );
    await expect(
      facts.getByText("EMSC reading", { exact: true }).locator("..").locator("time"),
    ).toHaveAttribute("datetime", counterpart.time);
    await expect(page.locator(".zone-panel")).toBeHidden();
    await expect.poll(() => field("e")).toBe("usgs:report-0");

    await openFullReport(page);
    const report = page.getByRole("complementary", { name: "Pinned earthquake" });
    const timeline = report.getByRole("figure", { name: "Nearby events by time and magnitude" });
    const section = report.getByRole("button", { name: "Show depth cross-section" });
    const sources = report.locator("summary").filter({ hasText: "Source details" });
    await expect(report.getByRole("button", { name: "Close", exact: true })).toBeFocused();
    await expect(timeline).toBeInViewport({ ratio: 1 });
    await expect(section).toBeInViewport({ ratio: 1 });
    expect((await timeline.boundingBox())!.y).toBeLessThan((await section.boundingBox())!.y);
    expect((await section.boundingBox())!.y).toBeLessThan((await sources.boundingBox())!.y);
    await expect(sources).toContainText(/USGS.*EMSC/);
    const agencyReadings = report.locator(".agency-reading");
    await expect(agencyReadings).toHaveCount(2);
    await expect(agencyReadings.first()).toBeHidden();
    await sources.press("Enter");
    await expect(agencyReadings.filter({ hasText: "USGS" })).toContainText(/M 2\.2 ml/i);
    await expect(agencyReadings.filter({ hasText: "EMSC" })).toContainText(/M 2\.4 mb/i);
    await expect(agencyReadings.last()).toBeVisible();
    await report.getByRole("button", { name: "Close", exact: true }).click();
    await expect(rows.first()).toBeFocused();

    await rows.first().press("ArrowDown");
    await expect(rows.nth(1)).toBeFocused();
    await rows.nth(1).press("Enter");
    await expect(facts).toContainText(/USGS reading\s*ml\s*3\.4.*20\.4 km/i);
    await expect(facts).not.toContainText("EMSC");
    await expect.poll(() => field("e")).toBe("usgs:report-1");
    await expect.poll(() => field("at")?.split(",").slice(0, 2)).toEqual(["-118.55", "33.88"]);
    await rows.nth(1).press("Escape");
    await expect(rows.nth(1)).toHaveAttribute("aria-expanded", "false");
    await expect(rows.nth(1)).toBeFocused();

    await openNearbyEarthquakes(page);
    await expect(page.getByText(/^Within 500 km of view center/)).toBeVisible();
    await openEarthquakeTools(page);
    await expect(page.getByRole("slider", { name: "Time in the window" })).toBeVisible();
  });
}
