import { expect, it } from "vitest";
import { skyCities } from "../tonight/cities";
import { evening, skyReading } from "./evening";
import { localNightOn } from "../../geo/tonight";

const ny = skyCities[0],
  at = Date.UTC(2026, 11, 21, 18);
it("keeps the evening date after midnight and rolls forward at sunrise", () => {
  const night = evening(ny, at);
  expect(night.day).toBe("2026-12-21");
  expect(night.clock(night.start)).toBe("4:32 PM");
  expect(night.clock(night.end)).toBe("7:17 AM");
  expect(night.clock(night.rise!)).toBe("2:05 PM");
  expect(evening(ny, Date.UTC(2026, 11, 22, 7)).start).toBe(night.start);
  expect(evening(ny, night.end).day).toBe("2026-12-22");
  const frame = skyReading(night, night.initial, "Moon", null, at);
  expect(frame.target.lit).toBe(93);
  expect(frame.sights.map((s) => s.name)).toContain("Ursids");
  expect(skyReading(night, night.start, "Ursids", null, at).target.name).not.toBe("Ursids");
});
it("does not turn a remote, stale or untimed aurora into a local prediction", () => {
  const city = skyCities.find((c) => c.name === "Reykjavík")!;
  const n = evening(city, at),
    t = n.start + 5 * 3600000;
  const grid = new Uint8Array(360 * 181);
  const data = { grid, forecastAt: t, peak: 68 };
  const read = (when = t, now = t) => skyReading(n, when, "Aurora", data, now).target.kind;
  expect(read()).not.toBe("aurora");
  grid[(90 + 64) * 360 + 338] = 68;
  expect(read()).toBe("aurora");
  expect(read(t + 16 * 60000)).not.toBe("aurora");
  expect(read(t, t + 91 * 60000)).not.toBe("aurora");
  expect(skyReading(n, t, "Aurora", { ...data, estimatedTime: true }, t).target.kind).not.toBe("aurora");
});
it("keeps the local interval across DST, polar days and the date line", () => {
  for (const city of skyCities) {
    for (const day of ["2026-03-07", "2026-10-31", "2026-06-21", "2026-12-21"]) {
      const bounds = localNightOn(city, day);
      const n = evening(city, bounds.start + 3600000);
      expect(n.day).toBe(day);
      expect(n.initial).toBeGreaterThanOrEqual(n.start);
      expect(n.initial).toBeLessThanOrEqual(n.end);
      for (const t of [n.start, n.initial, n.end]) {
        const frame = skyReading(n, t, "", null, at);
        expect(frame.sights.every((s) => s.altitude > 0)).toBe(true);
        expect(frame.target.name).toBeTruthy();
      }
    }
  }
});
