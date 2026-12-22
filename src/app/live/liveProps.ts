import type { ObservatoryProps } from "../observatoryProps";
import type { Feed } from "../feed";
import type { FeedStatus } from "../feedStatus";
import type { HazardLayers } from "../useHazardLayers";
import type { useLiveMoment } from "./useOpening";
import type { DayControls } from "./EarthToday";
import type { Capture } from "./MomentActions";
import type { LiveMoment } from "./moment";
export interface LiveProps
  extends
    DayControls,
    Pick<
      ReturnType<typeof useLiveMoment>,
      "route" | "setDisplayTime" | "drawerReturn" | "restoreEntry" | "frozen" | "saved"
    > {
  feeds: FeedStatus;
  snapshot: ReturnType<Feed["snapshot"]>;
  store: Feed["store"];
  retry: HazardLayers["retry"];
  retryQuake: Feed["retry"];
  app: ObservatoryProps;
  choices: LiveMoment[];
  choose: (next: LiveMoment | null) => void;
  capture: Capture;
  shared: boolean;
  startIndex: number;
  moment: LiveMoment;
  hold: () => void;
  release: () => void;
  full: () => void;
}
