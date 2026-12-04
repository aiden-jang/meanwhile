import { asset, date, point, type EarthStoryData, type StoryFrame } from "./types";

import { archive } from "./archive";
import { fireSamples, heatColour } from "./fireSamples";

import radar from "../../sources/earth-stories/fault-radar.json";
import northData from "../../sources/earth-stories/north.json";

export const firstFaultSite = "11905";

export async function faultStory(): Promise<EarthStoryData> {
  const data = await archive("fault");
  const first = Date.parse("2019-07-04T17:33:49Z");
  const second = Date.parse("2019-07-06T03:19:53Z");
  const lines = data.lines as [number, number[][]][];
  const paths = lines.map(([event, points]) => ({
    event,
    points: points.map((p) => ({ ...point(p), lift: 0.0095 })),
    color: event === 0 ? 0xe5ba76 : 0xa8dce9,
  }));
  const sites = ["6.4", "7.1"]
    .flatMap((event) =>
      [...data.points]
        .filter((p) => p.event === event)
        .sort((a, b) => b.cm - a.cm)
        .filter((p, index, points) =>
          points.slice(0, index).every((q) => Math.hypot(p.lon - q.lon, p.lat - q.lat) > 0.025),
        )
        .slice(0, 6),
    )
    .map((p) => ({
      id: p.id,
      label: `${p.feature?.split(" (")[0] || "Survey site"} · ${p.id}`,
      lon: p.lon,
      lat: p.lat,
      at: p.event === "6.4" ? first : second,
      measurement: `${p.cm < 10 ? `${p.cm} cm` : `${(p.cm / 100).toFixed(2)} m`} ${p.sense.split(" - ")[0]!.toLowerCase()}`,
      observed: p.observed,
    }));
  return {
    target: { lon: -117.52, lat: 35.67, zoom: 3.15 },
    openingAt: second,
    timelineCues: true,
    playbackDuration: 10_200,
    lens: { globe: 17, map: 100 },
    frames: [
      {
        at: first,
        caption: "4 July · M6.4 surface rupture",
        raster: { url: asset("fault-relief.webp"), bounds: [-118.12, 35.2, -117.0, 36.2], opacity: 1 },
        flow: true,
        paths: paths.filter((p) => p.event === 0).map((p) => ({ ...p, trace: true })),
        marks: sites.filter((p) => p.at === first).map((p) => ({ ...p, size: 8, lift: 0.01 })),
      },
      {
        at: second,
        caption: "6 July UTC · M7.1 joins the fault system",
        raster: { url: asset("fault-relief.webp"), bounds: [-118.12, 35.2, -117.0, 36.2], opacity: 1 },
        flow: true,
        paths: paths.map((p) => ({ ...p, trace: p.event === 1 })),
        marks: sites.map((p) => ({ ...p, size: 8, lift: 0.01 })),
      },
      {
        at: date("2019-07-08"),
        caption: "ALOS-2 radar · movement across both earthquakes",
        raster: {
          url: asset(radar.image),
          sweep: true,
          bounds: radar.bounds as [number, number, number, number],
          opacity: 0.95,
        },
        paths,
        marks: sites.map((p) => ({ ...p, size: 8, lift: 0.01 })),
        measurements: [{ label: "One radar color cycle", value: "11.45 cm in line of sight" }],
      },
    ],
    chapters: [
      { at: first, label: "M6.4" },
      { at: second, label: "M7.1" },
      { at: date("2019-07-08"), label: "Radar sweep" },
    ],
    sites,
    legend: [
      { color: "#e5ba76", label: "M6.4 rupture" },
      { color: "#a8dce9", label: "M7.1 rupture" },
    ],
  };
}

