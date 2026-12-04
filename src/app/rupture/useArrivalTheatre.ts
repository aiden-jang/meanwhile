import { useFieldChapter } from "../observations/useFieldChapter";

export function useArrivalTheatre(camera: Parameters<typeof useFieldChapter>[0]) {
  return useFieldChapter(camera, "arrivalTheatre", "watch-station-arrivals");
}
