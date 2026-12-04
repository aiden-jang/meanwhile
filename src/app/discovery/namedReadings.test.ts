import { expect, it } from "vitest";
import { findStories } from "../storyIndex";
import { openNamedReading } from "./namedReadings";

it.each([
  ["Monterey Canyon", "swell", "156"],
  ["point reyes", "swell", "029"],
  ["Mokapu buoy", "swell", "098"],
  ["Central Valley", "water", "Central Valley"],
  ["Northern California water", "water", "Northern California"],
])("opens the selected site for %s", (query, id, choice) => {
  const site = findStories(query).find((story) => story.id === id)?.site;
  expect(site?.choice).toBe(choice);
  expect(openNamedReading(site!, true).position.moment).toEqual({ id, choice, map: true });
});

it("keeps broad and unrelated searches independent of station selection", () => {
  expect(findStories("California").every((story) => !story.site)).toBe(true);
  expect(findStories("Monterey volcano")).toEqual([]);
  expect(findStories("Point Reyes", "night")).toEqual([]);
});
