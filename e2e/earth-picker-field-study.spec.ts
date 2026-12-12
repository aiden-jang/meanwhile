import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { installFeeds } from "./feeds";

async function radarWindow(page: Page) {
  await installFeeds(page, { presentation: "fresh", empty: true, radar: "default" });
  const now = Math.floor(Date.now() / 600_000) * 600;
  let scans = [now - 1200, now - 600, now];
  await page.route("https://api.rainviewer.com/public/weather-maps.json", (route) =>
    route.fulfill({
      json: {
        host: "https://tilecache.rainviewer.com",
        radar: {
          past: scans.map((time) => ({
            time,
            path: `/v2/radar/${time}`,
          })),
        },
      },
    }),
  );
  await page.route("https://tilecache.rainviewer.com/**", (route) =>
    route.fulfill({
      contentType: "image/png",
      body: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGOQW///PwAFhwLMAV5hdQAAAABJRU5ErkJggg==",
        "base64",
      ),
    }),
  );
  return {
    now,
    advance: () => scans.push(now + 600),
    roll: () => (scans = [now + 600, now + 1200, now + 1800]),
  };
}

for (const story of ["Rainbelt", "Megaflash"] as const) {
  for (const projection of ["Globe", "Map"] as const) {
    test(`Earth stories returns from ${story} to the exact ${projection} layer reading`, async ({
      page,
      isMobile,
    }) => {
      const radar = await radarWindow(page);
      if (!isMobile) await page.setViewportSize({ width: 1280, height: 720 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      const rain = story === "Rainbelt";
      const param = (key: string) => new URLSearchParams(new URL(page.url()).hash.slice(1)).get(key);
      const at = rain ? "-124.7,38.6,3.12" : "-96.8,35.6,3.45";
      await page.goto(`/#v=explore&p=${projection.toLowerCase()}&at=${at}&layers=radar,earthquakes`);
      await page.locator("#inspect-radar").click();
      const reading = page.getByRole("slider", { name: "Radar scan time" });
      await expect(reading).toHaveAttribute("max", "2");
      if (rain) await reading.fill("1");
      const time = await reading.getAttribute("aria-valuetext");
      const stamp = rain ? radar.now - 600 : radar.now;
      const canvas = page.locator("#globe-view canvas[data-engine]");
      const sameCanvas = await canvas.elementHandle();
      const rail = page.locator("#chrome-rail");
      const opener = page.getByRole("button", { name: "Earth stories", exact: true });
      await opener.focus();
      const scroll = await rail.evaluate((el) => ((el.scrollTop = 28), el.scrollTop));
      expect(scroll).toBe(28);
      const height = await rail.evaluate((el) => el.getBoundingClientRect().height);
      const picker = page.getByRole("region", { name: "Earth stories", exact: true });
      await opener.press("Enter");
      await expect(picker.locator("[aria-current]")).toContainText("Storm radar");
      await expect(picker.locator("[aria-current]")).toContainText(time!);
      await page.keyboard.press("Escape");
      await expect(opener).toBeFocused();
      await expect(picker).toBeHidden();
      const point = await opener.evaluate((button) => {
        const rect = button.getBoundingClientRect();
        const center = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
        return button.contains(document.elementFromPoint(center.x, center.y)) ? center : null;
      });
      expect(point).not.toBeNull();
      if (isMobile) await page.touchscreen.tap(point!.x, point!.y);
      else await page.mouse.click(point!.x, point!.y);
      await expect.poll(() => rail.evaluate((el) => el.scrollTop)).toBe(scroll);
      const target = picker.getByRole("button", { name: new RegExp(story) });
      if (isMobile) await target.tap();
      else await target.press("Enter");
      const reader = page.getByRole("region", {
        name: rain ? "Rainbelt" : "Megaflash optical study",
        exact: true,
      });
      const scrub = reader.getByRole("slider", {
        name: rain ? "Drag through California storm scans" : "Inspect optical windows",
      });
      await expect(scrub).toBeVisible();
      await scrub.press(rain ? "ArrowDown" : "ArrowRight");
      const archiveTime = await scrub.getAttribute("aria-valuetext");
      await reader.getByRole("button", { name: projection === "Map" ? "Globe" : "Map", exact: true }).click();
      await expect(scrub).toHaveAttribute("aria-valuetext", archiveTime!);
      radar.advance();
      if (projection === "Map") await page.goBack();
      else await reader.getByRole("button", { name: "Back to live layers", exact: true }).click();
      await expect(opener).toBeFocused();
      await expect(page.locator("#layer-inspector-title")).toHaveText("Storm radar");
      await expect(reading).toHaveAttribute("aria-valuetext", time!);
      await expect.poll(() => param("radarAt")).toBe(String(stamp));
      await expect.poll(() => param("at")).toBe(at);
      await expect.poll(() => param("p")).toBe(projection.toLowerCase());
      expect(param("layers")?.split(",").sort()).toEqual(["earthquakes", "radar"]);
      await expect.poll(() => rail.evaluate((el) => el.scrollTop)).toBe(scroll);
      await expect.poll(() => rail.evaluate((el) => el.getBoundingClientRect().height)).toBe(height);
      expect(await canvas.evaluate((el, original) => el === original, sameCanvas)).toBe(true);
    });
  }
}

test("Back keeps the selected lightning scan after it leaves the live window", async ({ page }) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.clock.setFixedTime(new Date("2026-11-12T16:00:00Z"));
  await page.emulateMedia({ reducedMotion: "reduce" });
  const sample = readFileSync(new URL("./fixtures/weather-lightning.nc", import.meta.url));
  let later = false;
  await page.route("https://noaa-goes19.s3.amazonaws.com/**", (route) => {
    if (route.request().url().endsWith(".nc"))
      return route.fulfill({ contentType: "application/x-netcdf", body: sample });
    const prefix = new URL(route.request().url()).searchParams.get("prefix");
    const stamps = (later ? ["162500", "163000", "163500"] : ["155000", "155500", "160000"]).filter((stamp) =>
      prefix?.endsWith(stamp.slice(0, 2) + "/"),
    );
    const keys = stamps.map(
      (stamp) =>
        `<Contents><Key>${prefix}OR_GLM-L2-LCFA_G19_s2026316${stamp}0_e20263161600300_c20263161600400.nc</Key></Contents>`,
    );
    return route.fulfill({
      contentType: "application/xml",
      body: `<ListBucketResult>${keys.join("")}</ListBucketResult>`,
    });
  });
  await page.goto("/#v=explore&p=map&at=-96.8,35.6,3.45&layers=lightning");
  await page.locator("#inspect-lightning").click();
  const time = page.getByRole("slider", { name: "Lightning time" });
  await expect(time).toBeVisible();
  await time.fill("0");
  await expect(time).toHaveAttribute("aria-valuetext", /15:50/);
  const origin = await time.getAttribute("aria-valuetext");
  await page.getByRole("button", { name: "Earth stories", exact: true }).click();
  await page
    .getByRole("region", { name: "Earth stories" })
    .getByRole("button", { name: /Megaflash/ })
    .click();
  const study = page.getByRole("region", { name: "Megaflash optical study" });
  await expect(study.getByRole("slider")).toBeVisible();
  later = true;
  await page.clock.setFixedTime(new Date("2026-11-12T16:35:00Z"));
  await study.getByRole("button", { name: "Back to live layers" }).click();
  await expect(page.locator("#layer-inspector-title")).toHaveText("Lightning");
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.getByText("Reading kept from your visit.")).toBeVisible();
  await expect(time).toHaveAttribute("aria-valuetext", origin!);
  await page.getByRole("button", { name: "Latest scan", exact: true }).click();
  await expect(time).toHaveAttribute("aria-valuetext", /16:35/);
});

