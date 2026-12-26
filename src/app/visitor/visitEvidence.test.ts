import { describe, expect, it } from "vitest";
import { readVisit, type Visit } from "./library";
import { visitEvidence } from "./visitEvidence";

const at = Date.UTC(2022, 0, 15, 8, 59);
const visit: Visit = {
  id: "tonga",
  seen: at,
  position: { moment: { id: "tonga", at, choice: "PHNL", map: false } },
};

describe("source-stamped kept evidence", () => {
  it("keeps the viewing site and sky calculation with shared horizon moments", () => {
    const evidence = (id: string, choice: string, at: number) =>
      visitEvidence({ id, seen: at, position: { moment: { id, choice, at, map: false } } });
    expect(evidence("midnight", "june", Date.UTC(2026, 5, 20, 22))).toMatchObject({
      place: "Tromsø, Norway",
      kind: "Calculated sky",
      reading: expect.stringMatching(/^Solar elevation [0-9.]+°$/),
      source: "NOAA solar equations",
    });
    expect(evidence("trails", "south", Date.UTC(2026, 5, 15, 3))).toMatchObject({
      place: "Ushuaia, Argentina",
      reading: "South celestial pole",
      source: "Yale Bright Star Catalogue",
    });
  });
  it("ties the exported pressure and marked trace to the exact saved station and minute", () => {
    const evidence = visitEvidence(visit);
    expect(evidence.place).toBe("Honolulu");
    expect(evidence.reading).toBe("1017.75 hPa");
    expect(evidence.time).toContain("08:59");
    expect(evidence.trace?.selected).toBe(44);
    expect(evidence.trace?.values[44]?.toFixed(2)).toBe("1017.75");
  });
  it("does not substitute the nearest pressure outside recorded station coverage", () => {
    const evidence = visitEvidence({
      ...visit,
      position: { moment: { ...visit.position.moment!, at: Date.UTC(2022, 0, 15, 4, 20) } },
    });
    expect(evidence.trace).toBeUndefined();
    expect(evidence.detail).toContain("No station reading");
  });
  it("labels radar retention and calculated sky honestly", () => {
    expect(
      visitEvidence({ id: "radar", seen: at, position: { radar: { map: false, region: "world", at } } }),
    ).toMatchObject({ source: "RainViewer", kind: "Saved scan time" });
    const sky = visitEvidence({
      id: "sky",
      seen: at,
      position: { sky: { city: "Seoul", at, look: { azimuth: 180, altitude: 20 } } },
    });
    expect(sky.kind).toBe("Calculated sky");
    expect(sky.reading).toMatch(/^Moon -?\d/);
  });
  it("keeps bounded notes without persisting unrecognized fields", () => {
    expect(readVisit({ ...visit, note: "  A pulse across the ocean.  ", secret: "drop" })).toEqual({
      ...visit,
      note: "A pulse across the ocean.",
    });
    for (const note of ["x".repeat(281), 17, {}, " "])
      expect(readVisit({ ...visit, note })?.note).toBeUndefined();
  });
});

it("shows only the classification year on a saved Aral view", () => {
  const at = Date.UTC(2021, 5, 1, 12);
  expect(
    visitEvidence({ id: "aral", seen: at, position: { moment: { id: "aral", at, map: true } } }),
  ).toMatchObject({
    time: "2021",
    kind: "Annual water classification",
    source: "European Commission JRC · Global Surface Water",
  });
});

it("recovers the exact Katrina fix across Saved, Find, and the evidence card", async () => {
  const { savedStationPoint } = await import("./savedStationPoint");
  const { findObservatory } = await import("./observatorySearch");
  const fixAt = Date.UTC(2005, 7, 29, 11, 10);
  const storm: Visit = {
    id: "katrina",
    seen: fixAt,
    position: { moment: { id: "katrina", at: fixAt, chapter: "compare", map: true } },
  };
  const library = { version: 2 as const, saved: [storm], recent: [storm] };
  const result = findObservatory("Buras 920", library);
  expect(result.saved).toEqual([storm]);
  expect(result.recent).toEqual([]);
  expect(savedStationPoint(storm)).toEqual({ lon: -89.6, lat: 29.3, label: "Buras landfall" });
  const evidence = visitEvidence(storm);
  expect(evidence).toMatchObject({ reading: "110 kt · 920 hPa", trace: { selected: 6, unit: "kt" } });
  expect(evidence.trace?.times?.at(-1)).toBe(fixAt);
  expect(
    visitEvidence({ ...storm, position: { moment: { ...storm.position.moment!, at: fixAt - 60000 } } }).trace,
  ).toBeUndefined();
});
