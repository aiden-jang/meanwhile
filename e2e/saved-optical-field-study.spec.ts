import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

test("a kept optical exposure opens at its quarter-second and Back restores the print", async ({ page }) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const at = Date.parse("2017-10-22T08:56:49.084Z");
  await page.addInitScript((at) => {
    const offsets = [-2500, -1250, 0, 250];
    const saved = offsets.map((offset, i) => ({
      id: "megaflash",
      seen: at - i * 1000,
      position: { moment: { id: "megaflash", chapter: "inspect", at: at + offset, map: true } },
    }));
    localStorage.setItem("meanwhile.user.visits-v2", JSON.stringify({ version: 2, saved, recent: [] }));
  }, at);
  await page.goto("/#v=explore&p=map&at=-96,35,2.5&layers=earthquakes");
  const world = page.locator("#globe-view");
  const canvas = world.locator("canvas[data-engine]");
  await expect(canvas).toBeVisible();
  const original = await canvas.elementHandle();
  await page.locator("#open-saved-observations").click();
  const collection = page.getByRole("dialog", { name: "Saved observations" });
  const evidence = collection
    .getByRole("article", { name: "Megaflash saved evidence" })
    .filter({ has: page.locator(`[id="saved-entry-megaflash:inspect:${at}"]`) });
  await expect(evidence).toContainText("22 trace samples");
  const open = evidence.getByRole("button", { name: "Reopen this moment" });
  const note = collection.locator(`[id="saved-note-megaflash:inspect:${at}"]`);
  await note.locator("summary").click();
  await open.scrollIntoViewIfNeeded();
  const scroll = await collection.evaluate((el) => el.scrollTop);
  const origin = new URL(page.url()).hash;
  await open.click();
  const study = page.getByRole("region", { name: "Megaflash optical study" });
  const slider = study.getByRole("slider", { name: "Inspect optical windows" });
  await expect(slider).toHaveValue("13");
  await expect(slider).toHaveAttribute("aria-valuetext", "3.25 to 3.50 seconds, 22 trace samples");
  await expect(study.getByRole("button", { name: "Play optical trace" })).toBeVisible();
  await expect(page.locator(".megaflash-journey")).toHaveCount(0);
  await slider.press("ArrowRight");
  await study.getByRole("button", { name: "Globe", exact: true }).click();
  await expect(slider).toHaveValue("14");
  await expect(world).toHaveAttribute("aria-label", "Globe");
  await page.goBack();
  await expect(open).toBeFocused();
  await expect(evidence).toContainText("3.25–3.50 s");
  await expect(note).toHaveAttribute("open", "");
  await expect.poll(() => collection.evaluate((el) => el.scrollTop)).toBe(scroll);
  await expect.poll(() => new URL(page.url()).hash).toBe(origin);
  expect(await canvas.evaluate((node, saved) => node === saved, original)).toBe(true);
});
