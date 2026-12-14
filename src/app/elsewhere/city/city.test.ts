import { describe, expect, it } from "vitest";
import { postcardFormats } from "../../film/postcardImage";
import { animatedPostcard } from "./animatedPostcard";
import { cityLight } from "./cityLight";
import { cityTime, cueIndex, cues, day, dusk, swing } from "./cityTime";
import { skyline } from "./skyline";

describe("Two worlds", () => {
  it("advances the Tokyo date only at midnight there", () => {
    expect(cityTime("ny", dusk)).toMatchObject({ time: "17:48", label: "EDT · 24 Sep" });
    expect(cityTime("tokyo", dusk)).toMatchObject({ time: "06:48", label: "JST · 25 Sep" });
    expect(cityTime("tokyo", 659)).toMatchObject({ time: "23:59", label: "JST · 24 Sep" });
    expect(cityTime("tokyo", 660)).toMatchObject({ time: "00:00", label: "JST · 25 Sep" });
    expect(cityTime("ny", day - 1).time).toBe("23:59");
    for (const [index, [minute]] of cues.entries()) expect(cueIndex(minute)).toBe(index);
  });
  it.each(["ny", "tokyo"] as const)("paints %s from the same time on each pass", (city) => {
    const light = cityLight(city, 0);
    expect(cityLight(city, 24)).toEqual(light);
    expect(cityLight(city, -1)).toEqual(cityLight(city, 23));
    expect(light.dark).toBeGreaterThan(cityLight(city, 12).dark as number);
    const svg = skyline(city, 0, "first");
    expect(svg).not.toMatch(/undefined|NaN|Infinity/);
    const ids = Array.from(svg.matchAll(/ id="([^"]+)"/g), ([, id]) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, ref] of svg.matchAll(/(?:url\(#|href="#)([\w-]+)/g)) expect(ids).toContain(ref);
    expect(skyline(city, 0, "second")).not.toContain("mwCityfirst");
    expect(skyline(city, 0, 'a"><script>')).not.toContain("<script>");
  });
});

describe("Living postcards", () => {
  it.each(postcardFormats)(
    "exports both illustrated clocks in a self-contained %s postcard",
    async (format) => {
      const minute = dusk - 10;
      const file = animatedPostcard(format, minute);
      expect(file.type).toMatch(/^text\/html/);
      expect(file.name).toBe("Meanwhile-New-York-Tokyo.html");
      const html = await file.text();
      expect(html).toContain('data-ratio="' + postcardFormats.indexOf(format) + '"');
      expect(html).not.toMatch(/(?:src=|href="https?:|@import|fetch\(|undefined|NaN)/);
      expect(html).toContain("prefers-reduced-motion");
      expect(html.match(/<svg /g)).toHaveLength(2);
      const { frames, offset } = JSON.parse(html.match(/id="sky">(.+?)<\/script>/)![1]);
      expect(frames).toHaveLength(swing * 2 + 1);
      for (const [i, city] of (["ny", "tokyo"] as const).entries()) {
        const { time, hour } = cityTime(city, minute);
        expect(html).toContain("<time>" + time + "</time>");
        expect(frames[offset][i]).toEqual({ time, light: cityLight(city, hour) });
        expect(frames[0][i].time).toBe(cityTime(city, dusk - swing).time);
        expect(frames.at(-1)[i].time).toBe(cityTime(city, dusk + swing).time);
      }
    },
  );
  it("rejects times outside the illustrated loop", () => {
    for (const minute of [NaN, -1, dusk + swing + 1])
      expect(() => animatedPostcard("3:2", minute)).toThrow("Invalid postcard");
  });
});
