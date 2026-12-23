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

test("the reader preserves other copies and keyboard focus when a download is removed", async ({ page }) => {
  const key = "meanwhile.user.readings-offline-v1";
  await page.addInitScript((key) => {
    const item = { id: "one", title: "First copy", body: "Entry one", source: "UTC" };
    localStorage.setItem(
      key,
      JSON.stringify([
        null,
        { title: "Missing ID", body: "No source" },
        item,
        item,
        { ...item, id: "two", title: "Second copy" },
      ]),
    );
  }, key);
  await page.goto("/offline/");
  const rows = page.locator("summary");
  await expect(rows).toHaveText(["First copy", "Second copy"]);
  await rows.first().click();
  await rows.last().click();
  await page.getByRole("button", { name: "Remove download" }).first().click();
  await expect(rows).toHaveText(["Second copy"]);
  await expect(rows).toBeFocused();
  await expect(page.locator("details")).toHaveAttribute("open", "");
  await expect(page.getByRole("status")).toContainText("Download removed.");
  await page.getByRole("button", { name: "Remove download" }).click();
  await expect(rows).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Open Live/ })).toBeFocused();
});

test("removing a reading waits for an in-progress download from another tab", async ({ page, context }) => {
  const key = "meanwhile.user.readings-offline-v1";
  const first = { id: "first", title: "Old reading", source: "UTC", body: "Local copy" };
  await page.goto("/offline/");
  await page.evaluate(({ key, first }) => localStorage.setItem(key, JSON.stringify([first])), { key, first });
  await page.reload();
  await page.locator("summary").click();
  const writer = await context.newPage();
  await writer.goto("/offline/");
  await writer.evaluate(
    () =>
      new Promise<void>((ready) => {
        void navigator.locks.request(
          "readings-offline-v1",
          () =>
            new Promise<void>((release) => {
              window.addEventListener("finish-write", () => release(), { once: true });
              ready();
            }),
        );
      }),
  );
  try {
    const remove = page.getByRole("button", { name: "Remove download" });
    await remove.click();
    await expect(remove).toBeDisabled();
    await writer.evaluate(
      ({ key, first }) => {
        localStorage.setItem(key, JSON.stringify([first, { ...first, id: "new", title: "New reading" }]));
        window.dispatchEvent(new Event("finish-write"));
      },
      { key, first },
    );
    await expect(page.locator("summary")).toHaveText(["New reading"]);
    await expect(writer.locator("summary")).toHaveText(["New reading"]);
  } finally {
    await writer.close();
  }
});
