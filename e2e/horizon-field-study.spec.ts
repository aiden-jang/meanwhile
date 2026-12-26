import { expect, test } from "@playwright/test";
import { installFeeds, openStories } from "./feeds";

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installFeeds(page, { empty: true, presentation: "fresh" });
});
test("midnight keeps its solar time across three nights and can return to search", async ({ page }) => {
  await page.goto("/");
  await openStories(page, "search");
  await page.getByRole("searchbox", { name: "Find a story" }).fill("Midnight Sun");
  await page.locator("#search-story-midnight").click();
  const view = page.getByRole("dialog", { name: "Midnight Sun" });
  const time = view.getByRole("slider", { name: "Local time" });
  await expect(time).toHaveValue("240");
  await expect(view.getByRole("button", { name: "Play", exact: true })).toBeEnabled();
  await expect(time).toHaveAttribute("aria-valuetext", /\+3\.\d°/);
  await view.getByRole("button", { name: "Trace Sun" }).click();
  for (const date of ["10 May", "21 August"]) {
    await view.getByRole("button", { name: date }).click();
    await expect(time).toHaveValue("240");
    await expect(time).toHaveAttribute("aria-valuetext", /-\d+\.\d°/);
  }
  const canvas = await view.getByRole("img").boundingBox();
  expect(canvas).not.toBeNull();
  const { x, y, width, height } = canvas!;
  await page.mouse.move(x + width * 0.6, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width * 0.3, y + height / 2);
  await page.mouse.up();
  await expect.poll(async () => Number(await time.inputValue())).toBeLessThan(120);
  await time.press("End");
  await expect(view.getByRole("button", { name: "Replay" })).toBeVisible();
  await view.getByRole("button", { name: "Hide controls" }).click();
  await expect(view.getByRole("button", { name: "Show controls" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(view.getByRole("button", { name: "Hide path" })).toBeVisible();
  await view.getByRole("button", { name: /Back to/ }).click();
  await expect(page.locator("#search-story-midnight")).toBeVisible();
});
test("a southern single frame can be saved and shared at the same instant", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: undefined });
    Object.defineProperty(navigator, "canShare", { value: undefined });
  });
  await page.goto("/#v=observe&story=trails");
  const view = page.getByRole("dialog", { name: "Star Trails" });
  const time = view.getByRole("slider", { name: "Local time" });
  await expect(time).toHaveValue("180");
  await view.getByRole("button", { name: "Southern sky" }).click();
  await expect(view).toContainText("Ushuaia");
  await time.fill("78");
  await view.getByRole("button", { name: "Single frame" }).click();
  await view.getByRole("button", { name: "Field notes" }).click();
  const notes = page.getByRole("dialog", { name: "Field notes" });
  await notes.getByRole("button", { name: "Save view" }).click();
  await expect(notes.getByRole("button", { name: "Update saved view" })).toBeVisible();
  await notes.getByRole("button", { name: "Share this moment" }).click();
  const link = await notes.getByRole("textbox", { name: "Story link" }).inputValue();
  const hash = new URL(link).hash;
  const params = new URLSearchParams(hash.slice(1));
  expect(params.get("story")).toBe("trails");
  expect(params.get("choice")).toBe("south");
  expect(params.get("chapter")).toBe("single");
  expect(Number(params.get("t"))).toBe(Date.UTC(2026, 5, 15, 2, 18));
  await page.keyboard.press("Escape");
  await expect(notes).toHaveCount(0);
  const recipient = await page.context().newPage();
  await installFeeds(recipient, { empty: true, presentation: "fresh" });
  await recipient.emulateMedia({ reducedMotion: "no-preference" });
  await recipient.goto("/" + hash);
  const restored = recipient.getByRole("dialog", { name: "Star Trails" });
  const instant = restored.getByRole("slider", { name: "Local time" });
  await expect(restored.getByRole("button", { name: "Play", exact: true })).toBeEnabled();
  await expect(instant).toHaveValue("78");
  await expect(restored.getByRole("button", { name: "Southern sky" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(restored.getByRole("button", { name: "Show trails" })).toBeVisible();
  await restored.getByRole("button", { name: "Play", exact: true }).click();
  await expect.poll(async () => Number(await instant.inputValue())).toBeGreaterThan(78);
  await restored.getByRole("button", { name: "Pause" }).click();
});
test("After Dark returns to the same local sky from the horizon", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "After Dark Local sky", exact: true }).click();
  const sky = page.getByRole("region", { name: "Tonight’s Sky", exact: true });
  const opener = sky.getByRole("button", { name: "After Dark stories" });
  await sky.getByRole("combobox", { name: "City", exact: true }).selectOption("Tokyo");
  const stamp = await sky.locator("time").getAttribute("datetime");
  await opener.click();
  await page
    .getByRole("region", { name: "After Dark stories" })
    .getByRole("button", { name: /Star Trails/ })
    .click();
  const view = page.getByRole("dialog", { name: "Star Trails" });
  await view.getByRole("button", { name: "Back to Tonight’s Sky" }).click();
  await expect(opener).toBeFocused();
  await expect(sky.getByRole("combobox", { name: "City", exact: true })).toHaveValue("Tokyo");
  await expect(sky.locator("time")).toHaveAttribute("datetime", stamp!);
});
