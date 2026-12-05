import {
  ObservationDataError,
  type GeoPoint,
  type ObservationPath,
  type ObservationSource,
} from "../../app/observations/types";
import { distanceKm } from "../../geo/sphere";
import { plateCenter, type PlateTrack } from "../../app/observations/plateTrack";
import { request } from "./common";
import recordingUrl from "./recordings/deep-time.json?url";

interface Reconstruction {
  age: number;
  outlines: number[][];
  points: [number, number][];
}

const places = ["Rio de Janeiro", "Accra", "New York"] as const;
const land = import.meta.glob<string>("./recordings/plate-land/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
const coordinates = ([lon, lat]: readonly [number, number]) => ({ lon, lat });
const GPLATES = "https://gws.gplates.org/reconstruct";
const MODEL = "MULLER2019";

async function customPin(option: string, signal: AbortSignal): Promise<readonly GeoPoint[]> {
  const [lon, lat] = option.slice("pin:".length).split(",").map(Number);
  const params = new URLSearchParams({
    model: MODEL,
    lons: String(lon),
    lats: String(lat),
    with_valid_time: "1",
  });
  const assignment = await request(`${GPLATES}/assign_points_plate_ids?${params}`, signal);
  const plates = (await assignment.json()) as {
    pid?: number;
    valid_time?: readonly [number, number | string];
  }[];
  const plate = plates[0];
  if (!plate?.pid || !plate.valid_time || !Number.isFinite(plate.valid_time[0]))
    throw new ObservationDataError("This coordinate is outside the model’s present-day plates.");
  const limit = Math.max(0, Math.min(230, Math.floor(plate.valid_time[0] / 10) * 10));
  if (limit === 0) return [{ lon: lon!, lat: lat! }];
  const query = new URLSearchParams({
    model: MODEL,
    seedpoints: `${lon},${lat}`,
    movplate: String(plate.pid),
    timespec: `0,${limit},10`,
  });
  const result = await request(`${GPLATES}/motion_path/?${query}`, signal);
  const path = (await result.json()) as { features?: { geometry?: { coordinates?: [number, number][] } }[] };
  const track = path.features?.[0]?.geometry?.coordinates;
  if (track?.length !== limit / 10 + 1 || track.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y)))
    throw new ObservationDataError("GPlates couldn’t reconstruct that point across its available ages.");
  return track.slice().reverse().map(coordinates);
}
function recordedTrack(frames: readonly Reconstruction[], option: string) {
  const custom = option.startsWith("pin:");
  const [lon, lat] = option.slice(4).split(",").map(Number);
  const index = custom
    ? (frames[0]?.points.findIndex(([x, y]) => x === lon && y === lat) ?? -1)
    : places.findIndex((name) => name === option);
  return index < 0 ? undefined : frames.map(({ points }) => coordinates(points[index]!));
}

export const deepTime: ObservationSource = {
  options: [...places.map((name) => ({ id: name, label: name })), { id: "none", label: "No place pinned" }],
  async load(option, signal) {
    const custom = option.startsWith("pin:");
    const response = await request(recordingUrl, signal);
    const samples = (await response.json()) as Reconstruction[];
    const track = recordedTrack(samples, option) ?? (custom ? await customPin(option, signal) : []);
    const label = custom ? "Pinned point" : `${option}’s plate position`;
    const plateTrack: PlateTrack = {
      name: custom ? "Pinned point" : option,
      fixes: track.map((point, index) => ({ ...point, at: index, age: samples[index]!.age })),
    };
    const center = plateCenter(track);
    const target = { ...center, zoom: track.length ? 1.3 : 1.04 };
    return {
      target,
      mapTarget: { ...center, zoom: track.length ? 1.78 : 0.76 },
      frames: samples.map(({ age, outlines }, index) => {
        const point = track[index];
        const paths: ObservationPath[] = outlines.map((outline) => ({
          points: Array.from({ length: outline.length / 2 }, (_, i) => ({
            lon: outline[2 * i]! / 100,
            lat: outline[2 * i + 1]! / 100,
            lift: 0.006,
          })),
          color: 0x8aaca7,
        }));
        if (point) paths.push({ points: track.slice(0, index + 1), color: 0xe5ba8d });
        return {
          at: index,
          timeLabel: age === 0 ? "Present day" : `${age} million years ago`,
          reconstruction: true,
          raster: { url: land[`./recordings/plate-land/${age}.webp`]!, opacity: 0.73 },
          ...(point ? { plateTrack } : {}),
          paths,
          marks: point ? [{ ...point, color: 0xf1c590, size: 19 }] : [],
          measurements: point
            ? [
                {
                  label,
                  value: `${point.lat.toFixed(1)}°, ${point.lon.toFixed(1)}°`,
                },
                {
                  label: "From its present position",
                  value:
                    (
                      Math.round(distanceKm(track[0]!.lon, track[0]!.lat, point.lon, point.lat) / 10) * 10
                    ).toLocaleString("en-US") + " km",
                },
              ]
            : custom
              ? [{ label, value: "Older than this plate’s available track" }]
              : [],
        };
      }),
      chapters: [
        { index: 0, label: "Present day" },
        { index: 10, label: "100 million years ago" },
        { index: 23, label: "Pangaea · 230 million years ago" },
      ],
      note: "Müller et al. (2019), via EarthByte / GPlates. Shaded outlines show modeled continental positions at 10-million-year steps. Place names identify present-day points on the plates.",
    };
  },
};
