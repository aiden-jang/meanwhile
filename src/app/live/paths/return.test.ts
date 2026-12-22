import { expect, it } from "vitest";
import { readShelf } from "../useLiveShelf";
import { eveningFor } from "../evening";
import { sightsTonight } from "./schedule";
import { byName } from "./links";
import { keptPath, type Kept } from "./kept";

const now = Date.UTC(2026, 11, 22, 16);
it("keeps city order, the chosen weekly stop and historical daylight after reload", () => {
  const items: Kept[] = [
    {
      page: "archive",
      history: {
        at: Date.UTC(1921, 4, 1, 14),
        reference: now,
        split: 0,
        focus: { site: "Dallas", lon: -96.8, lat: 32.78 },
      },
    },
    { page: "archive", history: { at: Date.UTC(2024, 3, 8, 18, 42), reference: 0, split: null } },
    { page: "pair", pair: { first: "São Paulo", second: "Tromsø", at: now } },
    { page: "week", week: { end: Date.UTC(2026, 11, 22), stop: 2, coverage: "++", quake: null } },
  ];
  const paths = items.map(keptPath);
  const stored = readShelf(JSON.stringify([...paths, ...paths]), now);
  expect(stored.map((i) => i.entry)).toEqual(items);
  expect(stored.map((i) => i.path)).toEqual(paths);
});
it("rejects impossible saved dates and slider positions separately", () => {
  const bad = [now + 60000, Date.UTC(1899, 0), now - 1].map((at) =>
    keptPath({ page: "archive", history: { at, reference: now, split: 3 } }),
  );
  const view = { at: now - 86400000, reference: now, split: 101 };
  bad.push(
    keptPath({
      page: "archive",
      history: { ...view, split: 50, focus: { site: "Dallas", lon: 181, lat: 32.78 } },
    }),
  );
  expect(readShelf(JSON.stringify([...bad, keptPath({ page: "archive", history: view })]), now)).toEqual([]);
});
it("keeps civil evenings across both changes of the New York clock", () => {
  for (const day of ["2026-03-07", "2026-03-08", "2026-10-31", "2026-11-01"]) {
    const night = eveningFor(byName("New York"), Date.parse("2026-03-01"), day);
    expect(new Date(night.start).toLocaleDateString("sv-SE", { timeZone: night.city.zone })).toBe(day);
    expect(night.end).toBeGreaterThan(night.start);
    const sights = sightsTonight(night, night.start);
    expect(sights.length).toBeGreaterThan(0);
    expect(sights.every((s) => s.when >= night.start && s.when < night.end)).toBe(true);
  }
});
it("keeps a polar day empty and after-midnight sights on the correct night", () => {
  const summer = eveningFor(byName("Tromsø"), now, "2027-06-21");
  expect(sightsTonight(summer, summer.start)).toEqual([]);
  const night = eveningFor(byName("New York"), now, "2026-12-24");
  expect(
    sightsTonight(night, now).some(
      (s) => new Date(s.when).toLocaleDateString("sv-SE", { timeZone: night.city.zone }) === "2026-12-25",
    ),
  ).toBe(true);
});
