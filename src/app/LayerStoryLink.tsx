import type { ObservationFrame } from "./observations/types";
import { useStoryNavigation } from "./journeys/StoryNavigation";

const labels = {
  aurora: "Fly through this forecast",
  wind: "Trace this wind in Wind Atlas",
  lightning: "Open Lightning Live",
};

export function LayerStoryLink({
  id,
  at,
  map,
  windFrame,
}: {
  id: keyof typeof labels;
  windFrame?: ObservationFrame | undefined;
  at: number | null | undefined;
  map: boolean;
}) {
  const navigation = useStoryNavigation();
  const trigger = `open-layer-${id}-story`;
  const time = windFrame?.at ?? at;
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
          windFrame && { map, windFrame },
        )
      }
    >
      {labels[id]}
      <span>
        {id === "aurora"
          ? "NOAA forecast · magnetic poles"
          : id === "wind"
            ? "Keep this place and forecast time"
            : "View the wider coverage and timeline"}
      </span>
    </button>
  );
}
