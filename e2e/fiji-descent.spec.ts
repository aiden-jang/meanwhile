import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

for (const projection of ["map", "globe"] as const) {
  test(`Find opens Fiji in ${projection} and Back from ALOHA restores the section, quake, and result`, async ({
    page,
  }) => {
    await installFeeds(page, { presentation: "fresh", empty: true });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/#v=explore&p=${projection}&at=159,-12,1.74`);
    const world = page.locator("#globe-view");
    const canvas = await world.locator("canvas[data-engine]").elementHandle();
    const name = projection === "map" ? "Map" : "Globe";
    const other = projection === "map" ? "Globe" : "Map";
    await page.getByRole("button", { name: "Find", exact: true }).click();
    const find = page.getByRole("dialog", { name: "Find", exact: true });
    const query = find.getByRole("searchbox");
    const result = find.getByRole("button", { name: /Below the Surface/ });
    await query.fill("Fiji");
    const departure = page.url();
    await result.click();
    const fiji = page.getByRole("region", { name: "Beneath Fiji", exact: true });
    await expect(fiji).toBeVisible();
    await expect(world).toHaveAttribute("aria-label", name);
    await expect(fiji.getByRole("button", { name: /^(Globe|Map)$/ })).toHaveCount(0);
    const depth = fiji.getByRole("slider");
    const section = fiji.getByRole("img", { name: "Fiji earthquake cross section" });
    await depth.press("End");
    const fromPicker = projection === "map";
    const held = fromPicker ? "615" : "670.8";
    const quake = fromPicker ? "us1000gcii" : "us2000h9e2";
    const chooser = fiji.getByRole("button", { name: "Below the Surface", exact: true });
    const onward = fiji.getByRole("button", { name: "Through the Pacific", exact: true });
    if (fromPicker) {
      await fiji.getByRole("button", { name: "August quake" }).click();
      await depth.press("ArrowDown");
    }
    await expect(depth).toHaveValue(held);
    const compare = fiji.getByRole("group", { name: "Compare earthquakes" });
    const currentDate = compare.getByRole("button", { pressed: true });
    await expect(currentDate).toHaveText(fromPicker ? "19 Aug 2018" : "6 Sep 2018");
    await expect(section.locator("[data-current]")).toHaveAttribute("data-fiji-event", quake);
    if (fromPicker) {
      await chooser.click();
      const picker = fiji.getByRole("region", { name: "Below the Surface stories" });
      await expect(picker.locator('[aria-current="true"]')).toContainText("Beneath Fiji");
      for (const title of ["Through the Pacific", "Float Dive", "Seafloor Flight"]) {
        await expect(picker.getByText(title, { exact: true })).toBeInViewport();
      }
      await picker.getByRole("button", { name: /^Through the Pacific/ }).click();
    } else {
      await onward.click();
    }
    const pacific = page.getByRole("dialog", { name: "Through the Pacific" });
    await expect(pacific).toHaveAttribute("data-region", "Waterline");
    await expect(pacific.getByText("Station ALOHA", { exact: true }).first()).toBeInViewport();
    await expect(fiji).toHaveCount(0);
    await expect(world).toHaveAttribute("aria-label", name);
    await pacific.getByRole("button", { name: "Deep ocean" }).click();
    await expect(pacific).toHaveAttribute("data-region", "Deep ocean");
    await pacific.getByRole("button", { name: other, exact: true }).click();
    await expect(world).toHaveAttribute("aria-label", other);
    expect(await canvas!.evaluate((node) => node === document.querySelector("#globe-view canvas"))).toBe(
      true,
    );
    if (fromPicker) {
      const position = pacific.getByRole("slider", { name: "Descent position" });
      await pacific.getByRole("button", { name: "Orbit", exact: true }).click();
      await expect(position).toHaveValue("0");
      await page.goBack();
      await expect(section).toHaveAttribute("data-depth", held);
      await expect(section.locator("[data-current]")).toHaveAttribute("data-fiji-event", quake);
      await expect(chooser).toBeFocused();
      await page.goForward();
      await expect(pacific).toHaveAttribute("data-region", "Orbit");
      await expect(position).toHaveValue("0");
      await expect(world).toHaveAttribute("aria-label", other);
    }
    await pacific.getByRole("button", { name: "Back to Beneath Fiji" }).click();
    await expect(pacific).toHaveCount(0);
    await expect(world).toHaveAttribute("aria-label", name);
    await expect(depth).toHaveValue(held);
    await expect(depth).toBeEnabled();
    await expect(currentDate).toHaveText(fromPicker ? "19 Aug 2018" : "6 Sep 2018");
    await expect
      .poll(() => {
        const params = new URLSearchParams(new URL(page.url()).hash.slice(1));
        return [params.get("depthEvent"), params.get("descent"), params.get("p")];
      })
      .toEqual([quake, held, projection]);
    await expect(section).toHaveAttribute("data-projected", "");
    await expect(section).toHaveAttribute("data-depth", held);
    await expect(section.locator("[data-current]")).toHaveAttribute("data-fiji-event", quake);
    await expect(fiji.getByRole("link", { name: "USGS record" })).toHaveAttribute(
      "href",
      `https://earthquake.usgs.gov/earthquakes/eventpage/${quake}`,
    );
    await expect(fromPicker ? chooser : onward).toBeFocused();
    await fiji.getByRole("button", { name: "Back to previous view" }).click();
    await expect(query).toHaveValue("Fiji");
    await expect(result).toBeFocused();
    await expect(world).toHaveAttribute("aria-label", name);
    await expect(page).toHaveURL(departure);
    expect(await canvas!.evaluate((node) => node === document.querySelector("#globe-view canvas"))).toBe(
      true,
    );
  });
}

