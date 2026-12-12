import { useMemo } from "react";
import { matches } from "../data/filter";
import type { Store } from "../data/store";
import type { Filters } from "../data/types";
import type { FeedSnapshot } from "./feed";
import type { Stop } from "./tour";
import type { DiscoveriesData } from "./visitor/Discoveries";

interface DiscoveryInput {
  store: Pick<Store, "forEach">;
  snapshot: Pick<FeedSnapshot, "statuses" | "archive">;
  filters: Filters;
  now: number;
  landing: boolean;
  held: boolean;
  top: Stop | undefined;
  inspect: DiscoveriesData["inspect"];
}

// The tour can span a month. The opening report always comes from the last day.
export function landingQuake({
  store,
  snapshot,
  filters,
  now,
}: Pick<DiscoveryInput, "store" | "snapshot" | "filters" | "now">): DiscoveriesData["quake"] {
  let best: DiscoveriesData["quake"] = null;
  store.forEach((quake) => {
    const { primary: reading, key } = quake;
    if (
      reading.kind !== "earthquake" ||
      reading.time > now ||
      now - reading.time > 86_400_000 ||
      snapshot.statuses[reading.source].kind !== "live" ||
      !matches(quake, filters, now)
    )
      return;
    const previous = best?.reading;
    if (
      previous &&
      (previous.magnitude > reading.magnitude ||
        (previous.magnitude === reading.magnitude && previous.time >= reading.time))
    )
      return;
    best = { key, reading };
  });
  return best;
}

export function useDiscoveries({
  store,
  snapshot,
  filters,
  now,
  landing,
  held,
  top,
  inspect,
}: DiscoveryInput): DiscoveriesData {
  const quake = useMemo(() => {
    if (snapshot.archive || held) return null;
    if (landing) return landingQuake({ store, snapshot, filters, now });
    return top?.reading && snapshot.statuses[top.reading.source].kind !== "failing" ? top : null;
  }, [store, snapshot, filters, now, landing, held, top]);
  return { now, quake, inspect };
}