export async function fireStory(): Promise<EarthStoryData> {
  const { detections } = await archive("fire");
  const passes = new Map<number, { from: number; to: number; seen: number }>();
  const cells = new Set<string>();
  const first: number[][] = [];
  let busiest = { at: 0, count: 0 };
  const frames: StoryFrame[] = [];
  // The archive generator keeps each acquisition contiguous.
  for (let to = 0; to < detections.length;) {
    const from = to;
    const at = detections[from]![0]!;
    while (detections[to]?.[0] === at) {
      const row = detections[to++]!;
      const key = `${row[1]!.toFixed(2)},${row[2]!.toFixed(2)}`;
      if (cells.has(key)) continue;
      cells.add(key);
      first.push(row);
    }
    passes.set(at, { from, to, seen: first.length });
    if (to - from > busiest.count) busiest = { at, count: to - from };
    frames.push({
      at,
      caption: "Heat detected by Suomi-NPP",
      fireSamples: fireSamples(detections.slice(from, to)),
      raster: {
        url: asset("fire-relief.webp"),
        bounds: [-121.7, 39.7, -120.2, 40.9],
        opacity: 1,
        feather: 0.13,
      },
      measurements: [
        { label: "Detections in this pass", value: (to - from).toLocaleString() },
        {
          label: "Grid cells seen so far",
          value: first.length.toLocaleString(),
        },
      ],
    });
  }
  const passDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  return {
    frames,
    geometry: (frame) => {
      const pass = passes.get(frame.at);
      const observed = pass ? first.slice(0, pass.seen) : first.filter(([at]) => at! <= frame.at);
      const current = pass ? detections.slice(pass.from, pass.to) : [];
      return {
        ...frame,
        marks: observed
          .map((r) => ({ lon: r[1]!, lat: r[2]!, lift: 0.0095, size: 2, color: 0x70564c }))
          .concat(
            current.map((r) => ({ lon: r[1]!, lat: r[2]!, lift: 0.0095, size: 3, color: heatColour(r[3]!) })),
          ),
      };
    },
    target: { lon: -120.97, lat: 40.3, zoom: 2.1 },
    openingAt: busiest.at,
    timelineLabel: "Satellite pass",
    timelineCues: true,
    lens: { globe: 21, map: 41 },
    chapters: [
      { at: frames[0]!.at, label: "First pass", timeLabel: passDate.format(frames[0]!.at) },
      { at: busiest.at, label: "Most detections", timeLabel: passDate.format(busiest.at) },
      { at: frames.at(-1)!.at, label: "Last pass", timeLabel: passDate.format(frames.at(-1)!.at) },
    ],
    legend: [
      { color: "#c87855", label: "Under 10 MW" },
      { color: "#ffb971", label: "10–50 MW" },
      { color: "#ffe4af", label: "50 MW and above" },
      { color: "#70564c", label: "Previously detected heat" },
    ],
  };
}

export async function northStory(city: string): Promise<EarthStoryData> {
  const data = northData;
  const name = city in data.declination ? (city as keyof typeof data.declination) : "New York";
  const trail = data.poles.map((p) => point(p.slice(1)));
  const frames = data.poles.map(([year, lon, lat], i) => ({
    at: date(`${year}-01-01`),
    caption: `${year} · magnetic dip pole`,
    timeLabel: String(year),
    paths: [{ points: trail.slice(0, i + 1), color: 0xbbe1ed }],
    marks: [
      { lon: lon!, lat: lat!, size: 15, color: 0xd8f3fa },
      { lon: 0, lat: 90, size: 8, color: 0xebe8e1 },
    ],
    measurements: [
      {
        label: "Magnetic pole",
        value: `${lat!.toFixed(2)}° N · ${Math.abs(lon!).toFixed(2)}° ${lon! < 0 ? "W" : "E"}`,
      },
      {
        label: `${name} magnetic declination`,
        value: `${Math.abs(data.declination[name][i]!).toFixed(2)}° ${data.declination[name][i]! < 0 ? "west" : "east"}`,
      },
    ],
  }));
  return {
    frames,
    target: { lon: -137, lat: 79, zoom: 2.05 },
    mapTarget: { lon: -155, lat: 78, zoom: 0.9 },
    timelineLabel: "Model year",
    chapters: [
      { at: frames[0]!.at, label: "1900" },
      { at: date("1970-01-01"), label: "1970" },
      { at: frames.at(-1)!.at, label: "2025" },
    ],
    series: [
      {
        label: `${name} declination · east positive`,
        samples: frames.map((f, i) => [f.at, data.declination[name][i]!] as const),
      },
    ],
    units: "°",
  };
}
