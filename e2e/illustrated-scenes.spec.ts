import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  test(`Cinema keeps the observation and supports paused exploration at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await installFeeds(page, { presentation: "fresh" });
    await page.goto("/");
    const entry = page.getByRole("button", { name: "Cinema", exact: true });
    await entry.click();
    const dialog = page.getByRole("dialog", { name: "Meanwhile Cinema" });
    const action = (name: string) => dialog.getByRole("button", { name, exact: true });
    await expect(action("Play")).toBeVisible();
    await action("Midnight").click();
    await expect(dialog.getByRole("slider")).toHaveValue("500");
    await action("Scene notes").click();
    await expect(dialog.getByText(/illustrated scene/i)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(action("Scene notes")).toBeFocused();
    await action("All scenes").click();
    await dialog.getByRole("button", { name: /City Lights/ }).click();
    await expect(dialog.getByRole("heading", { name: "City Lights" })).toBeVisible();
    await action("Later").click();
    await expect(dialog.getByRole("slider")).toHaveValue("1000");
    await action("Close Cinema").click();
    await expect(dialog).toBeHidden();
    await expect(entry).toBeFocused();
    await page.goForward();
    await expect(dialog.getByRole("heading", { name: "City Lights" })).toBeVisible();
    await page.goBack();
    await expect(entry).toBeVisible();
  });
}
test("a postcard can be exported from a direct film link", async ({ page }) => {
  await installFeeds(page, { presentation: "fresh" });
  await page.goto("/?film=share");
  const dialog = page.getByRole("dialog", { name: "Meanwhile Cinema" });
  await dialog.getByRole("button", { name: "Crop 4:5" }).click();
  await expect(dialog.getByRole("img")).toHaveAttribute("width", "1200");
  const save = dialog.getByRole("button", { name: "Save postcard" });
  await expect(save).toBeEnabled();
  await dialog.getByRole("button", { name: "Close Cinema" }).click();
  await expect(dialog).toBeHidden();
  expect(new URL(page.url()).searchParams.has("film")).toBe(false);
});