test("Fiji enters from the landing and Back returns the same globe", async ({ page }) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.addInitScript(() => localStorage.setItem("meanwhile.user.landingRotation", "0"));
  // Establish the exact departure before exercising the animated descent and return.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#v=observe&at=155,-14,1");
  const globe = page.getByRole("region", { name: "Globe", exact: true });
  const canvas = await globe.locator("canvas[data-engine]").elementHandle();
  const opener = page.getByRole("button", { name: "Below the Surface Quake depths", exact: true });
  const pose = () => new URLSearchParams(new URL(page.url()).hash.slice(1)).get("at");
  await expect.poll(pose).toBe("155,-14,1");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await opener.click();

  const fiji = page.getByRole("region", { name: "Beneath Fiji", exact: true });
  const depth = fiji.getByRole("slider", { name: "Descend beneath the waterline" });
  await expect(depth).toHaveValue("0");
  const section = fiji.getByRole("img", { name: "Fiji earthquake cross section" });
  await expect(section).toHaveAttribute("data-projected", "");
  await expect(depth).toBeInViewport({ ratio: 1 });
  const face = section.locator("[data-section-face]");
  await expect(face).toHaveCSS("opacity", "0");
  await depth.press("PageDown");
  await expect(depth).toHaveValue("100");
  await expect(section).toHaveAttribute("data-depth", "100");
  const opening = (await face.getAttribute("transform"))!;
  await depth.press("PageDown");
  await expect(section).toHaveAttribute("data-depth", "200");
  await expect(face).not.toHaveAttribute("transform", opening);
  await depth.press("Home");
  await expect(depth).toHaveValue("0");
  await expect(face).toHaveCSS("opacity", "0");
  const rail = (await depth.boundingBox())!;
  const x = rail.x + rail.width / 2;
  await page.mouse.move(x, rail.y + 8);
  await page.mouse.down();
  await page.mouse.move(x, rail.y + rail.height * 0.94, { steps: 5 });
  await page.mouse.up();
  await expect(fiji.getByRole("link", { name: "USGS record" })).toHaveAttribute("href", /us1000gcii$/);
  await fiji.getByRole("button", { name: "September quake" }).click();
  await expect(depth).toHaveValue("670.8");
  await expect(fiji.getByRole("link", { name: "USGS record" })).toHaveAttribute("href", /us2000h9e2$/);
  await fiji.getByRole("button", { name: "Select 600 km earthquake, Mww 8.2" }).click();
  await expect(depth).toHaveValue("600");
  await fiji.getByRole("button", { name: "Select 670.8 km earthquake, Mww 7.9" }).press("Enter");
  await expect(depth).toHaveValue("670.8");
  await fiji.getByRole("button", { name: "Back to previous view" }).click();
  await expect(opener).toBeFocused();
  await expect.poll(pose).toBe("155,-14,1");
  expect(await canvas!.evaluate((node) => node === document.querySelector("#globe-view canvas"))).toBe(true);
});

