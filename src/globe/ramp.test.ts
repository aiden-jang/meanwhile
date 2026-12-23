import { expect, it } from "vitest";
import { rampColorAt } from "./ramp";
import { rampTexture } from "./rampTexture";

it.each(["thermal", "cividis"] as const)(
  "keeps all 256 %s legend samples aligned with GPU colors",
  (name) => {
    const texture = rampTexture(name);
    expect(texture.image.width).toBe(256);
    expect(texture.image.height).toBe(1);
    const pixels = texture.image.data;
    if (!pixels) throw new Error("Missing ramp texture data");
    for (let x = 0; x < 256; x++) {
      const i = x * 4;
      expect(rampColorAt(name, x / 255)).toBe(`rgb(${pixels[i]}, ${pixels[i + 1]}, ${pixels[i + 2]})`);
      expect(pixels[i + 3]).toBe(255);
    }
    expect(rampColorAt(name, -1)).toBe(name === "thermal" ? "rgb(59, 42, 99)" : "rgb(0, 34, 78)");
    expect(rampColorAt(name, 2)).toBe(name === "thermal" ? "rgb(245, 194, 66)" : "rgb(254, 232, 56)");
    texture.dispose();
  },
);
