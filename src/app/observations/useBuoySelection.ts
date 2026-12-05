import { useMemo } from "react";
import type { ObservationFrame } from "./types";

export function useBuoySelection(
  frames: readonly ObservationFrame[],
  wave: boolean,
  stop: (value: boolean) => void,
  select: (value: string) => void,
) {
  return useMemo(() => {
    if (!wave) return;
    const points = frames[0]?.marks?.flatMap((mark) => (mark.id ? [{ ...mark, id: mark.id }] : []));
    if (!points?.length) return;
    return {
      points,
      select(index: number) {
        const buoy = points[index];
        if (buoy) {
          stop(false);
          select(buoy.id);
        }
      },
    };
  }, [frames, wave, stop, select]);
}
