import { describe, expect, it } from "vitest";
import { filmIds, filmForStory, isFilm } from "./filmIds";
import { filmTime, sceneProgress } from "./filmTime";
import { filmEvidence } from "./evidence";
import { films } from "./films";
import { filmUrl } from "./filmLocation";

describe("cinema index", () => {
  it("opens every illustrated story from the corresponding observation", () => {
    expect(new Set(filmIds).size).toBe(filmIds.length);
    for (const id of filmIds) {
      const film = films[id];
      expect(film.title).toBeTruthy();
      expect(film.start).toBe(sceneProgress(film.start));
      const evidence = filmEvidence(id, film.start);
      if (evidence && id !== "time") expect(filmForStory(evidence.story)).toBe(id);
      if (!["discover", "ambient", "share"].includes(id)) expect(evidence).toBeDefined();
    }
    expect(filmForStory(null)).toBe("discover");
    expect(isFilm("__proto__")).toBe(false);
  });
  it("preserves the selected globe, other search parameters and story on exit", () => {
    const url = "https://example.org/?screen=landing#story=eruption&t=10";
    const opened = filmUrl("storm", url);
    expect(opened).toBe("/?screen=landing&film=storm#story=eruption&t=10");
    expect(filmUrl(null, new URL(opened, url).href)).toBe("/?screen=landing#story=eruption&t=10");
  });
  it("crosses midnight and month boundaries without skipping the last stop", () => {
    expect(filmTime("aurora", 0.5)).toBe("00:00");
    expect(filmTime("meteor", 1)).toBe("05:00");
    expect(filmTime("lava", 29 / 32)).toBe("1 Jun");
    expect(filmTime("lava", 1)).toBe("4 Jun");
    expect(filmTime("shadow", 0.5)).toBe("00:00");
    expect(filmTime("water", 2)).toBe("Day 90");
    expect(filmTime("orbit", NaN)).toBe("00:00");
  });
});
