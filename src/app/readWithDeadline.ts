type Get = (url: string) => Promise<Response>;

// Bound the entire read, including a stalled body or a transport that ignores cancellation.
export async function readWithDeadline<T>(signal: AbortSignal, ms: number, read: (get: Get) => Promise<T>) {
  signal.throwIfAborted();
  const request = new AbortController();
  const abort = () => request.abort(signal.reason);
  signal.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(() => request.abort(new DOMException("Read timed out", "TimeoutError")), ms);
  try {
    const stopped = new Promise<never>((_, reject) => {
      request.signal.addEventListener("abort", () => reject(request.signal.reason), { once: true });
    });
    return await Promise.race([stopped, read((url) => fetch(url, { signal: request.signal }))]);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", abort);
  }
}
