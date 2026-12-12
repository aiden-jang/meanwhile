import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

for (const story of ["Moonfall", "Meteor Nights"] as const) {
  test(`After Dark returns from ${story} to the same observed sky`, async ({ page, isMobile }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.clock.setFixedTime(new Date("2026-11-24T10:00:00Z"));
    await installFeeds(page, { presentation: "fresh" });
    await page.goto("/");
    await page.getByRole("button", { name: "After Dark Local sky", exact: true }).click();
    const canvas = await page.locator("#globe-view canvas").elementHandle();
    const sky = page.getByRole("region", { name: "Tonight’s Sky", exact: true });
    await sky.getByRole("combobox", { name: "City", exact: true }).selectOption("Tokyo");
    await sky.getByRole("slider", { name: "City local time" }).fill("164");
    await sky.getByRole("combobox", { name: "Sky object" }).selectOption("Moon");
    await sky.getByRole("button", { name: "Trace Moon in the sky" }).click();
    const compass = page.getByRole("group", { name: "Look around the local sky" });
    const url = () => new URLSearchParams(new URL(page.url()).hash.slice(1));
    const altitude = () => Number(url().get("look")?.split(",")[1]);
    await expect.poll(() => url().get("follow")).toBe("1");
    await compass.press("ArrowLeft");
    await expect.poll(() => url().get("follow")).not.toBe("1");
    const previousAltitude = altitude();
    await compass.press("ArrowUp");
    await expect.poll(altitude).toBeGreaterThan(previousAltitude);
    const time = await sky.locator("time").getAttribute("datetime");
    await expect.poll(() => url().get("trail")).toBe("1");
    const direction = (await compass.innerText()).split("\n")[0]!;
    const reading = () =>
      ["story", "city", "t", "night", "body", "trail", "follow", "look", "p", "at"].map((key) =>
        url().get(key),
      );
    const held = reading();
    const opener = sky.getByRole("button", { name: "After Dark stories" });
    const picker = page.getByRole("region", { name: "After Dark stories" });
    await opener.click();
    await expect(picker.locator("[aria-current]")).toContainText("Tokyo");
    await page.keyboard.press("Escape");
    await expect(picker).toBeHidden();
    await expect(opener).toBeFocused();
    await opener.click();
    const target = picker.getByRole("button", { name: new RegExp(story) });
    await expect(target).toBeInViewport({ ratio: 1 });
    if (isMobile) await target.tap();
    else await target.press("Enter");
    const destination = page.getByRole("region", { name: story, exact: true });
    if (story === "Moonfall") {
      await destination.getByRole("combobox", { name: "Geology stop" }).selectOption("0");
    } else {
      await destination.getByRole("combobox", { name: "City", exact: true }).selectOption("London");
      await page.getByRole("slider", { name: "City local time" }).fill("133");
    }
    await destination.getByRole("button", { name: "Back to Tonight’s Sky", exact: true }).click();
    await expect(opener).toBeFocused();
    await expect(sky.getByRole("combobox", { name: "City", exact: true })).toHaveValue("Tokyo");
    await expect(sky.locator("time")).toHaveAttribute("datetime", time!);
    await expect(sky.getByRole("combobox", { name: "Sky object" })).toHaveValue("Moon");
    await expect(compass).toContainText(direction);
    await expect.poll(reading).toEqual(held);
    expect(await canvas!.evaluate((node) => node === document.querySelector("#globe-view canvas"))).toBe(
      true,
    );
    await page.goForward();
    await expect(destination.getByRole("heading", { name: story, exact: true })).toBeVisible();
    await page.goBack();
    await expect.poll(reading).toEqual(held);
    await expect(opener).toBeFocused();
  });
}

test("a pending lunar survey keeps the sky and its return available", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.setFixedTime(new Date("2026-11-24T10:00:00Z"));
  await installFeeds(page, { presentation: "fresh" });
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  const grid = /\/a\/taurus-littrow-[^/]+\.bin$/;
  await page.route(grid, async (route) => {
    await hold;
    await route.abort().catch(() => undefined);
  });
  try {
    await page.goto("/");
    await page.getByRole("button", { name: "After Dark Local sky", exact: true }).click();
    const city = page.getByRole("combobox", { name: "City", exact: true });
    await city.selectOption("Tokyo");
    await page.getByRole("slider", { name: "City local time" }).fill("164");
    const at = await page.locator(".tonight-clock time").getAttribute("datetime");
    const opener = page.getByRole("button", { name: "After Dark stories" });
    await opener.click();
    const loading = page.waitForRequest(grid);
    await page
      .getByRole("region", { name: "After Dark stories" })
      .getByRole("button", { name: /Moonfall/ })
      .click();
    await loading;
    await expect(page.getByRole("status").filter({ hasText: "Loading the lunar survey" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Sky reference projection" })).toHaveCount(0);
    await page.getByRole("button", { name: "Back to Tonight’s Sky", exact: true }).click();
    await expect(opener).toBeFocused();
    await expect(city).toHaveValue("Tokyo");
    await expect(page.locator(".tonight-clock time")).toHaveAttribute("datetime", at!);
  } finally {
    release();
  }
});
