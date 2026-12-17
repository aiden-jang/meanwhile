import { HAZARD_TIMEOUT_MS } from "../sources/types";
import { fetchCycloneTrack, type Cyclone } from "../sources/cyclones";

type Get = (url: string) => Promise<Response>;

// Bound the entire read, including a stalled body or a transport that ignores cancellation.
export async function hazardRequest<T>(signal: AbortSignal, read: (get: Get) => Promise<T>) {
  if (signal.aborted) return;
  const request = new AbortController();
  const abort = () => request.abort();
  signal.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, HAZARD_TIMEOUT_MS);
  try {
    const stopped = new Promise<undefined>((resolve) => {
      request.signal.addEventListener("abort", () => resolve(undefined), { once: true });
    });
    return await Promise.race([stopped, read((url) => fetch(url, { signal: request.signal }))]);
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", abort);
  }
}

// Manual retries and selected advisories bypass this queue.
export function hazardQueue() {
  const waiting: (() => void)[] = [];
  let slots = 2;
  return async function background<T>(signal: AbortSignal, task: () => Promise<T>) {
    if (slots > 0) slots--;
    else await new Promise<void>((resolve) => waiting.push(resolve));
    try {
      if (!signal.aborted) return await task();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else slots++;
    }
  };
}

export function matchingTrack(storm: Cyclone, reports: readonly Cyclone[], recorded?: Cyclone) {
  if (storm.track.length || !storm.id || !storm.episode) return storm;
  const matches = (other: Cyclone) =>
    other.id === storm.id && other.episode === storm.episode && other.track.length > 0;
  const match = recorded && matches(recorded) ? recorded : reports.find(matches);
  return match ? { ...storm, track: match.track } : storm;
}

export async function publishStorms(
  signal: AbortSignal,
  background: ReturnType<typeof hazardQueue>,
  storms: Cyclone[],
  previous: readonly Cyclone[],
  publish: (reports: Cyclone[]) => void,
) {
  if (signal.aborted) return;
  let reports = storms.map((storm) => matchingTrack(storm, previous));
  publish(reports);
  await Promise.all(
    storms.map(async (storm, index) => {
      const track = await background(signal, () =>
        hazardRequest(signal, (get) => fetchCycloneTrack(storm, get)),
      );
      if (signal.aborted || !track?.length) return;
      reports = reports.slice();
      reports[index] = { ...storm, track };
      publish(reports);
    }),
  );
}
