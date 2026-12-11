import { expect, test, type Page } from "@playwright/test";
import { openEarthquakeTools, openFullReport, reportButtons } from "./earthquakeInspector";
import { earthquakeOptions, openLayer, installFeeds, waitForData } from "./feeds";

/* DESIGN.md Do's and Don'ts, as tests rather than as a list. An audit performed once is worth very little: two
   of these rules were broken by accident during the build and neither by a decision. See ARCHITECTURE.md#e2edesignspects. */

const BREAKPOINTS = [
  { name: "phone", width: 375, height: 812 },
  { name: "tablet", width: 768, height: 1024 },
  // Landscape, because portrait was the only shape this band was ever measured in. The strip layout lives
  // from 768 to 1279, and wide and short is the same band with a third of the height - where the strip had
  // quietly grown to half the viewport.
  { name: "tablet landscape", width: 1024, height: 768 },
  /*
   * A rotated phone, which is a real device state and the shortest shape anybody holds. 812 crosses into the
   * strip band, so a sideways phone gets the four-column layout in 375px of height.
   */
  { name: "phone landscape", width: 812, height: 375 },
  { name: "desktop", width: 1280, height: 820 },
] as const;

/**
 * Chroma of every colour the chrome paints, measured from the rendered page. The canvas is excluded,
 * because that is where hue belongs. See ARCHITECTURE.md#e2edesignspects.
 */
