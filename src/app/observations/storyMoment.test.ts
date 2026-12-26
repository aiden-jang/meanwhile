import { expect, test } from "vitest";
import { readStoryMoment, writeStoryMoment } from "./storyMoment";
import { findStories, searchStories } from "../storyIndex";
import { initialScene } from "../observatoryState";
import { storyShare } from "./storyShare";
import { storyChoice } from "../earth-stories/storySelection";

test("every story has a unique address across catalogues", () => {
  const ids = searchStories.map(({ id }) => id);
  expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  expect(findStories("River Pulse").map(({ id }) => id)).toEqual(["river"]);
  expect(findStories("Atmospheric River").map(({ id }) => id)).toEqual(["atmospheric-river"]);
  for (const id of ids) expect(readStoryMoment(new URLSearchParams({ story: id }))?.id).toBe(id);
});

test("story links keep the existing scene defaults and shared scene overrides", () => {
  const link = (id: string) => ({ id, map: false });
  expect(initialScene({ story: link("orbit"), scene: "live" })).toBe("night");
  expect(initialScene({ story: link("rupture") })).toBe("depth");
  expect(initialScene({ story: link("radar"), scene: "night" })).toBe("live");
  expect(initialScene({ story: link("deep") })).toBe("live");
  expect(initialScene({ story: link("deep"), scene: "depth" })).toBe("depth");
});

test.each([
  ["midnight", "Midnight Sun", "august", "june", Date.UTC(2026, 7, 20, 22)],
  ["trails", "Star Trails", "south", "north", Date.UTC(2026, 5, 15, 3)],
] as const)("a shared %s reopens the selected sky at the same instant", (id, title, choice, fallback, at) => {
  const moment = { id, choice, at, map: false };
  const share = storyShare(moment, "https://meanwhile.example/#story=sky");
  const restored = readStoryMoment(new URLSearchParams(new URL(share.url).hash.slice(1)));
  expect(share.title).toContain(title);
  expect(restored).toEqual(moment);
  expect(initialScene({ story: restored! })).toBe("night");
  expect(storyChoice(id, restored?.choice)).toBe(choice);
  expect(storyChoice(id, "invalid")).toBe(fallback);
});

test("story links preserve a subsecond sample, city, projection, selection and chapter", () => {
  const moment = {
    id: "megaflash",
    at: 1508662606921,
    city: "São Paulo",
    choice: "station:1",
    chapter: "slice",
    map: true,
  };
  const params = new URLSearchParams();
  writeStoryMoment(params, moment);
  expect(readStoryMoment(params)).toEqual(moment);
  expect(params.get("v")).toBe("observe");
  expect(params.has("play")).toBe(false);
});

test("older unpinned Deep Time visits keep their age and projection, while fresh opens use the default pin", () => {
  const params = new URLSearchParams("story=deep&p=map&t=23&choice=");
  const unpinned = { id: "deep", map: true, at: 23, choice: "none" };
  expect(readStoryMoment(params)).toEqual(unpinned);
  writeStoryMoment(params, unpinned);
  expect(readStoryMoment(params)).toEqual(unpinned);
  params.delete("choice");
  expect(readStoryMoment(params)?.choice).toBeUndefined();
});

test("malformed links cannot select arbitrary modules or nonfinite times", () => {
  expect(readStoryMoment(new URLSearchParams("story=../../secrets"))).toBeUndefined();
  for (const time of ["NaN", "Infinity", "", "9999999999999999"])
    expect(readStoryMoment(new URLSearchParams(`story=fault&t=${time}&choice=%3Cscript%3E`))).toEqual({
      id: "fault",
      map: false,
    });
  expect(readStoryMoment(new URLSearchParams("story=north&t=-2208945600000"))?.at).toBe(-2208945600000);
});

test("story search spans scenes, handles accents, and requires every search term", () => {
  expect(findStories("TOHOKU 2011").map((s) => s.id)).toEqual(["rupture"]);
  expect(findStories("kilauea").map((s) => s.id)).toContain("kilauea");
  expect(findStories("comet").map((s) => s.id)).toContain("comet");
  expect(findStories("California GRACE").map((s) => s.id)).toEqual(["water"]);
  expect(findStories("moon landing").map((story) => story.id)).toContain("moonfall");
  expect(findStories("underwater").map((story) => story.id)).toContain("float");
  expect(findStories("comet volcano")).toEqual([]);
  expect(findStories("   ")).toEqual([]);
});

test("sky links round trip a night path and rover links reject invalid stops", () => {
  const sky = {
    city: "Tokyo",
    at: 1794002400000,
    look: { azimuth: 180, altitude: 16 },
    nightStart: 1793964000000,
    target: "Saturn",
    trail: true,
    following: false,
    orbit: true,
  };
  const moment = { id: "sky", city: sky.city, at: sky.at, map: false, sky };
  const params = new URLSearchParams();
  writeStoryMoment(params, moment);
  expect(readStoryMoment(params)).toEqual(moment);
  params.set("story", "moonfall");
  params.set("rover", "1,0,999");
  expect(readStoryMoment(params)?.sky?.lunar).toBeUndefined();
  params.set("look", ",16");
  expect(readStoryMoment(params)?.sky).toBeUndefined();
});

test("a journey link restores only a matching stop and preserves the Tonga pressure view", () => {
  const params = new URLSearchParams();
  const moment = {
    id: "tonga",
    map: true,
    journey: { id: "through-the-air", step: 2 },
    tongaView: { phase: "inspect" as const, held: true, elapsed: 5142.5, anchor: 601, station: "SFO" },
  };
  writeStoryMoment(params, moment);
  expect(readStoryMoment(params)).toEqual(moment);
  params.set("stop", "0");
  params.set("pulse", "follow,1,Infinity,600,SFO");
  expect(readStoryMoment(params)).toEqual({ id: "tonga", map: true });
});
