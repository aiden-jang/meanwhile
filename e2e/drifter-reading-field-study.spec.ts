import { expect, test } from "@playwright/test";
import { installFeeds } from "./feeds";

test("the enlarged drifter trace picks the dated fix across projections and never joins the two legs", async ({
  page,
}) => {
  await installFeeds(page, { presentation: "fresh" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#v=observe&story=drifter&p=globe");
  const region = page.getByRole("region", { name: "Current Rider", exact: true });
  const drawing = region.locator(".drift-scene");
  const fixes = region.getByRole("slider", { name: "Replay time" });
  await expect(drawing.locator("[data-drift-record]")).toHaveAttribute("transform", /^translate/);
  await expect(drawing).not.toHaveAttribute("data-outside", "");
  const point = await drawing.locator(".drift-guide").evaluate((element) => {
    const sample = Array.from(element.getAttribute("d")!.matchAll(/[ML]([\d.]+),([\d.]+)/g))[54]!;
    const p = new DOMPoint(Number(sample[1]), Number(sample[2])).matrixTransform(
      (element as SVGGraphicsElement).getScreenCTM()!,
    );
    return { x: p.x, y: p.y };
  });
  await page.mouse.click(point.x, point.y);
  await expect(fixes).toHaveValue("54");
  await expect(drawing).toHaveAttribute("data-reading-at", String(Date.UTC(2009, 11, 31)));
  await region.getByRole("button", { name: "Map", exact: true }).click();
  await expect(fixes).toHaveValue("54");
  await expect(drawing).not.toHaveAttribute("data-outside", "");
  await region.getByRole("button", { name: "Next recorded leg · North Atlantic" }).click();
  await expect(fixes).toHaveValue("76");
  await expect(drawing.locator(".drift-location")).toHaveText("North Atlantic");
  await expect(region.getByText(/day gap before this leg/)).toBeVisible();
});
