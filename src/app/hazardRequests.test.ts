import { afterEach, expect, it, vi } from "vitest";
import { fetchCyclones, type Cyclone } from "../sources/cyclones";
import { HAZARD_TIMEOUT_MS } from "../sources/types";
import { hazardQueue, hazardRequest, matchingTrack, publishStorms } from "./hazardRequests";

const storm = (id: string): Cyclone => ({
  id,
  episode: "23",
  name: "Storm " + id,
  lon: 132,
  lat: 14,
  peakKmh: 185,
  track: [],
  source: "JTWC",
  startedAt: 1,
  endedAt: 2,
});
const track = [
  { lon: 130, lat: 12 },
  { lon: 132, lat: 14 },
];
const geometry = () =>
  Response.json({
    features: [
      {
        geometry: {
          type: "LineString",
          coordinates: [
            [130, 12],
            [132, 14],
          ],
        },
      },
    ],
  });

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("publishes every position first, then adds each track without waiting for the slowest storm", async () => {
  vi.useFakeTimers();
  let release!: (response: Response) => void;
  const slow = new Promise<Response>((resolve) => {
    release = resolve;
  });
  const get = vi.fn(async (url: string) => (url.includes("eventid=1&") ? slow : geometry()));
  vi.stubGlobal("fetch", get);
  const snapshots: Cyclone[][] = [];
  const storms = [storm("1"), storm("2"), storm("3")];
  const done = publishStorms(new AbortController().signal, hazardQueue(), storms, [], (rows) =>
    snapshots.push(rows),
  );
  expect(snapshots).toEqual([storms]);
  expect(get).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(0);
  expect(snapshots.map((rows) => rows.map((row) => row.track.length))).toEqual([
    [0, 0, 0],
    [0, 2, 0],
    [0, 2, 2],
  ]);
  release(geometry());
  await done;
  expect(snapshots.at(-1)?.map((row) => row.track)).toEqual([track, track, track]);
  expect(storms.every((row) => !row.track.length)).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});

it("retains cached tracks only for the same storm and episode when geometry fails", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 503 }));
  const cached = { ...storm("1"), name: "Earlier report", track };
  const reports = [storm("1"), { ...storm("1"), episode: "24" }, storm("2")];
  const publish = vi.fn();
  await publishStorms(new AbortController().signal, hazardQueue(), reports, [cached], publish);
  expect(publish).toHaveBeenCalledExactlyOnceWith([{ ...storm("1"), track }, reports[1], reports[2]]);
  expect(matchingTrack(storm("1"), [], cached)).toEqual({ ...storm("1"), track });
  expect(matchingTrack(storm("2"), [], cached).track).toEqual([]);
});

it("aborts active tracks, skips queued downloads and discards late responses when the page hides", async () => {
  const controller = new AbortController();
  const releases: ((response: Response) => void)[] = [];
  const signals: AbortSignal[] = [];
  vi.stubGlobal("fetch", (_url: string, init: { signal: AbortSignal }) => {
    signals.push(init.signal);
    return new Promise<Response>((resolve) => releases.push(resolve));
  });
  const publish = vi.fn();
  const done = publishStorms(
    controller.signal,
    hazardQueue(),
    [storm("1"), storm("2"), storm("3")],
    [],
    publish,
  );
  controller.abort();
  await done;
  expect(signals).toHaveLength(2);
  expect(signals.every((signal) => signal.aborted)).toBe(true);
  for (const release of releases) release(geometry());
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(publish).toHaveBeenCalledTimes(1);
});

it("releases a queue slot at the deadline even if reading the response body never settles", async () => {
  vi.useFakeTimers();
  const queue = hazardQueue();
  const { signal } = new AbortController();
  const signals: AbortSignal[] = [];
  vi.stubGlobal("fetch", async (_url: string, init: { signal: AbortSignal }) => {
    signals.push(init.signal);
    return { ok: true, json: () => new Promise(() => {}) };
  });
  const load = () => queue(signal, () => hazardRequest(signal, fetchCyclones));
  const requests = [load(), load()];
  const retry = vi.fn(async () => "recovered");
  const next = queue(signal, retry);
  await vi.advanceTimersByTimeAsync(HAZARD_TIMEOUT_MS - 1);
  expect(retry).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(await Promise.all(requests)).toEqual([undefined, undefined]);
  expect(signals).toHaveLength(2);
  expect(signals.every((signal) => signal.aborted)).toBe(true);
  expect(await next).toBe("recovered");
  expect(vi.getTimerCount()).toBe(0);
});
