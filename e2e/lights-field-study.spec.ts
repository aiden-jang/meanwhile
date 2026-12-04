import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

test("holding the Puerto Rico observation changes the light at a fixed place and Back restores the comparison", async ({
  page,
  isMobile,
}) => {
  await installFeeds(page, { presentation: "fresh", empty: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const projection = isMobile ? "Map" : "Globe";
  await page.goto("/#v=observe&story=lights&choice=1&chapter=lens:ponce&p=" + projection.toLowerCase());
  const panel = page.getByRole("region", { name: "Lights Return", exact: true });
  const choose = panel.getByRole("group", { name: "Places in Puerto Rico" });
  await choose.getByRole("button", { name: "San Juan", exact: true }).click();
  const opener = panel.getByRole("button", { name: "Compare San Juan" });
  const canvas = page.locator("#globe-view canvas");
  const original = await canvas.elementHandle();
  const lens = panel.locator("[data-survey-lens]");
  await expect(lens).toHaveAttribute("data-positioned", "");
  await opener.scrollIntoViewIfNeeded();
  await opener.focus();
  const rail = panel.locator("#observatory-intro");
  const scroll = await rail.evaluate((el) => el.scrollTop);
  const camera = await lens.boundingBox();
  const location = () => new URLSearchParams(new URL(page.url()).hash.slice(1));
  await expect.poll(() => location().get("chapter")).toBe("lens:san-juan");
  const departure = page.url();
  await opener.click();

  const field = page.getByRole("region", { name: "Puerto Rico night-light comparison" });
  const hold = field.getByRole("button", { name: "Hold to see before María" });
  await expect(hold).toBeEnabled();
  const pin = field.locator(".lights-field-pin");
  await expect(pin.locator("i")).toBeVisible();
  const anchor = await pin.locator("i").boundingBox();
  if (!anchor) throw Error("San Juan has no geographic anchor.");
  const city = {
    x: Math.round(anchor.x + anchor.width / 2 - 12),
    y: Math.round(anchor.y + anchor.height / 2 + 9),
    width: 48,
    height: 38,
  };
  const sample = () => page.screenshot({ clip: city }).then((image) => image.toString("base64"));
  const after = await sample();
  await hold.focus();
  await page.keyboard.down("Space");
  await expect(field.getByRole("heading", { name: "Before María" })).toBeVisible();
  await expect.poll(sample).not.toBe(after);
  expect(await pin.locator("i").boundingBox()).toEqual(anchor);
  await page.keyboard.up("Space");
  await expect(field.getByRole("heading", { name: "First two months" })).toBeVisible();
  await expect.poll(sample).toBe(after);

  await field.getByRole("button", { name: "21 Jan – 20 Mar 2018" }).click();
  await expect(field.getByText("21 Jan – 20 Mar 2018 · two-month average")).toBeVisible();
  await field.getByRole("button", { name: isMobile ? "Globe" : "Map", exact: true }).click();
  await page.goBack();
  await expect(opener).toBeFocused();
  await expect(choose.getByRole("button", { name: "San Juan", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(panel.getByRole("button", { name: "Early aftermath", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(panel.getByRole("button", { name: projection, exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect.poll(() => rail.evaluate((el) => el.scrollTop)).toBe(scroll);
  await expect.poll(() => lens.boundingBox()).toEqual(camera);
  await expect(page).toHaveURL(departure);
  expect(await canvas.evaluate((node, prior) => node === prior, original)).toBe(true);
});
