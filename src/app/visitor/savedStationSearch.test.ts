import { describe, expect, it } from "vitest";
import { emptyLibrary, type Visit } from "./library";
import { findObservatory } from "./observatorySearch";
import { savedStationPoint } from "./savedStationPoint";
import { visitNote } from "./VisitShelf";
import { castAt, pacificMoment } from "../pacific/pacificMoment";

const at = Date.UTC(2022, 0, 15, 8, 59);
const pressure: Visit = {
  id: "tonga",
  seen: at,
  position: { moment: { id: "tonga", choice: "PHNL", chapter: "pressure", at, map: true } },
};
const cast: Visit = {
  id: "pacific",
  seen: castAt,
  position: { moment: pacificMoment({ position: 1000, profile: true }, true) },
};
const library = { ...emptyLibrary(), saved: [pressure, cast] };
describe("station evidence in Find", () => {
  it.each(["PHNL 08:59", "Honolulu 1017.75 hPa", "PHNL 2022-01-15"])(
    "recovers the kept minute for %s",
    (term) => {
      expect(findObservatory(term, library).saved).toEqual([pressure]);
      expect(visitNote(pressure)).toContain("Honolulu · 1017.75 hPa · 08:59 UTC");
      expect(savedStationPoint(pressure)?.label).toBe("Honolulu");
    },
  );
  it.each(["4802 dbar", "ALOHA 1.52", "1.52 2024-12-19"])("recovers the selected cast for %s", (term) => {
    expect(findObservatory(term, library).saved).toEqual([cast]);
    expect(savedStationPoint(cast)?.label).toBe("Station ALOHA");
  });
  it("lists an identical kept station minute once, preserving nearby recent samples and the empty-query recents", () => {
    const next = { ...pressure, position: { moment: { ...pressure.position.moment!, at: at + 60_000 } } };
    const recent = [pressure, next];
    const result = findObservatory("Honolulu", { ...library, recent });
    expect(result.saved).toEqual([pressure]);
    expect(result.recent).toEqual([next]);
    expect(findObservatory("", { ...library, recent }).recent).toEqual(recent);
  });
  it("does not present a missing or unmatched station reading as measured", () => {
    const missing = {
      ...pressure,
      position: { moment: { ...pressure.position.moment!, at: at + 86400000 } },
    };
    expect(savedStationPoint(missing)).toBeUndefined();
    expect(findObservatory("1017.75", { ...library, saved: [missing] }).saved).toEqual([]);
  });
});
