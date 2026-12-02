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
}: {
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
          layerFrame && { map, layerFrame },
        )
      }
    >
      {labels[id]}
      <span>
        {id === "aurora"
          ? "NOAA forecast · magnetic poles"
          : id === "wind"
            ? "Keep this place and forecast time"
            : "Keep this place and scan time"}
      </span>
    </button>
  );
}
