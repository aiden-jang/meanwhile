import { expect, it } from "vitest";
import { skyFrame } from "./paintSky";

it("keeps a full Moon and compass above the planner date when the events list scrolls", () => {
  for (const [w, h, caption] of [
    [320, 710, 215],
    [375, 725, 251],
    [667, 690, 215],
    [390, 844, 317],
    [760, 1300, 335],
  ]) {
    const { phone, base } = skyFrame(w, h, caption);
    expect(phone).toBe(true);
    expect(base + 24).toBeLessThanOrEqual(caption);
    expect(base - 57).toBeGreaterThan(64);
    expect(base).toBeGreaterThan(109);
  }
});
it("uses the desktop layout alongside the caption and preserves the original postcard framing", () => {
  expect(skyFrame(768, 1024, 100)).toEqual({ phone: false, base: 1024 * 0.7 });
  expect(skyFrame(540, 960)).toEqual({ phone: true, base: 960 * 0.415 });
  expect(skyFrame(820, 1024)).toEqual({ phone: true, base: 1024 * 0.415 });
});
