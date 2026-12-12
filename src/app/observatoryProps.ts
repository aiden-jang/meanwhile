import type { HazardReportData } from "./visitor/HazardReports";
import type { RefObject, ReactNode } from "react";
import type { CameraState } from "../globe/controls";
import type { useMapLayers } from "./useMapLayers";
import type { Stop } from "./tour";
import type { DiscoveriesData } from "./visitor/Discoveries";
import type { useAuroraOverflight } from "./useAuroraOverflight";
import type { EarthScene, useObservatory } from "./useObservatory";
import type { explorerEntrances } from "./useExplorerView";
import type { PassageCamera } from "./tonga/passageSurface";
import type { StorySelection } from "./continuity/ExploreContext";
import type { PacificEntry } from "./pacific/usePacificDescent";
export interface ObservatoryProps {
  world: PassageCamera | null;
  explorer: {
    layers: ReturnType<typeof useMapLayers>;
    flat: boolean;
    read: () => CameraState;
    restore: (camera: CameraState, flat?: boolean) => void;
    radarTime: (at: number | null) => void;
  };
  discoveries: DiscoveriesData;
  reports: HazardReportData;
  scene: EarthScene;
  at: number;
  ready: boolean;
  summary: string;
  feedNote: string | null;
  deepAvailable: boolean;
  aurora: ReturnType<typeof useAuroraOverflight>;
  views: Pick<
    ReturnType<typeof useObservatory>,
    | "observing"
    | "observeScene"
    | "landing"
    | "globeStarting"
    | "entranceVisits"
    | "depthFocus"
    | "selectDepth"
    | "sweepDepth"
    | "sun"
    | "tonight"
    | "floatDive"
    | "observations"
    | "skyCity"
    | "openAfterDarkArchive"
    | "closeStory"
    | "browser"
    | "visitCheckpoint"
    | "navigation"
    | "checkpoint"
    | "getMoment"
  >;
  radar: ReturnType<typeof useObservatory>["radar"];
  layerReadout: ReactNode;
  pacific: PacificEntry;
  onFiji: (opener?: HTMLElement) => void;
  onScene: (scene: EarthScene, direct?: boolean) => void;
  onHome: () => void;
  onExplore: (showPanel?: boolean) => void;
  storySelection?: StorySelection;
  explorePaths: Pick<
    ReturnType<typeof explorerEntrances>,
    | "resume"
    | "hasPreviousView"
    | "find"
    | "findReturn"
    | "nearby"
    | "cityWeather"
    | "pickDate"
    | "continueAt"
    | "world"
    | "backToWorld"
    | "showStories"
    | "openLayer"
  >;
  tour: {
    at: number | null;
    stop: Stop | null;
    length: number;
    paused: boolean;
    button: RefObject<HTMLButtonElement>;
    controls: RefObject<HTMLElement>;
    start: () => void;
    stopTour: () => void;
    next: () => void;
    previous: () => void;
    pause: () => void;
    available: boolean;
    inspect: (() => void) | null;
  };
  onHistory: (day: string) => void;
}
