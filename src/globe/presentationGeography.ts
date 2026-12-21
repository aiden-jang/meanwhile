import type { Object3D } from "three";
import type { ObservationView } from "../app/observations/types";

export interface SurfaceGeography {
  land: readonly Object3D[];
  plates: readonly Object3D[];
}

export function presentGeography(
  geography: SurfaceGeography,
  observation: ObservationView | null,
  featured = false,
) {
  const modern = !observation?.frame.reconstruction;
  for (const layer of geography.land) layer.visible = modern;
  for (const layer of geography.plates)
    layer.visible = !featured && modern && observation?.showPlateBoundaries !== false;
}
