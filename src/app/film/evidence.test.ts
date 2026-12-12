import { describe, expect, it } from "vitest";
import { storyById } from "../storyIndex";
import { filmEvidence } from "./evidence";

describe("film evidence", () => {
  it.each([
    ["aurora", "aurora"],
    ["meteor", "meteors"],
    ["orbit", "orbit"],
    ["shadow", "shadow"],
    ["sun", "sun"],
    ["lights", "lights"],
    ["transit", "sky"],
    ["storm", "katrina"],
    ["quake", "rupture"],
    ["lava", "kilauea"],
    ["strike", "megaflash"],
    ["fire", "fire"],
    ["water", "drifter"],
    ["weather", "atmospheric-river"],
  ])("connects %s to its published story", (scene, story) => {
    const evidence = filmEvidence(scene, 0.5);
    expect(evidence?.story).toBe(story);
    expect(storyById(evidence?.story)?.id).toBe(story);
    expect(evidence?.label.length).toBeLessThanOrEqual(25);
    expect(evidence?.note.trim()).toBeTruthy();
  });

  it.each([
    [-0.1, "katrina"],
    [0, "katrina"],
    [0.166, "katrina"],
    [0.167, "rupture"],
    [0.499, "rupture"],
    [0.5, "kilauea"],
    [0.833, "kilauea"],
    [0.834, "tonga"],
    [1, "tonga"],
    [1.1, "tonga"],
  ] as const)("opens the nearest time machine record at %s", (position, story) => {
    const record = filmEvidence("time", position);
    expect(storyById(record?.story)?.id).toBe(story);
  });

  it.each(["discover", "ambient", "share", "unknown", "constructor", "__proto__"])(
    "omits the story action for %s",
    (id) => {
      expect(filmEvidence(id, 0)).toBeUndefined();
    },
  );
});
