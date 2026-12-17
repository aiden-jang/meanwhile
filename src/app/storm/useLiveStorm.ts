import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchCycloneAdvisories, type CycloneFix } from "../../sources/cycloneAdvisories";
import { matchingTrack } from "../hazardRequests";
import type { Cyclone } from "../../sources/cyclones";
import type { ObservationView } from "../observations/types";

type Load = { id: string; episode: string; attempt: number; fixes: CycloneFix[]; failed: boolean };
type Point = Pick<CycloneFix, "lon" | "lat">;
const amber = 0xf5ce93;

export function useLiveStorm(
  markId: string | null,
  recorded: Cyclone | undefined,
  cyclones: readonly Cyclone[],
  recordedCyclone: Cyclone | undefined,
  visible: boolean,
) {
  const storm = useMemo(() => {
    if (!markId) return undefined;
    if (recorded) return matchingTrack(recorded, cyclones, recordedCyclone);
    return cyclones.find(({ id }) => markId === `cyclone:${id}`);
  }, [markId, recorded, cyclones, recordedCyclone]);
  const id = storm?.id;
  const episode = storm?.episode;
  const source = storm?.source ?? null;
  const [retryRequest, setRetryRequest] = useState<{ id: string; episode: string; count: number }>();
  const attempt =
    retryRequest && retryRequest.id === id && retryRequest.episode === episode ? retryRequest.count : 0;
  const [load, setLoad] = useState<Load>();
  const [picked, setPicked] = useState<{ id: string; index: number; point: CycloneFix }>();
  useEffect(() => {
    if (!id) {
      setPicked(undefined);
      return;
    }
    if (!episode) return;
    const request = new AbortController();
    void fetchCycloneAdvisories(id, episode, source, request.signal).then(
      (fixes) => {
        if (!request.signal.aborted) setLoad({ id, episode, attempt, fixes, failed: false });
      },
      () => {
        if (!request.signal.aborted)
          setLoad((previous) => ({
            id,
            episode,
            attempt,
            fixes: previous?.id === id ? previous.fixes : [],
            failed: true,
          }));
      },
    );
    return () => request.abort();
  }, [id, episode, source, attempt]);

  const loading = !!episode && (load?.id !== id || load?.episode !== episode || load?.attempt !== attempt);
  const reported = load?.id === id ? load?.fixes : undefined;
  const incoming = useMemo(() => {
    if (reported?.length) return reported;
    if (!storm) return [];
    const points: readonly Point[] = storm.track.length ? storm.track : [storm];
    return points.map(({ lon, lat }) => ({
      lon,
      lat,
      at: lon === storm.lon && lat === storm.lat ? storm.endedAt : null,
      windKmh: null,
      pressureHpa: null,
    }));
  }, [storm, reported]);
  const prior = picked?.id === id ? picked?.point : undefined;
  const saved = prior
    ? incoming.findIndex(
        (fix) =>
          (prior.at === null || fix.at === null || prior.at === fix.at) &&
          Math.abs(fix.lon - prior.lon) < 0.00001 &&
          Math.abs(fix.lat - prior.lat) < 0.00001,
      )
    : -1;
  // Preserve a selected geometry-only fix even if the advisory omits that position.
  const insertAt = Math.min(picked?.index ?? 0, incoming.length);
  const fixes = useMemo(
    () =>
      prior && saved < 0 ? [...incoming.slice(0, insertAt), prior, ...incoming.slice(insertAt)] : incoming,
    [incoming, insertAt, prior, saved],
  );
  const index = prior ? (saved >= 0 ? saved : insertAt) : fixes.length - 1;
  const point = fixes[index];
  const select = useCallback(
    (next: number) => {
      const fix = fixes[next];
      if (id && fix) setPicked({ id, index: next, point: fix });
    },
    [fixes, id],
  );

  const paths = useMemo(
    () => (fixes.length > 1 ? [{ points: fixes, color: amber, trace: true }] : []),
    [fixes],
  );
  const overlay = useMemo<ObservationView | null>(() => {
    if (!storm || !point) return null;
    return {
      kind: "observation",
      cameraKey: `live-cyclone-${storm.id}`,
      target: { lon: storm.lon, lat: storm.lat, zoom: 2.2 },
      image: null,
      pickMarks: { points: fixes, select },
      frame: {
        at: point.at ?? storm.endedAt ?? 0,
        paths,
        flow: true,
        marks: fixes.map((fix, i) => ({
          ...fix,
          color: i === index ? amber : 0xe5eef1,
          size: i === index ? 19 : 9,
        })),
      },
    };
  }, [storm, point, fixes, select, paths, index]);
  if (!visible || !storm || !point) return null;
  return {
    storm,
    point,
    fixes,
    index,
    select,
    overlay,
    loading,
    retry: () => {
      if (!loading && id && episode) {
        setPicked({ id, point, index });
        setRetryRequest({ id, episode, count: attempt + 1 });
      }
    },
    attempted: attempt > 0 && load?.id === id,
    empty: !loading && load?.id === id && !reported?.length && !load?.failed,
    failed: !loading && load?.id === id && load?.failed === true,
  };
}

export type LiveStorm = NonNullable<ReturnType<typeof useLiveStorm>>;
