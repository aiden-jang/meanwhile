import { useEffect, useMemo, useRef, useState } from "react";
import { fetchAurora, type Aurora } from "../sources/aurora";
import { fetchCyclones, type Cyclone } from "../sources/cyclones";
import { fetchFloods, type Flood } from "../sources/floods";
import { fetchVolcanoes, type Volcano } from "../sources/volcanoes";
import { fetchWildfires, type Wildfire } from "../sources/wildfires";
import { hazardQueue, hazardRequest, publishStorms } from "./hazardRequests";
import type { HazardLayer } from "./format";
import type { FeedChecks, LayerAnswer } from "./feedStatus";
import { pollVisible } from "./pollVisible";
import { readHazardReports, storeHazardReports } from "./hazardReportCache";

const POLL_MS = 10 * 60_000;

export interface HazardLayers {
  retry: (layer: HazardLayer) => void;
  aurora: Aurora | null;
  cyclones: readonly Cyclone[];
  recordedCyclone: Cyclone | undefined;
  fires: readonly Wildfire[];
  floods: readonly Flood[];
  volcanoes: readonly Volcano[];
  answered: Record<HazardLayer, LayerAnswer>;
  checked: FeedChecks;
}

/** The five layers that are polled rather than streamed, and whether each has been heard from. */
export function useHazardLayers(): HazardLayers {
  const retries = useRef<Partial<Record<HazardLayer, () => boolean>>>({});
  const [aurora, setAurora] = useState<Aurora | null>(null);
  const [cached] = useState(() => ({
    cyclones: readHazardReports("cyclones"),
    fires: readHazardReports("fires"),
    floods: readHazardReports("floods"),
    volcanoes: readHazardReports("volcanoes"),
  }));
  const [storms, setCyclones] = useState<readonly Cyclone[]>(cached.cyclones?.reports ?? []);
  const [fires, setFires] = useState<readonly Wildfire[]>(cached.fires?.reports ?? []);
  const [floods, setFloods] = useState<readonly Flood[]>(cached.floods?.reports ?? []);
  const [volcanoes, setVolcanoes] = useState<readonly Volcano[]>(cached.volcanoes?.reports ?? []);
  const [health, setHealth] = useState<{ answered: Record<HazardLayer, LayerAnswer>; checked: FeedChecks }>({
    answered: {
      cyclones: "pending",
      volcanoes: "pending",
      fires: "pending",
      floods: "pending",
      aurora: "pending",
    },
    checked: {
      ...(cached.cyclones && { cyclones: cached.cyclones.at }),
      ...(cached.fires && { fires: cached.fires.at }),
      ...(cached.floods && { floods: cached.floods.at }),
      ...(cached.volcanoes && { volcanoes: cached.volcanoes.at }),
    },
  });

  useEffect(() => {
    const background = hazardQueue();
    let previousStorms = cached.cyclones?.reports ?? [];
    function publishCyclones(storms: Cyclone[], at: number, signal: AbortSignal) {
      return publishStorms(signal, background, storms, previousStorms, (reports) => {
        previousStorms = reports;
        storeHazardReports("cyclones", at, reports);
        setCyclones(reports);
      });
    }
    function poll<T>(
      layer: HazardLayer,
      fetchLayer: (get: (url: string) => Promise<Response>, onAnswer: (ok: boolean) => void) => Promise<T>,
      apply: (next: T, at: number, signal: AbortSignal) => void | Promise<void>,
      interval = POLL_MS,
    ) {
      const request = pollVisible(async (signal, manual) => {
        let answered = false;
        const run = () =>
          hazardRequest(signal, (get) =>
            fetchLayer(get, (ok) => {
              answered = ok;
            }),
          );
        const next = await (layer === "aurora" || manual ? run() : background(signal, run));
        if (signal.aborted) return;
        const at = Date.now();
        const ok = answered && next !== undefined;
        // Publish the list with its status. Keep cancellation active while optional tracks arrive.
        const tracks = ok ? apply(next, at, signal) : undefined;
        setHealth((old) => ({
          answered: { ...old.answered, [layer]: ok ? "ok" : "failed" },
          checked: ok ? { ...old.checked, [layer]: at } : old.checked,
        }));
        await tracks;
      }, interval);
      retries.current[layer] = request.retry;
      return request;
    }
    const requests = [
      poll("aurora", fetchAurora, setAurora),
      poll("cyclones", (get, answered) => fetchCyclones(get, answered, true), publishCyclones),
      poll("fires", fetchWildfires, (reports, at) => {
        storeHazardReports("fires", at, reports);
        setFires(reports);
      }),
      poll("floods", fetchFloods, (reports, at) => {
        storeHazardReports("floods", at, reports);
        setFloods(reports);
      }),
      poll(
        "volcanoes",
        fetchVolcanoes,
        (reports, at) => {
          storeHazardReports("volcanoes", at, reports);
          setVolcanoes(reports);
        },
        6 * 60 * 60_000,
      ),
    ];
    return () => {
      for (const stop of requests) stop();
      retries.current = {};
    };
  }, [cached]);

  function retry(layer: HazardLayer) {
    if (health.answered[layer] !== "failed" || !retries.current[layer]?.()) return;
    setHealth((old) => ({ ...old, answered: { ...old.answered, [layer]: "pending" } }));
  }
  const cyclones = useMemo(() => storms.filter((storm) => !storm.recordedOnly), [storms]);
  const recordedCyclone = storms.find((storm) => storm.recordedOnly);
  return { aurora, cyclones, recordedCyclone, fires, floods, volcanoes, ...health, retry };
}
