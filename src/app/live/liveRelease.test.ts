import { expect, it } from "vitest";
import { readStoryMoment } from "../observations/storyMoment";
import { skyCities } from "../tonight/cities";
import { evening, skyReading } from "./evening";
import { skySelection } from "./skySelection";
import { readShelf, shelfPath } from "./useLiveShelf";
import { earthToday } from "./edition";
import { snapshotMoment } from "./moment";
import type { SharedLive } from "./snapshot";

const now = Date.UTC(2026, 11, 21, 18);
const saved: SharedLive = {
  snapshot: {
    kind: "quake",
    at: now - 60000,
    id: "u1",
    source: "usgs",
    lat: 42,
    lon: -32,
    magnitude: 5.4,
    place: "North Atlantic",
    scale: "mww",
    depthKm: 10,
  },
  index: 2,
};

it("keeps a frozen day and the original tour stop across reloads and changing feeds", () => {
  const recap = earthToday(now, [snapshotMoment(saved.snapshot)]);
  const day = shelfPath(recap),
    moment = shelfPath(saved);
  const items = readShelf(
    JSON.stringify([day, moment, day, "https://example.org", "/share/day/x", "bad", null]),
    now + 86400000,
  );
  expect(items.map((i) => i.path)).toEqual([day, moment]);
  expect(items[0].entry).toEqual(recap);
  expect(items[1].entry).toEqual(saved);
  expect(readShelf("{", now)).toEqual([]);
  expect(readShelf(JSON.stringify([day, moment]), now - 3600000)).toEqual([]);
});

it("bounds the shelf and distinguishes different stops from the same tour", () => {
  const paths = Array.from({ length: 50 }, (_, index) =>
    shelfPath({ snapshot: { kind: "solar", at: now - Math.floor(index / 3) }, index: index % 3 }),
  );
  expect(readShelf(JSON.stringify(paths), now).map((i) => i.path)).toEqual(paths.slice(0, 40));
});

it.each(["Moon", "Ursids"])("opens the same %s view through a sky link", (name) => {
  const night = evening(skyCities[0], now);
  const { target } = skyReading(night, night.initial, name, null, now);
  expect(target.name).toBe(name);
  const { hash } = skySelection(night, night.initial, target);
  const story = readStoryMoment(new URLSearchParams(hash));
  expect(story?.sky).toMatchObject({
    city: "New York",
    at: night.initial,
    look: { azimuth: target.azimuth, altitude: target.altitude },
    nightStart: night.start,
  });
  if (name === "Moon") expect(story?.sky?.target).toBe("Moon");
  else expect(story?.sky?.shower).toBe(night.day);
  expect(hash).not.toMatch(/note|latitude|longitude|camera/);
});
