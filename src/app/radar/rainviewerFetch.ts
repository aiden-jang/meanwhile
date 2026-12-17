import { readWithDeadline } from "../readWithDeadline";

const cache = new Map<string, { blob: Blob; expires: number }>();
const requests: number[] = [];
const MINUTE = 60_000;
const MAX_BYTES = 16 * 1024 * 1024;
let bytes = 0;

export class RainviewerConnectionError extends Error {
  constructor(cause: unknown) {
    super("RainViewer connection interrupted", { cause });
  }
}

export function forgetRainviewer(url: string) {
  const saved = cache.get(url);
  if (saved) bytes -= saved.blob.size;
  cache.delete(url);
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const done = () => {
      signal.removeEventListener("abort", abort);
      resolve();
    };
    const timer = setTimeout(done, ms);
    const abort = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      reject(signal.reason);
    };
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) abort();
  });
}

export async function rainviewerFetch(url: string, signal: AbortSignal, ttl = 10 * MINUTE): Promise<Blob> {
  // Leave headroom below RainViewer's shared-IP limit, including rapid retries and re-entry.
  while (true) {
    signal.throwIfAborted();
    const now = Date.now();
    const saved = cache.get(url);
    if (saved && saved.expires > now) return saved.blob;
    while (requests[0] !== undefined && requests[0] <= now - MINUTE) requests.shift();
    if (requests.length < 80) break;
    await wait(Math.max(1, requests[0]! + MINUTE - now), signal);
  }
  requests.push(Date.now());
  const blob = await readWithDeadline(signal, 14_000, async (get) => {
    const response = await get(url);
    return response.ok ? response.blob() : null;
  }).catch((error: unknown) => {
    signal.throwIfAborted();
    throw new RainviewerConnectionError(error);
  });
  signal.throwIfAborted();
  if (!blob) throw new Error("RainViewer unavailable");
  if (!blob.type.startsWith("image/") && !blob.type.includes("json"))
    throw new Error("Unexpected radar data");
  if (blob.size > MAX_BYTES) throw new Error("Radar response too large");
  forgetRainviewer(url);
  cache.set(url, { blob, expires: Date.now() + ttl });
  bytes += blob.size;
  for (const [key, value] of cache) {
    if (bytes <= MAX_BYTES && cache.size <= 80) break;
    bytes -= value.blob.size;
    cache.delete(key);
  }
  return blob;
}
