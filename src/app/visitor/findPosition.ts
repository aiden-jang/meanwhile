import { useLayoutEffect, useRef, useState } from "react";
import { setSolarOffsetMinutes, solarOffsetMinutes } from "../../globe/landingSolarClock";
import type { Library } from "./library";

export interface FindPosition {
  query: string;
  result: string;
  scroll: number;
  recent?: Library["recent"];
  saved?: Library["saved"];
  solarOffset?: number;
}

export function useFindReturn() {
  const [position, restore] = useState<FindPosition | null>(null);
  const departure = useRef<FindPosition | null>(null);
  useLayoutEffect(() => {
    if (position?.solarOffset !== undefined) setSolarOffsetMinutes(position.solarOffset);
  }, [position]);
  return {
    position,
    restore,
    departure,
    launch(from: FindPosition, next: () => void) {
      departure.current = document.getElementById("landing-solar-time")
        ? { ...from, solarOffset: solarOffsetMinutes() }
        : from;
      try {
        next();
      } finally {
        departure.current = null;
        restore(null);
      }
    },
  };
}
