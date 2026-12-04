import type { AuroraRun } from "../sources/auroraRoute";
import { useEffect } from "react";
import type { ObservationFrame } from "./observations/types";
import { useStoryNavigation } from "./journeys/StoryNavigation";

const labels = {
  aurora: "Fly through this forecast",
  wind: "Trace this wind in Wind Atlas",
  lightning: "Follow these lightning scans",
};

export function LayerStoryLink({
  id,
  at,
  map,
  layerFrame,
  survey,
}: {
  survey?: AuroraRun | undefined;
  id: keyof typeof labels;
  layerFrame?: ObservationFrame | undefined;
  at: number | null | undefined;
  map: boolean;
}) {
  useEffect(() => {
    if (id === "lightning") void import("./observations/ObservationDeck").catch(() => {});
  }, [id]);
  const navigation = useStoryNavigation();
  const trigger = `open-layer-${id}-story`;
  const time = layerFrame?.at ?? at;
  return (
    <button
      type="button"
      className="layer-story-link"
      id={trigger}
      disabled={!navigation || !!navigation.unavailable(id)}
      onClick={() =>
        navigation?.resume(
          {
            id,
            seen: Date.now(),
            position: { moment: { id, ...(time != null ? { at: time } : {}), map } },
          },
          trigger,
          false,
          survey
            ? {
                map,
                aurora: survey,
                pose: {
                  lon: ((survey.route.focus.lon + 540) % 360) - 180,
                  lat: survey.route.focus.lat,
                  zoom: map ? 1.65 : 2.2,
                },
              }
            : layerFrame && { map, layerFrame },
        )
      }
    >
      {survey ? "Trace the auroral oval" : labels[id]}
      <span>
        {id === "aurora"
          ? survey
            ? "Follow this meridian on Earth"
            : "NOAA forecast · magnetic poles"
          : id === "wind"
            ? "Keep this place and forecast time"
            : "Keep this place and scan time"}
      </span>
    </button>
  );
}