test("Fiji keeps the phone map, layer panel, and camera after a descent in each orientation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.goto("/#v=explore&p=map&at=159,-12,1.74");
  const world = page.locator("#globe-view");
  const canvas = await world.locator("canvas").elementHandle();
  const pose = () => new URLSearchParams(new URL(page.url()).hash.slice(1)).get("at");
  await expect.poll(pose).toBe("159,-12,1.74");
  const opener = page.getByRole("button", { name: "Descend beneath Fiji", exact: true });
  const panel = page.getByRole("tabpanel", { name: "Layers" });
  const earthquakes = panel.getByRole("button", { name: "Earthquakes", exact: true });
  await expect(earthquakes).toHaveAttribute("aria-pressed", "true");
  await earthquakes.click();
  await expect(earthquakes).toHaveAttribute("aria-pressed", "false");
  const departure = (await opener.boundingBox())!;
  await opener.click();

  const fiji = page.getByRole("region", { name: "Beneath Fiji", exact: true });
  const depth = fiji.getByRole("slider");
  await expect(world).toHaveAttribute("aria-label", "Map");
  await expect(depth).toHaveValue("0");
  const dates = fiji.getByRole("group", { name: "Compare earthquakes" });
  await expect(dates.getByRole("button", { pressed: true })).toHaveCount(0);
  await dates.getByRole("button", { name: /19 Aug 2018/ }).click();
  await expect(depth).toHaveValue("600");
  await expect(
    fiji.getByRole("button", { name: /Select 600 km earthquake/, pressed: true }),
  ).toBeInViewport();
  await expect(
    fiji.getByRole("button", { name: /Select 670.8 km earthquake/, pressed: false }),
  ).toBeInViewport();
  await depth.press("End");
  await expect(fiji.locator('[data-fiji-event="us2000h9e2"]')).toBeInViewport();
  await expect(dates.getByRole("button", { pressed: true })).toHaveText("6 Sep 2018");
  await fiji.getByRole("button", { name: "Section notes" }).click();
  const notes = page.getByRole("dialog", { name: "Below the Surface" });
  await expect(notes).toContainText("× horizontal");
  await notes.getByRole("button", { name: "Close information" }).click();
  await expect(notes).toBeHidden();
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await expect
      .poll(() =>
        page.evaluate(() =>
          [
            [".fiji-back", ".fiji-title"],
            [".fiji-title", ".fiji-reading"],
            ["#fiji-story-picker", ".fiji-depth-control"],
            [".fiji-reading", ".fiji-credit"],
          ].filter(([first, second]) => {
            const a = document.querySelector(first)!.getBoundingClientRect();
            const b = document.querySelector(second)!.getBoundingClientRect();
            return (
              a.left < b.right + 6 && a.right + 6 > b.left && a.top < b.bottom + 6 && a.bottom + 6 > b.top
            );
          }),
        ),
      )
      .toEqual([]);
  }
  await expect(page.locator(".creator-credit")).toBeHidden();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(fiji.getByRole("button", { name: /^(Globe|Map)$/ })).toHaveCount(0);
  await expect(world).toHaveAttribute("aria-label", "Map");
  await expect(depth).toHaveValue("670.8");
  await fiji.getByRole("button", { name: "Back to previous view" }).click();
  await expect(world).toHaveAttribute("aria-label", "Map");
  await expect(earthquakes).toHaveAttribute("aria-pressed", "false");
  await expect(opener).toBeFocused();
  await expect.poll(pose).toBe("159,-12,1.74");
  await expect
    .poll(() =>
      opener.evaluate(async (marker, origin) => {
        for (let i = 0; i < 6; i++) {
          await new Promise(requestAnimationFrame);
          const rect = marker.getBoundingClientRect();
          if (document.activeElement !== marker || Math.hypot(rect.x - origin.x, rect.y - origin.y) > 1)
            return false;
        }
        return true;
      }, departure),
    )
    .toBe(true);
  expect(await canvas!.evaluate((node) => node === document.querySelector("#globe-view canvas"))).toBe(true);
});
