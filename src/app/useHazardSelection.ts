import { useCallback, useState } from "react";
import type { Permalink } from "./permalink";

export function useHazardSelection({ day, mark }: Pick<Partial<Permalink>, "day" | "mark">) {
  const [{ markId, pendingMark }, setSelection] = useState(() => ({
    markId: day ? null : (mark ?? null),
    pendingMark: day ? (mark ?? null) : null,
  }));
  const linkedDay = day ? Date.parse(day) : null;

  const select = useCallback((id: string | null) => {
    setSelection((current) =>
      current.markId === id && current.pendingMark === null ? current : { markId: id, pendingMark: null },
    );
  }, []);

  function resetForArchive(loaded: number | undefined) {
    setSelection((current) => ({
      markId: loaded === linkedDay ? current.pendingMark : null,
      pendingMark: null,
    }));
  }

  return { markId, pendingMark, select, resetForArchive };
}
