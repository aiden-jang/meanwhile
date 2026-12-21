import { useCallback, useLayoutEffect, useMemo, useState } from "react";
import type { Filters } from "../../data/types";
import type { Permalink } from "../permalink";
import type { DiscoveriesData } from "../visitor/Discoveries";
import { useStoredFlag } from "../useStored";
import { makeMoment, type LiveMoment } from "./moment";

export function useOpening(shared: Partial<Permalink>, landing: boolean) {
  const [enabled, setEnabled] = useStoredFlag(
    "liveOpening",
    true,
    Object.keys(shared).length ? false : undefined,
  );
  return { active: landing && enabled, enabled, setEnabled };
}

const hidden: Filters = { minMagnitude: 0, windowMs: 0, sources: new Set() };
const marks: never[] = [];
export function useLiveMoment(active: boolean, data: DiscoveriesData) {
  const [held, setHeld] = useState<LiveMoment | null>(null);
  const { quake, now } = data;
  const current = useMemo(() => (active ? makeMoment({ quake, now }) : null), [active, quake, now]);
  useLayoutEffect(() => {
    if (!active) setHeld(null);
  }, [active]);
  const moment = current && (held ?? current);
  return {
    moment,
    hold: useCallback(() => setHeld(moment), [moment]),
    release: useCallback(() => setHeld(null), []),
    scene: moment
      ? {
          moment: moment.at,
          filters: hidden,
          marks,
          selected: null,
          section: null,
          focus: null,
          inspection: null,
          placePin: null,
          aurora: null,
          globePresentation: "featured" as const,
          rotateLanding: false,
          flat: false,
        }
      : {},
  };
}
