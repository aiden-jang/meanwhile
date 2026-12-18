import { expect, test } from "@playwright/test";
import { installFeeds, openLayer } from "./feeds";

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 320, height: 568 },
]) {
  test(`Find and Saved restore a report after the feed drops it at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const now = Date.now();
    const usgs = Array.from({ length: 12 }, (_, index) => {
      const time = now - (index + 1) * 600_000;
      return {
        id: `ridge-${index}`,
        properties: {
          place: `Kermadec Ridge ${index + 1}`,
          mag: 4.2,
          magType: "ml",
          type: "earthquake",
          time,
          updated: time,
        },
        geometry: { type: "Point", coordinates: [-177.5, -30.5, 21] },
      };
    });
    await installFeeds(page, { empty: true, usgs });
    await page.goto("/#v=explore&p=map&at=-74,40,1.5");
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const dialog = page.getByRole("dialog", { name: "Find", exact: true });
    const search = dialog.getByRole("searchbox");
    const reports = dialog.getByRole("region", { name: "Reports", exact: true });
    const camera = () =>
      new URLSearchParams(new URL(page.url()).hash.slice(1)).get("at")?.split(",").slice(0, 2);
    await button("Find").click();
    await search.fill("Fixture");
    for (const [kind, agency] of [
      ["Cyclone", "JTWC"],
      ["Wildfire", "EFFIS"],
      ["Flood", "DFO"],
      ["Volcano", "GVP"],
    ] as const) {
      const result = reports.getByRole("button").filter({ hasText: agency });
      await expect(result).toContainText(kind);
      await expect(result).toContainText("GDACS");
      await expect(result).toContainText("UTC");
    }
    await search.fill("Kermadec Ridge");
    const row = reports.getByRole("button").filter({ hasText: "Kermadec Ridge 12" });
    await expect(row).toContainText("Earthquake");
    await expect(row).toContainText("USGS");
    await expect(row).toContainText(/ml 4\.2/i);
    const title = page.locator("#hazard-report-title");
    if (viewport.width === 320) {
      const first = reports.getByRole("button").first();
      await search.press("Enter");
      await expect(title).toHaveText("Kermadec Ridge 1");
      await expect(title).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(first).toBeFocused();
      await expect.poll(() => dialog.evaluate((el) => el.scrollTop)).toBe(0);
    }
    await row.scrollIntoViewIfNeeded();
    const scroll = await dialog.evaluate((el) => el.scrollTop);
    expect(scroll).toBeGreaterThan(0);
    await row.click();
    const time = page.locator(".report-inspector time");
    const origin = new Date(usgs[11]!.properties.time).toISOString();
    await expect(title).toHaveText("Kermadec Ridge 12");
    await expect(title).toBeFocused();
    await expect(time).toHaveAttribute("datetime", origin);
    await expect.poll(camera).toEqual(["-177.5", "-30.5"]);
    await button("Save report").click();
    await expect(button("Report saved")).toBeVisible();
    if (viewport.width === 320) await button("Back to Find").click();
    else await page.goBack();
    await expect(search).toHaveValue("Kermadec Ridge");
    await expect(row).toBeFocused();
    await expect.poll(() => dialog.evaluate((el) => el.scrollTop)).toBe(scroll);
    await expect.poll(camera).toEqual(["-74", "40"]);

    await page.route(/all_(hour|day|week|month)\.geojson/, (route) =>
      route.fulfill({ json: { features: [] } }),
    );
    await page.reload();
    await button("Saved observations and recent visits").click();
    const collection = page.getByRole("dialog", { name: "Saved observations", exact: true });
    const entry = collection.getByRole("button", {
      name: /^Open saved report Earthquake Kermadec Ridge 12 ml 4\.2 USGS/i,
    });
    await expect(entry).toContainText(/ml 4\.2/i);
    await expect(entry).toContainText("USGS");
    await entry.click();
    await expect(title).toHaveText("Kermadec Ridge 12");
    await expect(title).toBeFocused();
    await expect(time).toHaveAttribute("datetime", origin);
    await expect.poll(camera).toEqual(["-177.5", "-30.5"]);
    await button("Back to Saved").click();
    await expect(entry).toBeFocused();
    await collection.getByRole("button", { name: /^Remove saved report Kermadec Ridge 12/ }).click();
    await expect(entry).toHaveCount(0);
    await collection.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(entry).toBeVisible();
  });
}

test("a wildfire kept from the inspector is searchable by place after the feed changes", async ({ page }) => {
  await installFeeds(page, { empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#v=explore&layers=fires");
  await openLayer(page, "Wildfires");
  await page.locator('[data-hazard-row="fire:9003"]').click();
  const reading = page.locator(".report-reading");
  await reading.getByRole("button", { name: "Save report", exact: true }).click();
  await expect(reading.getByRole("button", { name: "Report saved", exact: true })).toBeVisible();
  await page.route(/geteventlist.*eventlist=WF/, (route) =>
    route.fulfill({ json: { type: "FeatureCollection", features: [] } }),
  );
  await reading.getByRole("button", { name: /Back to reports/ }).click();
  await expect(page.locator('[data-hazard-row="fire:9003"]')).toBeFocused();
  await page.reload();
  await openLayer(page, "Wildfires");
  await expect(page.locator(".layer-inspector-heading")).toContainText("No matching reports");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Find", exact: true });
  await dialog.getByRole("searchbox").fill("Fixtureland");
  const row = dialog
    .getByRole("region", { name: "Reports" })
    .getByRole("button")
    .filter({ hasText: "EFFIS" });
  await expect(row).toContainText("Saved");
  await expect(row).toContainText("4,200 ha");
  await row.click();
  await expect(page.locator("#hazard-report-title")).toHaveText("Fixtureland");
});

test("Saved discloses a temporary report when the browser refuses storage", async ({ page }) => {
  await page.addInitScript(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "meanwhile.user.hazard-reports-v1") throw new DOMException("Denied", "QuotaExceededError");
      set.call(this, key, value);
    };
  });
  await installFeeds(page, { empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#v=explore&layers=fires");
  await openLayer(page, "Wildfires");
  await page.locator('[data-hazard-row="fire:9003"]').click();
  const reading = page.locator(".report-reading");
  await reading.getByRole("button", { name: "Save report", exact: true }).click();
  await expect(reading).toContainText("Saved for this visit.");
  await reading.getByRole("button", { name: /Back to reports/ }).click();
  await page.getByRole("button", { name: "Saved observations and recent visits" }).click();
  const saved = page.getByRole("dialog", { name: "Saved observations", exact: true });
  await expect(saved).toContainText("Report changes last only for this visit.");
  await expect(saved.getByRole("button", { name: /^Open saved report Wildfire Fixtureland/ })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Saved observations and recent visits" }).click();
  await expect(saved).toBeVisible();
  await expect(saved.getByRole("region", { name: "Saved reports" })).toHaveCount(0);
});
