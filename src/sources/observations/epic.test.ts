import { expect, it } from "vitest";
import { epic, epicFrames } from "./epic";

it("keeps the dated photographs paired with DSCOVR’s ground positions across the dateline", async () => {
  const data = await epic.load("transit", new AbortController().signal);
  expect(data.frames).toHaveLength(20);
  expect(data.frames[data.initial!]).toMatchObject({
    at: Date.parse("2015-07-16T21:37:09Z"),
    camera: { lon: -133.216176, lat: 15.094227 },
    measurements: [{ value: "1,519,458 km" }],
  });
  expect(data.frames.at(-1)).toMatchObject({
    at: Date.parse("2015-07-17T00:46:04Z"),
    camera: { lon: 179.553512, lat: 15.042883 },
  });
  expect(new Set(data.frames.map((f) => f.photograph?.url)).size).toBe(20);
  expect(data.frames.every((f, i) => i === 0 || f.at > data.frames[i - 1]!.at)).toBe(true);
});

it("takes the latest image’s center and Earth distance from that image’s published fields", () => {
  const [capture] = epicFrames([
    {
      date: "2025-04-07 01:02:03",
      image: "epic_1b_20250407010203",
      centroid_coordinates: { lon: 53.2, lat: 12.3 },
      dscovr_j2000_position: { x: 300000, y: 400000, z: 0 },
    },
  ]);
  expect(capture).toMatchObject({
    at: Date.parse("2025-04-07T01:02:03Z"),
    camera: { lon: 53.2, lat: 12.3 },
    photograph: {
      url: "https://epic.gsfc.nasa.gov/archive/natural/2025/04/07/jpg/epic_1b_20250407010203.jpg",
    },
    measurements: [{ value: "500,000 km" }],
  });
});