test("Back restores the chosen radar time while its tiles are still loading", async ({ page }) => {
  const radar = await radarWindow(page);
  const at = radar.now - 1200;
  let resume = () => {};
  const waiting = new Promise<void>((resolve) => (resume = resolve));
  await page.route(`**/v2/radar/${at}/**`, async (route) => {
    await waiting;
    await route.fallback();
  });
  try {
    await page.goto("/#v=explore&p=map&at=-122.4,37.8,3.12&layers=radar");
    await page.locator("#inspect-radar").click();
    const time = page.getByRole("slider", { name: "Radar scan time" });
    await expect(time).toHaveAttribute("max", "2");
    await time.fill("0");
    const selected = await time.getAttribute("aria-valuetext");
    await page.getByRole("button", { name: "Earth stories", exact: true }).click();
    const picker = page.getByRole("region", { name: "Earth stories" });
    await expect(picker.locator("[aria-current]")).toContainText(selected!);
    await picker.getByRole("button", { name: /Rainbelt/ }).click();
    const story = page.getByRole("region", { name: "Rainbelt", exact: true });
    await expect(story.getByRole("slider", { name: "Drag through California storm scans" })).toBeVisible();
    radar.roll();
    await page.clock.setFixedTime(new Date((radar.now + 1800) * 1000));
    await story.getByRole("button", { name: "Back to live layers" }).click();
    await expect(time).toHaveAttribute("aria-valuetext", selected!);
    resume();
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    await expect(time).toHaveAttribute("max", "3");
    await expect(time).toHaveAttribute("aria-valuetext", selected!);
    await expect
      .poll(() => new URLSearchParams(new URL(page.url()).hash.slice(1)).get("radarAt"))
      .toBe(String(at));
  } finally {
    resume();
  }
});

test("the landing Earth entrance offers both archives from the layer list", async ({ page }) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.goto("/");
  await page
    .getByRole("group", { name: "Explore by subject" })
    .getByRole("button", { name: "Earth Live layers", exact: true })
    .click();
  const opener = page.getByRole("button", { name: "Earth stories", exact: true });
  await opener.click();
  const picker = page.getByRole("region", { name: "Earth stories", exact: true });
  await expect(picker.locator("[aria-current]")).toContainText("Live layers");
  await expect(picker.getByRole("button", { name: /Megaflash/ })).toBeEnabled();
  await picker.getByRole("button", { name: /Rainbelt/ }).click();
  await page
    .getByRole("region", { name: "Rainbelt", exact: true })
    .getByRole("button", { name: "Back to live layers", exact: true })
    .click();
  await expect(opener).toBeFocused();
  await expect(page.getByRole("tab", { name: "Layers", exact: true })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.locator("#inspect-radar")).toBeVisible();
});
