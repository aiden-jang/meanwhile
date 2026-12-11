import { useCallback, useEffect, useRef, useState } from "react";
import type { SourceId } from "../data/types";
import type { Feed, FeedSnapshot } from "./feed";
import type { Permalink } from "./permalink";
import { closeDetail } from "./closeDetail";

export type QuakePresentation = "panel" | "recent" | "recent-detail";

interface Selection {
  selected: string | null;
  pending: string | null;
  presentation: QuakePresentation;
}

export function useQuakeSelection(
  feed: Feed,
  { archive, revision }: FeedSnapshot,
  { day, event }: Partial<Permalink>,
) {
  const [{ selected, pending, presentation }, setSelection] = useState<Selection>({
    selected: null,
    pending: event ?? null,
    presentation: "panel",
  });
  const pinned = selected ? feed.store.get(selected) : undefined;
  const lastPinned = useRef(pinned);
  if (pinned && presentation !== "recent") lastPinned.current = pinned;
  const linkedDay = day ? Date.parse(day) : null;
  const from = archive?.from ?? null;

  const select = useCallback((key: string | null, presentation: QuakePresentation = "panel") => {
    setSelection((current) =>
      current.selected === key && current.pending === null && current.presentation === presentation
        ? current
        : { selected: key, pending: null, presentation },
    );
  }, []);

  function closePanel() {
    closeDetail("quake", () => {
      if (presentation === "recent-detail") select(selected, "recent");
      else select(null);
    });
  }

  function resetForArchive(loaded: number | undefined) {
    setSelection((current) => ({
      selected: null,
      pending: loaded === linkedDay ? current.pending : null,
      presentation: "panel",
    }));
  }

  useEffect(() => {
    if (pending && from === linkedDay) {
      const [source, id] = pending.split(":") as [SourceId, string];
      const found = feed.store.findByReading(source, id);
      if (found) {
        setSelection((current) =>
          current.pending === pending
            ? { selected: found.key, pending: null, presentation: "panel" }
            : current,
        );
        return;
      }
    }
    if (selected && !feed.store.get(selected)) {
      setSelection((current) =>
        current.selected === selected ? { ...current, selected: null, presentation: "panel" } : current,
      );
    }
  }, [feed, from, linkedDay, pending, revision, selected]);

  return {
    selected,
    pinned,
    lastPinned: lastPinned.current,
    missingShared: pending,
    presentation,
    select,
    closePanel,
    closeRecentDetails: presentation === "recent-detail" ? closePanel : undefined,
    resetForArchive,
  };
}
