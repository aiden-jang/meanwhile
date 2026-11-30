import { useMemo } from "react";
import type { Aurora } from "../sources/aurora";
import { hazardsInWindow } from "./layerVisibility";
import { summarise } from "../sources/wildfires";
import { hazardCounts, hazardGroups, type HazardInput } from "./hazards";

export function useHazardSummary(
  { cyclones, volcanoes, fires, floods }: HazardInput,
  inWindow: HazardInput,
  onGlobe: HazardInput,
  archive: Partial<HazardInput> | undefined,
  archived: boolean,
  now: number,
) {
  const hazardTally = useMemo(() => {
    const held = archived
      ? {
          cyclones: archive?.cyclones ?? [],
          volcanoes: archive?.volcanoes ?? [],
          fires: archive?.fires ?? [],
          floods: archive?.floods ?? [],
        }
      : { cyclones, volcanoes, fires, floods };
    return hazardCounts(held, inWindow);
  }, [archived, archive, cyclones, volcanoes, fires, floods, inWindow]);
  const hazards = useMemo(() => hazardGroups(onGlobe, now, archived), [onGlobe, now, archived]);
  const fireSummary = useMemo(() => summarise(onGlobe.fires), [onGlobe.fires]);
  return { hazardTally, hazards, fireSummary };
}

export function useHazardWindow(
  { cyclones, volcanoes, fires, floods }: HazardInput,
  archive: Partial<HazardInput> | null,
  archived: boolean,
  aurora: Aurora | null,
  now: number,
  windowMs: number,
  revealAt: number | null,
) {
  return useMemo(
    () => ({
      ...hazardsInWindow(
        archived
          ? {
              cyclones: archive?.cyclones ?? [],
              volcanoes: archive?.volcanoes ?? [],
              fires: archive?.fires ?? [],
              floods: archive?.floods ?? [],
            }
          : { cyclones, volcanoes, fires, floods },
        now,
        windowMs,
        revealAt,
        archived,
      ),
      aurora: archived ? null : aurora,
    }),
    [archived, archive, cyclones, volcanoes, fires, floods, aurora, now, windowMs, revealAt],
  );
}