async function chromeHues(
  page: Page,
): Promise<{ tag: string; prop: string; colour: string; chroma: number }[]> {
  return page.evaluate(() => {
    const offenders: { tag: string; prop: string; colour: string; chroma: number }[] = [];

    const chromaOf = (value: string): number | null => {
      const m = value.match(/rgba?\(([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+))?/);
      if (!m) return null;
      const [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
      const alpha = m[4] === undefined ? 1 : Number(m[4]);
      // Fully transparent paints nothing, so it cannot be an offence.
      if (alpha < 0.02) return null;
      // Weighted by alpha: a 6% wash of a strong hue is not a coloured button.
      return (Math.max(r, g, b) - Math.min(r, g, b)) * alpha;
    };

    for (const el of Array.from(document.querySelectorAll("*"))) {
      // Two exclusions, both named in DESIGN.md rather than assumed here. Excluding a specific marked element
      // rather than loosening the threshold keeps every other pixel of chrome under the same rule.
      if (el.closest("canvas") || el.tagName === "CANVAS") continue;
      if (el.closest("[data-ramp]")) continue;
      const style = getComputedStyle(el);
      const props: [string, string][] = [
        ["color", style.color],
        ["background-color", style.backgroundColor],
        ["border-top-color", style.borderTopColor],
        ["outline-color", style.outlineColor],
        ["accent-color", style.accentColor],
      ];
      for (const [prop, value] of props) {
        const s = chromaOf(value);
        if (s === null) continue;
        // 55 sits well above the whole chrome palette (Coastline and Instrument Faint tie at 37)
        // and far below anything that reads as a colour: a default browser accent is 255.
        if (s > 55) {
          offenders.push({
            tag: `${el.tagName.toLowerCase()}.${el.className}`.slice(0, 70),
            prop,
            colour: value,
            chroma: Number(s.toFixed(1)),
          });
        }
      }
    }
    return offenders;
  });
}

for (const bp of BREAKPOINTS) {
  test(`the chrome carries no hue at ${bp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: bp.width, height: bp.height });
    await installFeeds(page);
    await page.goto("/");
    await waitForData(page);
    await openLayer(page);

    // With something pinned, so the detail panel is audited too rather than skipped for being
    // absent, which is exactly how a panel ends up the one place a stray colour survives.
    const items = reportButtons(page);
    await items.first().focus();
    await page.keyboard.press("Enter");
    await openFullReport(page);
    await expect(page.locator(".zone-panel")).toBeVisible();

    expect(await chromeHues(page)).toEqual([]);
  });

  test(`the page does not scroll at ${bp.name}`, async ({ page }) => {
    // Measured by trying to scroll, not by reading a height. The sideways test below reads scrollWidth and
    // passed throughout while the document was 3,486px tall against a 940px viewport.
    await page.setViewportSize({ width: bp.width, height: bp.height ?? 900 });
    await installFeeds(page);
    await page.goto("/");
    await page.waitForTimeout(1_500);
    // A real wheel, not `scrollTo`: `overflow: hidden` still honours programmatic scrolling, so the
    // first version of this test failed on a page a user could not actually move.
    await page.mouse.move(bp.width / 2, (bp.height ?? 900) / 2);
    await page.mouse.wheel(0, 1_200);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await page.evaluate(() => {
      window.scrollTo(0, 2_000);
    });
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test(`nothing overflows sideways at ${bp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: bp.width, height: bp.height });
    await installFeeds(page);
    await page.goto("/");
    await waitForData(page);

    // A build failure, per DESIGN.md Layout, not a cosmetic bug.
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      inner: window.innerWidth,
      widest: Array.from(document.querySelectorAll("body *"))
        .map((el) => ({
          tag: el.tagName,
          className: el.getAttribute("class"),
          text: el.textContent?.trim().slice(0, 80),
          right: Math.round(el.getBoundingClientRect().right),
        }))
        .sort((a, b) => b.right - a.right)[0]!,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.inner);
    expect(overflow.widest.right, JSON.stringify(overflow.widest)).toBeLessThanOrEqual(overflow.inner + 1);
  });

  test(`every control is reachable at ${bp.name}`, async ({ page }) => {
    /*
     * The invariant the other two do not ask. Neither "nothing overflows sideways" nor "the page does not
     * scroll" catches a control sitting above the top of the viewport with nothing scrollable around it,
     * which is how the legend broke: the magnitude slider sat 104px off the top and both passed.
     */
    await page.setViewportSize({ width: bp.width, height: bp.height });
    await installFeeds(page);
    await page.goto("/");
    await waitForData(page);
    // Long enough for the entrance to settle, or the band is measured mid-animation.
    await page.waitForTimeout(1_000);

    const unreachable = await page.evaluate(() => {
      /*
       * A scrolling ancestor only counts if it is itself on screen. Passing any control with a scrollable
       * ancestor was too generous: Playwright reported `done scrolling` then `element is outside of the
       * viewport` on a rail row.
       */
      const scrollable = (el: Element): boolean => {
        for (let node: Element | null = el; node; node = node.parentElement) {
          const overflow = getComputedStyle(node).overflowY;
          if ((overflow !== "auto" && overflow !== "scroll") || node.scrollHeight <= node.clientHeight + 1)
            continue;
          const box = node.getBoundingClientRect();
          if (box.top < window.innerHeight && box.bottom > 0 && box.left < window.innerWidth && box.right > 0)
            return true;
        }
        return false;
      };
      const bad: { tag: string; text: string; top: number; bottom: number }[] = [];
      for (const el of Array.from(
        document.querySelectorAll("button, a[href], summary, input:not([type=hidden])"),
      )) {
        /*
         * A zero box is not the only way to be off screen. A closed `<details>` hides its contents with
         * `content-visibility`, and its descendants still report a full-size rect - laid out, never painted.
         * `checkVisibility` is the question actually being asked: can a reader see this at all.
         */
        if (!(el as HTMLElement).checkVisibility()) continue;
        const box = el.getBoundingClientRect();
        if (box.height === 0 || box.width === 0) continue;
        const inside =
          box.top >= -1 &&
          box.bottom <= window.innerHeight + 1 &&
          box.left >= -1 &&
          box.right <= window.innerWidth + 1;
        if (inside || scrollable(el)) continue;
        bad.push({
          tag: `${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 24)}"`,
          text: el.id,
          top: Math.round(box.top),
          bottom: Math.round(box.bottom),
        });
      }
      return bad;
    });
    expect(unreachable).toEqual([]);
  });
}

