import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

test.beforeEach(async ({ page }) => {
  await installFeeds(page, { presentation: "fresh" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const recent = {
      id: "drifter",
      seen: Date.now(),
      position: { moment: { id: "drifter", choice: "4401657" } },
    };
    localStorage.setItem(
      "meanwhile.user.visits-v2",
      JSON.stringify({ version: 2, recent: [recent], saved: [] }),
    );
  });
});

test("a Gulf search opens the Gulf deployment on Map and returns to the same result", async ({ page }) => {
  await page.goto("/#v=explore&p=map&at=-91.2,26.1,3.2");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  const find = page.getByRole("dialog", { name: "Find" });
  const query = find.getByRole("searchbox");
  await query.fill("Gulf of Mexico");
  const result = find.getByRole("button", { name: "Current Rider", exact: true });
  await result.click();
  await expect(page.getByRole("combobox", { name: "Drifter track" })).toHaveValue("145689");
  await expect(page.getByRole("button", { name: "Map", exact: true }).first()).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Back to Find", exact: true }).click();
  await expect(result).toBeFocused();
  await expect(query).toHaveValue("Gulf of Mexico");
  await find.getByRole("button", { name: "Close Find" }).click();
  await expect
    .poll(() => new URLSearchParams(new URL(page.url()).hash.slice(1)).get("at"))
    .toBe("-91.2,26.1,3.2");
});

test("the catalogue Gulf pin reopens on browser Back with its Open story control focused", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "All stories", exact: true }).click();
  const list = page.getByRole("region", { name: "Story catalogue", exact: true });
  await list.getByRole("searchbox").fill("Current Rider");
  await list.locator('[data-story-preview="drifter"]').click();
  const pin = page.getByRole("group", { name: "Story location preview" });
  await expect(pin).toContainText("Gulf of Mexico");
  const open = pin.getByRole("button", { name: "Open story" });
  await open.click();
  await expect(page.getByRole("combobox", { name: "Drifter track" })).toHaveValue("145689");
  await page.goBack();
  await expect(open).toBeFocused();
  await expect(list.getByRole("searchbox")).toHaveValue("Current Rider");
  await expect(pin).toContainText("Gulf of Mexico");
});
