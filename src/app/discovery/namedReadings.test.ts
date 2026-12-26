import { expect, it } from "vitest";
import { findStories } from "../storyIndex";
import { openNamedReading } from "./namedReadings";

it.each([
  ["Monterey Canyon", "swell", "156"],
  ["point reyes", "swell", "029"],
  ["Mokapu buoy", "swell", "098"],
  ["Central Valley", "water", "Central Valley"],
  ["Northern California water", "water", "Northern California"],
  ["Tromso Star Trails", "trails", "north"],
  ["northern sky", "trails", "north"],
  ["Ushuaia", "trails", "south"],
  ["southern hemisphere stars", "trails", "south"],
  ["Tromsø May", "midnight", "may"],
  ["21 June", "midnight", "june"],
  ["August midnight sun", "midnight", "august"],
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

it.each([
  ["Pangaea", "deep", "Rio de Janeiro", 23],
  ["Rio de Janeiro", "deep", "Rio de Janeiro", 0],
  ["Accra", "deep", "Accra", 0],
  ["Moon transit", "epic", "transit", Date.UTC(2015, 6, 16, 21, 37, 9)],
  ["California storm", "rain", "california-2023", Date.UTC(2023, 0, 5)],
])("opens the dated reading for %s in either projection", (query, id, choice, at) => {
  const site = findStories(String(query)).find((s) => s.id === id)?.site;
  expect(site).toBeDefined();
  for (const map of [false, true])
    expect(openNamedReading(site!, map).position.moment).toEqual({ id, choice, at, map });
});
