import { useCallback, useEffect, useRef, useState } from "react";
import { ObservationDataError, type ObservationData, type ObservationSource } from "./types";
import { pollVisible } from "../pollVisible";

const OBSERVATION_TIMEOUT_MS = 24_000;

type Result = {
  data: ObservationData | null;
  state: "loading" | "ready" | "empty" | "failed";
  reason?: string;
  lastCheck?: number | undefined;
};

export function useObservationData(
  source: ObservationSource,
  option: string,
  restoreAt?: number,
  fromLayer = false,
) {
  const restoreTime = useRef(restoreAt);
  restoreTime.current = restoreAt;
  const cache = useRef(new Map<string, ObservationData>());
  const checked = useRef(new Map<string, number>());
  const [revision, retry] = useState(0);
  const [result, setResult] = useState<{ option: string; result: Result } | null>(null);
  useEffect(() => {
    let initial = fromLayer && revision === 0 ? source.readCached?.(option) : undefined;
    return pollVisible(async (signal) => {
      const deadline = new AbortController();
      // Keep the deadline active through body reads and decoding, including multi-request sources.
      const timer = window.setTimeout(() => deadline.abort(), OBSERVATION_TIMEOUT_MS);
      const attempt = AbortSignal.any([signal, deadline.signal]);
      try {
        const snapshot = initial;
        initial = undefined;
        const data =
          snapshot ??
          (await source.load(option, attempt, restoreTime.current, (partial) => {
            if (attempt.aborted || !partial.frames.length || cache.current.has(option)) return;
            cache.current.set(option, partial);
            setResult({ option, result: { data: partial, state: "ready" } });
          }));
        attempt.throwIfAborted();
        if (data.frames.length) cache.current.set(option, data);
        checked.current.set(option, Date.now());
        setResult({
          option,
          result: {
            data: cache.current.get(option) ?? null,
            state: data.frames.length ? "ready" : "empty",
            lastCheck: checked.current.get(option),
          },
        });
      } catch (error: unknown) {
        if (signal.aborted) return;
        const detail = error instanceof ObservationDataError ? { reason: error.message } : {};
        setResult({
          option,
          result: {
            data: cache.current.get(option) ?? null,
            state: "failed",
            lastCheck: checked.current.get(option),
            ...detail,
          },
        });
      } finally {
        window.clearTimeout(timer);
      }
    }, source.refreshMs);
  }, [source, option, revision, fromLayer]);
  const cached = fromLayer && revision === 0 ? source.readCached?.(option) : undefined;
  const state =
    result?.option === option
      ? result.result
      : {
          data: cached ?? cache.current.get(option) ?? null,
          state: cached ? ("ready" as const) : ("loading" as const),
          reason: undefined,
          lastCheck: checked.current.get(option),
        };
  const retrySource = useCallback(() => {
    setResult({
      option,
      result: {
        data: cache.current.get(option) ?? null,
        state: "loading",
        lastCheck: checked.current.get(option),
      },
    });
    retry((value) => value + 1);
  }, [option]);
  return { ...state, retry: retrySource };
}

export function useObservationImage(url: string | undefined, sequence?: string, prepare?: readonly string[]) {
  const [revision, setRevision] = useState(0);
  const [image, setImage] = useState<{
    url: string;
    failed: boolean;
    last?: { sequence: string; element: HTMLImageElement };
  } | null>(null);
  const cache = useRef(new Map<string, HTMLImageElement>());
  const hasFirstFrame = sequence !== undefined && image?.last?.sequence === sequence;
  useEffect(() => {
    if (!prepare || !hasFirstFrame) return;
    // Keep the small shoreline archive in memory while open. A fast drag can cross several years
    // within one network round trip, and the label and shoreline must advance together.
    const store = cache.current;
    const pending = new Map<string, HTMLImageElement>();
    for (const src of prepare) {
      if (store.has(src)) continue;
      const frame = new Image();
      frame.fetchPriority = "low";
      frame.decoding = "async";
      frame.onload = () => store.set(src, frame);
      pending.set(src, frame);
      frame.src = src;
    }
    return () => {
      for (const [src, frame] of pending) {
        frame.onload = null;
        if (!frame.complete) frame.removeAttribute("src");
        if (store.get(src) === frame) store.delete(src);
      }
    };
  }, [prepare, hasFirstFrame]);
  useEffect(() => {
    if (!url) return;
    const cached = cache.current.get(url);
    if (cached) {
      // A prefetch may finish between render and this effect. Publish the selected frame
      // so the reading and the image advance together even if no further input arrives.
      setImage((previous) =>
        previous?.url === url && !previous.failed && previous.last?.sequence === sequence
          ? previous
          : {
              url,
              failed: false,
              ...(sequence !== undefined ? { last: { sequence, element: cached } } : {}),
            },
      );
      return;
    }
    const element = new Image();
    if (sequence === undefined) element.crossOrigin = "anonymous";
    const failed = () => {
      window.clearTimeout(timeout);
      setImage((previous) => ({ ...previous, url, failed: true }));
    };
    const timeout = window.setTimeout(failed, 10_000);
    element.onload = () => {
      window.clearTimeout(timeout);
      if (cache.current.size >= Math.max(8, prepare?.length ?? 0) && !cache.current.has(url))
        cache.current.delete(cache.current.keys().next().value!);
      cache.current.set(url, element);
      setImage({ url, failed: false, ...(sequence !== undefined ? { last: { sequence, element } } : {}) });
    };
    element.onerror = failed;
    element.src = url;
    return () => {
      window.clearTimeout(timeout);
      element.onload = element.onerror = null;
      if (!element.complete) element.removeAttribute("src");
    };
  }, [url, sequence, revision, prepare]);
  const loaded = url ? cache.current.get(url) : undefined;
  const hold =
    url && sequence !== undefined && image?.last?.sequence === sequence ? image.last.element : null;
  return {
    element: loaded ?? hold,
    retry() {
      setImage(null);
      setRevision((n) => n + 1);
    },
    status: !url || loaded ? "ready" : image?.url === url && image.failed ? "failed" : "loading",
  } as const;
}
