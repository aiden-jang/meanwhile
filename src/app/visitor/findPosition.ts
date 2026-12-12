import { useLayoutEffect, useRef, useState } from "react";
import { setSolarOffsetMinutes, solarOffsetMinutes } from "../../globe/landingSolarClock";
import type { Library } from "./library";
import type { ReportMatch } from "./findReports";

export interface FindPosition {
  query: string;
  result: string;
  scroll: number;
  recent?: Library["recent"];
  saved?: Library["saved"];
  reports?: ReportMatch[];
  solarOffset?: number;
}

export function openFind(panel: HTMLDialogElement, search: HTMLInputElement, restored: FindPosition | null) {
  panel.showModal();
  const selected = [...panel.querySelectorAll<HTMLButtonElement>("[data-find-result]")].find(
    (button) => button.dataset["findResult"] === restored?.result && !button.disabled,
  );
  (selected ?? search).focus({ preventScroll: true });
  panel.scrollTop = restored?.scroll ?? 0;
  // WebKit can scroll a partially visible row after focus, even with preventScroll.
  const frame =
    restored &&
    selected &&
    requestAnimationFrame(() => {
      if (document.activeElement === selected) panel.scrollTop = restored.scroll;
    });
  return () => {
    if (frame != null) cancelAnimationFrame(frame);
    panel.close();
  };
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
