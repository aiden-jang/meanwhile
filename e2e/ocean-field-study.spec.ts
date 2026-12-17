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
  await story.getByRole("button", { name: "Play journey" }).click();
  await story.getByRole("button", { name: "Pause journey" }).click();
  await expect(story.getByRole("button", { name: "Resume journey" })).toBeVisible();
  await slider.press("End");
  await expect(slider).toHaveValue("1000");
  await expect(story.getByRole("button", { name: "Play journey" })).toBeVisible();
});
