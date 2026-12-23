import { test, expect } from "@playwright/test";
import { installFeeds } from "./feeds";
test("a downloaded summary survives an offline navigation and can be removed independently", async ({
  page,
  context,
}) => {
  await installFeeds(page, { now: Date.now(), empty: true, presentation: "fresh", opening: "default" });
  await page.goto("/");
  const live = page.getByRole("region", { name: "Meanwhile Live" });
  await live.getByRole("button", { name: /Sources & time/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Save this moment" }).click();
  await expect(dialog.getByRole("button", { name: /✓ Saved/ })).toBeVisible();
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await live.getByRole("button", { name: "More options" }).click();
  await dialog.getByRole("button", { name: "Saved", exact: true }).click();
  await dialog.getByText("Manage downloads").click();
  await dialog.getByRole("button", { name: /↓ Download/ }).click();
  await dialog.getByRole("button", { name: /Download reading/ }).click();
  const link = dialog.getByRole("link", { name: /Open offline reader/ });
  await expect(link).toHaveAttribute("href", "/offline/");
  const available = dialog.getByText("Available in the offline reader.");
  await expect(available).toBeVisible();
  const reader = await context.newPage();
  try {
    await context.setOffline(true);
    await reader.goto("/");
    await expect(reader.getByRole("heading", { name: "Saved offline." })).toBeVisible();
    await reader.getByRole("button", { name: /Add to Home Screen/ }).click();
    await expect(reader.getByText(/In Safari/)).toBeVisible();
    await reader.goto("/offline/");
    await expect(reader.getByRole("heading", { name: "Saved offline." })).toBeVisible();
    await reader.locator("summary").click();
    await expect(reader.locator("details")).toContainText("UTC");
    await reader.getByRole("button", { name: "Remove download" }).click();
    await expect(reader.locator("summary")).toHaveCount(0);
  } finally {
    await context.setOffline(false);
  }
  await expect(dialog.getByRole("link", { name: /Open offline reader/ })).toHaveCount(0);
  await expect(available).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: /Remove New York/ })).toBeVisible();
});