test("every control clears 44px where there is a finger", async ({ browser }) => {
  /*
   * Emulated with a real coarse pointer, not merely at a phone width. DESIGN.md asks for 44px touch targets,
   * and asserting it at desktop width with a mouse measures the wrong thing: the rule is scoped to
   * `pointer: coarse` in CSS, so the test has to be too.
   */
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await installFeeds(page);
  await page.goto("http://localhost:31600");
  await waitForData(page);
  expect(await page.evaluate(() => window.matchMedia("(pointer: coarse)").matches)).toBe(true);

  /*
   * The list shipped at 31px a row and the filter buttons at 27px, found by measuring after somebody
   * said the list looked bad. 44px is the number, and it is asserted rather than remembered.
   */
  const small = await page.evaluate(() => {
    const bad: { tag: string; height: number }[] = [];
    for (const el of Array.from(document.querySelectorAll("button, a[href]"))) {
      const box = el.getBoundingClientRect();
      if (box.height === 0) continue;
      if (box.height < 44) {
        bad.push({
          tag: `${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 28)}"`,
          height: Math.round(box.height),
        });
      }
    }
    return bad;
  });
  expect(small).toEqual([]);
  if (process.env["EIF_CAPTURE_UI"])
    await page.screenshot({ path: `${process.env["EIF_CAPTURE_UI"]}/touch-phone.png` });
  await context.close();
});

test("every number that updates has tabular figures", async ({ page }) => {
  await installFeeds(page);
  await page.goto("/");
  await waitForData(page);

  const proportional = await page.evaluate(() => {
    const bad: string[] = [];
    for (const el of Array.from(document.querySelectorAll(".zone-rail *, .zone-panel *, header *"))) {
      if (el.children.length > 0) continue;
      const text = (el.textContent ?? "").trim();
      if (!/\d/.test(text)) continue;
      const style = getComputedStyle(el);
      const mono = /mono/i.test(style.fontFamily);
      if (!mono && !style.fontVariantNumeric.includes("tabular-nums")) bad.push(text.slice(0, 40));
    }
    return bad;
  });
  // A counter that updates every second visibly jitters its own width without them, which is the
  // difference between a readout that looks solid and one that looks twitchy.
  expect(proportional).toEqual([]);
});

