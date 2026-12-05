import { afterEach, expect, it, vi } from "vitest";
import { plateCenter } from "../../app/observations/plateTrack";
import { deepTime } from "./deepTime";
import archive from "./recordings/deep-time.json";

afterEach(() => vi.unstubAllGlobals());

it("uses the same recorded position for a named place and its exact present coordinates", async () => {
  const fetch = vi.fn(async () => Response.json(archive));
  vi.stubGlobal("fetch", fetch);
  const signal = new AbortController().signal;
  const name = deepTime.options![0]!.id;
  expect(name).toBe("Rio de Janeiro");
  const [named, pinned, noPin] = await Promise.all([
    deepTime.load(name, signal),
    deepTime.load("pin:-43.17,-22.91", signal),
    deepTime.load("none", signal),
  ]);
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(named.frames[12]!.plateTrack!.fixes).toEqual(pinned.frames[12]!.plateTrack!.fixes);
  expect(named.frames[12]!.plateTrack!.fixes[12]).toEqual({ at: 12, age: 120, lon: -17.8532, lat: -36.8851 });
  expect(named.frames.every(({ raster }) => raster?.url)).toBe(true);
  expect(noPin.frames.every((f) => !f.plateTrack && !f.marks?.length)).toBe(true);
});

it("frames a track across the date line on the Pacific side", () => {
  expect(
    plateCenter([
      { lon: 174, lat: -2 },
      { lon: -176, lat: 12 },
    ]),
  ).toEqual({ lon: 179, lat: 5 });
});
