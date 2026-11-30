import { useCallback, useEffect, useState } from "react";
import type { SourceId } from "../data/types";
import type { Feed, FeedSnapshot } from "./feed";
import type { Permalink } from "./permalink";

export function useQuakeSelection(
  feed: Feed,
  { archive, revision }: FeedSnapshot,
  { day, event }: Partial<Permalink>,
) {
  const [{ selected, pending }, setSelection] = useState<{ selected: string | null; pending: string | null }>(
    {
      selected: null,
      pending: event ?? null,
    },
  );
  const linkedDay = day ? Date.parse(day) : null;
  const from = archive?.from ?? null;

  const select = useCallback((key: string | null) => {
    setSelection((current) =>
      current.selected === key && current.pending === null ? current : { selected: key, pending: null },
    );
  }, []);

  function resetForArchive(loaded: number | undefined) {
    setSelection((current) => ({ selected: null, pending: loaded === linkedDay ? current.pending : null }));
  }

  useEffect(() => {
    if (pending && from === linkedDay) {
      const [source, id] = pending.split(":") as [SourceId, string];
      const found = feed.store.findByReading(source, id);
      if (found) {
        setSelection((current) =>
          current.pending === pending ? { selected: found.key, pending: null } : current,
        );
        return;
      }
    }
    if (selected && !feed.store.get(selected)) {
      setSelection((current) => (current.selected === selected ? { ...current, selected: null } : current));
    }
  }, [feed, from, linkedDay, pending, revision, selected]);

  return { selected, missingShared: pending, select, resetForArchive };
}