test("no user-agent defaults left in the chrome", async ({ page }) => {
  await installFeeds(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/#v=explore");
  const rail = page.locator("#chrome-rail");
  await expect(rail).toBeVisible();
  await expect
    .poll(() =>
      rail.evaluate((el) => {
        el.scrollTop = 24;
        return el.scrollTop;
      }),
    )
    .toBe(24);

  const appearance = await rail.evaluate((el) => {
    const webkitScrollbar = CSS.supports("selector(::-webkit-scrollbar)");
    const style = getComputedStyle(el);
    const swatch = document.createElement("span");
    swatch.style.color = "var(--explore-scroll-thumb)";
    el.append(swatch);
    const expectedThumb = getComputedStyle(swatch).color;
    swatch.remove();
    return {
      selection: getComputedStyle(el, "::selection").backgroundColor,
      width: webkitScrollbar
        ? getComputedStyle(el, "::-webkit-scrollbar").width
        : style.getPropertyValue("scrollbar-width"),
      thumb: webkitScrollbar
        ? getComputedStyle(el, "::-webkit-scrollbar-thumb").backgroundColor
        : style.getPropertyValue("scrollbar-color"),
      expectedThumb,
      webkitScrollbar,
    };
  });

  expect(appearance.selection).toBe("rgba(148, 163, 184, 0.3)");
  expect(appearance.width).toBe(appearance.webkitScrollbar ? "6px" : "thin");
  expect(appearance.thumb).toContain(appearance.expectedThumb);
});

test("a shared link previews as something", async ({ page }) => {
  // Permalinks are a headline feature and every one of them rendered as a bare URL in every client
  // it was pasted into.
  await installFeeds(page);
  await page.goto("/");
  const meta = async (attr: string, value: string): Promise<string | null> =>
    page.locator(`meta[${attr}="${value}"]`).getAttribute("content");

  expect(await meta("property", "og:title")).toBe("meanwhile.");
  expect(await meta("property", "og:image")).toMatch(/^https:\/\/.+\/share\.png$/);
  expect(await meta("property", "og:image:alt")).toBeTruthy();
  expect(await meta("name", "twitter:card")).toBe("summary_large_image");

  const res = await page.request.get("/share.png");
  expect(res.status()).toBe(200);
  expect(Number(res.headers()["content-length"] ?? 0)).toBeGreaterThan(10_000);
});

test("the globe keeps a generous desktop and expanded phone canvas", async ({ page }) => {
  // The tablet band gave the rail an `auto` row and the canvas the remainder. On a 900 by 700 laptop that
  // remainder was 153px, and every screenshot of the band had been taken tall enough to hide it.
  await installFeeds(page);
  await page.goto("/");
  await expect(page.locator("canvas")).toBeVisible({ timeout: 25_000 });

  for (const [w, h] of [
    [768, 640],
    [900, 700],
    [1279, 700],
    [1280, 820],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width: w, height: h });
    if (w < 768) await page.getByRole("separator", { name: "Sheet height" }).press("End");
    await page.waitForTimeout(500);
    const share = await page.evaluate(
      () =>
        (document.querySelector("canvas") as HTMLElement).getBoundingClientRect().height / window.innerHeight,
    );
    // Phone story browsing starts compact; its More globe action must still provide room to explore.
    expect(share, `canvas share at ${w}x${h}`).toBeGreaterThanOrEqual(0.44);
  }
});

test("nothing is painted pure black", async ({ page }) => {
  await installFeeds(page);
  await page.goto("/");
  await waitForData(page);

  const blacks = await page.evaluate(() => {
    const found: string[] = [];
    for (const el of Array.from(document.querySelectorAll("*"))) {
      const style = getComputedStyle(el);
      for (const value of [style.backgroundColor, style.color]) {
        if (/^rgba?\(0,\s*0,\s*0(,\s*1)?\)$/.test(value)) {
          found.push(`${el.tagName.toLowerCase()} ${value}`);
        }
      }
    }
    return found;
  });
  // True black kills the sense of depth on a sphere and leaves the rim light nowhere to fall off.
  expect(blacks).toEqual([]);
});

