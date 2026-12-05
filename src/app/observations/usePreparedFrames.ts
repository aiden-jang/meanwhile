import { useMemo } from "react";
import type { ObservationId } from "./catalogue";
import type { ObservationFrame, ObservationView } from "./types";
import { useObservationImage } from "./useObservationData";

export function usePreparedFrames(
  id: ObservationId,
  option: string,
  frames: readonly ObservationFrame[],
  frame?: ObservationFrame,
) {
  const archive =
    id === "deep" ||
    (id === "rain" && option === "california-2023") ||
    (id === "epic" && option === "transit");
  const prepared = useMemo(
    () => (archive ? frames.flatMap((f) => f.photograph?.url ?? f.raster?.url ?? []) : undefined),
    [archive, frames],
  );
  return useObservationImage(
    frame?.photograph?.url ?? frame?.raster?.url,
    frame?.photograph || archive ? option : undefined,
    prepared,
  );
}

export function fieldView(
  id: ObservationId,
  option: string,
  frames: readonly ObservationFrame[],
  seek: (at: number) => void,
): Pick<ObservationView, "seekPlate" | "seekRain" | "epicSequence" | "cameraKey" | "showPlateBoundaries"> {
  if (id === "deep") return { seekPlate: seek, showPlateBoundaries: false, cameraKey: option };
  if (id === "epic")
    return {
      epicSequence: { frames, seek, archive: option === "transit" },
      showPlateBoundaries: false,
      cameraKey: option,
    };
  if (id === "rain")
    return option === "california-2023"
      ? { seekRain: seek, showPlateBoundaries: false, cameraKey: option }
      : { cameraKey: option };
  return {};
}
