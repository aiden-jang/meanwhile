import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";
test.beforeEach(async ({ page }) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
});
test("the two casts share a depth and return to the original Pacific sample", async ({ page }) => {
  await page.goto("/#v=observe&story=pacific&choice=655&chapter=descent");
  const story = page.getByRole("dialog", { name: "Through the Pacific" });
  const position = story.getByRole("slider", { name: "Descent position" });
  const canvas = page.locator("#globe-view canvas");
  await expect(position).toHaveValue("655");
  const original = await canvas.elementHandle();
  await expect(position).toHaveAttribute("min", "0");
  await story.getByRole("button", { name: "Compare in the Atlantic" }).click();
  await expect(position).toHaveAttribute("aria-valuetext", "1,001 m below sea level, 3.90 °C");
  await expect(story).toContainText("Pacific · 3.93 °C");
  await story.getByRole("button", { name: "Inspect Argo float" }).click();
  const profile = story.getByRole("region", { name: "North Atlantic" });
  await expect(profile).toContainText("3.90 °C");
  await expect(profile.getByRole("link", { name: /Float Dive/ })).toHaveAttribute(
    "href",
    /story=float.*chapter=\d+/,
  );
  await profile.getByRole("button", { name: "Return to the Pacific" }).click();
  await expect(position).toHaveValue("655");
  await expect(position).toHaveAttribute("aria-valuetext", "1,000 m below sea level, 3.93 °C");
  await expect(position).toBeFocused();
  expect(await canvas.evaluate((node, previous) => node === previous, original)).toBe(true);
  await position.press("Home");
  await expect(position).toHaveValue("0");
  await expect(position).toHaveAttribute("min", "0");
});
test("sliding the instrument, inspecting a sample and interrupting playback keep controls usable", async ({
  page,
}) => {
  await page.goto("/#v=observe&story=pacific&choice=514&chapter=descent");
  const story = page.getByRole("dialog", { name: "Through the Pacific" });
  const slider = story.getByRole("slider", { name: "Descent position" });
  const button = story.getByRole("button", { name: /Inspect Station ALOHA/ });
  await expect(slider).toHaveAttribute("aria-valuetext", "90 m below sea level, 23.73 °C");
  const box = (await button.boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 45, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(514);
  await expect(story.locator(".pacific-profile")).toHaveCount(0);
  const start = story.getByRole("button", { name: "Play journey" });
  await expect(start.locator("span")).toHaveText("Play");
  await start.click();
  await story.getByRole("button", { name: "Pause journey" }).click();
  await expect(story.getByRole("button", { name: "Resume journey" })).toBeVisible();
  await expect(story.getByRole("button", { name: "Resume journey" }).locator("span")).toHaveText("Resume");
  await slider.press("End");
  await expect(slider).toHaveValue("1000");
  await expect(story.getByRole("button", { name: "Play journey" })).toBeVisible();
});

test("the seafloor sampler stays inside the canvas and above the phone readings", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/#v=observe&story=pacific&choice=1000&chapter=descent");
  const story = page.getByRole("dialog", { name: "Through the Pacific" });
  const sampler = story.getByRole("button", { name: /Inspect Station ALOHA/ });
  await expect(sampler).toBeVisible();
  for (const [width, height] of [
    [375, 667],
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(story.getByRole("button", { name: "Play journey" }).locator("svg")).toBeVisible();
    await expect
      .poll(
        () =>
          sampler.evaluate((button) => {
            const canvas = document.querySelector("#globe-view canvas")!.getBoundingClientRect();
            const instrument = button.getBoundingClientRect();
            const readings = document.querySelector(".pacific-reading")!.getBoundingClientRect();
            return (
              canvas.top <= 0 &&
              canvas.bottom >= innerHeight &&
              canvas.left <= 0 &&
              canvas.right >= innerWidth &&
              instrument.bottom <= readings.top
            );
          }),
        { message: `Full dive canvas and clear readings at ${width}×${height}` },
      )
      .toBe(true);
  }
  await sampler.click();
  await expect(story.getByRole("region", { name: "Station ALOHA" })).toContainText("4,720");
});

test("the descent slider announces the Atlantic approach before the waterline", async ({ page }) => {
  await page.goto("/#v=observe&story=pacific&choice=250&chapter=atlantic");
  await expect(page.getByRole("slider", { name: "Descent position" })).toHaveAttribute(
    "aria-valuetext",
    "Atlantic approach",
  );
});

test("pausing and resuming a comparison reaches the selected Atlantic sample", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.clock.install();
  await page.goto("/#v=observe&story=pacific&choice=655&chapter=descent");
  const story = page.getByRole("dialog", { name: "Through the Pacific" });
  const position = story.getByRole("slider", { name: "Descent position" });
  await expect(position).toHaveValue("655");
  await page.clock.pauseAt(new Date(Date.now() + test.info().timeout + 1000));
  await story.getByRole("button", { name: "Compare in the Atlantic" }).click();
  await page.clock.fastForward(100);
  await page.clock.fastForward(100);
  await story.getByRole("button", { name: "Pause journey" }).click();
  const held = await position.inputValue();
  expect(Number(held)).toBeLessThan(655);
  expect(Number(held)).toBeGreaterThan(0);
  await page.clock.fastForward(3000);
  await expect(position).toHaveValue(held);
  await story.getByRole("button", { name: "Resume journey" }).click();
  // Each animation frame advances the camera by at most 100 ms, even after a long stall.
  for (let elapsed = 0; elapsed < 7000; elapsed += 100) await page.clock.fastForward(100);
  await expect(position).toHaveAttribute("aria-valuetext", "1,001 m below sea level, 3.90 °C");
  await expect(story.getByRole("button", { name: "Play journey" })).toBeVisible();
});
