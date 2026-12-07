import type { MapLayerPresentation } from "../weatherLayers";
import type { ObservationFrame } from "../observations/types";
import type { CameraState } from "../../globe/controls";
import type { StoryPlace } from "../discovery/places";
import type { FloatCheckpoint, FloatRestore } from "../float/floatPlayback";
import { rainCoast } from "../observations/RainbeltControls";
import type { Visit } from "../visitor/library";
import type { AuroraRun } from "../../sources/auroraRoute";

export interface JourneyArrival {
  map: boolean;
  crossing?: boolean | undefined;
  layerFrame?: ObservationFrame | undefined;
  keepForecast?: boolean | undefined;
  skyDeparture?: boolean | undefined;
  pose?: CameraState | undefined;
  float?: FloatCheckpoint | undefined;
  floatState?: FloatRestore | undefined;
  departure?: StoryPlace | undefined;
  preview?: StoryPlace | undefined;
  openingCamera?: CameraState | undefined;
  openingLayers?: MapLayerPresentation | null;
  aurora?: AuroraRun | undefined;
  city?: string | undefined;
}

export type ConnectedStop = { visit: Visit; arrival: JourneyArrival };

export function connectedArrival(
  stops: Map<number, ConnectedStop>,
  from: number,
  to: number,
  next: string,
  visit: Visit | null,
  here: JourneyArrival & { pose: CameraState },
): ConnectedStop {
  if (visit) stops.set(from, { visit, arrival: here });
  const stopped = stops.get(to);
  const { pose, map, float } = here;
  const pacific = pose.lon < -103 && pose.lon > -179 && pose.lat > 12 && pose.lat < 63;
  return {
    visit: stopped?.visit ?? { id: next, seen: Date.now(), position: { moment: { id: next, map } } },
    arrival: {
      map: stopped?.arrival.map ?? map,
      pose: stopped?.arrival.pose ?? (next === "rain" ? (pacific ? pose : rainCoast) : undefined),
      float: stopped?.arrival.float,
      floatState: stopped?.arrival.floatState,
      aurora: stopped?.arrival.aurora ?? (next === "sun" || next === "north" ? here.aurora : undefined),
      city: stopped?.arrival.city,
      departure: float
        ? { lon: float.profile.lon, lat: float.profile.lat, label: "North Atlantic · Argo" }
        : undefined,
    },
  };
}
