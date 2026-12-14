import { describe, expect, it } from "vitest";
import { cinemaIds, elsewhereIds, filmIds, isCinemaId, isFilm } from "../film/filmIds";
import { filmUrl } from "../film/filmLocation";
import { elsewhere } from "./catalogue";

describe("Elsewhere in Cinema", () => {
  it("keeps every original film in place and gives each new scene its own address", () => {
    expect(cinemaIds.slice(0, filmIds.length)).toEqual(filmIds);
    expect(new Set(cinemaIds).size).toBe(cinemaIds.length);
    expect(Object.keys(elsewhere)).toEqual([...elsewhereIds]);
    const start = "https://example.org/?layer=radar&film=lights#story=sky";
    for (const id of elsewhereIds) {
      expect(isCinemaId(id)).toBe(true);
      expect(isFilm(id)).toBe(false);
      expect(elsewhere[id].title).toBeTruthy();
      expect(elsewhere[id].note).toBeTruthy();
      const next = new URL(filmUrl(id, start), start);
      expect(next.searchParams.getAll("film")).toEqual([id]);
      expect(filmUrl(null, next.href)).toBe("/?layer=radar#story=sky");
    }
  });

  it("ignores unknown scenes and leaves all original links valid", () => {
    for (const id of [null, "", "constructor", "then", "prototype", "__proto__", "Two", "flight/"]) {
      expect(isCinemaId(id)).toBe(false);
    }
    for (const id of filmIds) expect(isCinemaId(id)).toBe(true);
  });
});