test("the colourblind ramp survives a reload", async ({ page }) => {
  await installFeeds(page);
  await page.goto("/");
  await waitForData(page);
  await earthquakeOptions(page);

  const toggle = page.getByRole("button", { name: /magnitude colors/i });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");

  await page.reload();
  await waitForData(page);
  await earthquakeOptions(page);
  // Persisted, because re-choosing an accessibility setting every visit is its own barrier.
  await expect(page.getByRole("button", { name: /magnitude colors/i })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

/* Left to eyes, deliberately. These are the section 13 rules a computer cannot judge: See ARCHITECTURE.md#e2edesignspects. */

test("opening Timeline and controls makes the transport and filters reachable", async ({ page }) => {
  await installFeeds(page);
  await page.goto("/");
  await waitForData(page);
  await openLayer(page);
  await openEarthquakeTools(page);
  for (const [width, height] of [
    [1440, 900],
    [1280, 800],
    [1024, 768],
    [900, 1000],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const control of [
      page.getByRole("slider", { name: "Time in the window", exact: true }),
      page.locator("#mag"),
      page.getByRole("group", { name: "Window", exact: true }),
    ]) {
      await control.evaluate((node) => node.scrollIntoView({ block: "center" }));
      await expect(control, `control reachable at ${width}×${height}`).toBeInViewport({ ratio: 1 });
    }
  }
});

/*
 * One scrollbar in the rail, not two. The event list used to be its own scroll container inside a column
 * that also scrolls: the rail's bar reached its end with 2,386px of list still inside it, so it lied about
 * how much was left, and which of the two a wheel moved depended on where the pointer happened to be.
 *
 * Only at xl. Narrower, the list has its own grid column or the rail is a sheet under the globe, and there
 * a box of its own is right.
 */
test("the desktop rail is the only thing in it that scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await installFeeds(page, { count: 200 });
  await page.goto("/");
  await waitForData(page);
  await openLayer(page);

  const more = page.getByRole("button", { name: "More reports" });
  for (let count = 5; count < 60; count += 5) await more.click();
  await expect(reportButtons(page)).toHaveCount(60);

  const seen = await page.evaluate(() => {
    const rail = document.querySelector(".rail") as HTMLElement;
    const nested = Array.from(rail.querySelectorAll("*"))
      .filter((el) => {
        const style = getComputedStyle(el);
        return (
          (style.overflowY === "auto" || style.overflowY === "scroll") &&
          el.scrollHeight > el.clientHeight + 1
        );
      })
      .map((el) => (el.className || "").toString().slice(0, 24));
    return { railMax: rail.scrollHeight - rail.clientHeight, nested };
  });

  // The regions box is the one exception: it is a sized widget with a drag handle, 132px tall.
  expect(
    seen.nested.filter((c) => !c.includes("rail-regions")),
    "no second scroller",
  ).toEqual([]);
  // And the rail's own scroll covers the list, rather than stopping short of it.
  expect(seen.railMax, "the rail scrolls past the whole list").toBeGreaterThan(2_000);
});

/*
 * The regions box chains out. It is 132px inside a column that scrolls three thousand, so `contain` there
 * stops a wheel dead at its own end and the way out is to move the pointer somewhere else first.
 */
test("scrolling over the regions box carries on into the rail", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await installFeeds(page, { count: 200 });
  await page.goto("/");
  await waitForData(page);
  await openLayer(page);
  await page.waitForTimeout(1_200);

  // At the bottom, where the box is on screen and already scrolled to its own top.
  await page.locator(".rail-regions").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const before = await page.evaluate(() => ({
    rail: (document.querySelector(".rail") as HTMLElement).scrollTop,
    box: (document.querySelector(".rail-regions") as HTMLElement).scrollTop,
  }));
  expect(before.rail, "the rail has somewhere to come back from").toBeGreaterThan(200);
  expect(before.box, "the box starts at its own top").toBe(0);

  // Wheel up, over the box. It cannot scroll up, so the gesture has to reach the rail behind it.
  const box = (await page.locator(".rail-regions").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let i = 0; i < 6; i += 1) await page.mouse.wheel(0, -120);
  await page.waitForTimeout(500);

  const after = await page.evaluate(() => (document.querySelector(".rail") as HTMLElement).scrollTop);
  expect(after, "the wheel carried on into the rail").toBeLessThan(before.rail);
});

test("recent reports start in view and additional reports stay reachable", async ({ page }) => {
  await installFeeds(page, { count: 400 });
  for (const [width, height] of [
    [1440, 900],
    [1512, 982],
    [1024, 768],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await waitForData(page);
    await openLayer(page);
    const rows = reportButtons(page);
    await expect(rows).toHaveCount(5);
    await expect(rows.first()).toBeInViewport({ ratio: 1 });
    await page.getByRole("button", { name: "More reports" }).click();
    await expect(rows).toHaveCount(10);
    await rows.last().scrollIntoViewIfNeeded();
    await expect(rows.last()).toBeInViewport({ ratio: 1 });
    if (width === 1024 && process.env["EIF_CAPTURE_UI"])
      await page.screenshot({ path: `${process.env["EIF_CAPTURE_UI"]}/rows-1024.png` });
  }
});
