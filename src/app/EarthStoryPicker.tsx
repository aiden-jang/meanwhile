import { flushSync } from "react-dom";
import rainImage from "../assets/story-previews/rain.webp";
import flashImage from "../assets/story-previews/megaflash.webp";
import { useStoryNavigation } from "./journeys/StoryNavigation";
import { SceneStoryPicker } from "./SceneStoryPicker";
import { earthPickerTrigger } from "./earthPickerOrigin";
import { mapLayerNames } from "./layerVisibility";
import { loadFlashStage } from "./megaflash/loadFlashStage";
import { layerTime } from "./layerTime";
import { flashStart } from "./megaflash/flashMoment";
import { rainArchiveId, rainArchiveStart } from "./observations/rainCoastRecord";
import type { useMapLayers } from "./useMapLayers";
import type { PlaybackLayer } from "./weatherLayers";

const rain = {
  id: "rain",
  title: "Rainbelt",
  detail: "San Francisco · 5 Jan 2023",
  image: rainImage,
} as const;
const flash = {
  id: "megaflash",
  title: "Megaflash",
  detail: "Southern Plains · 22 Oct 2017",
  image: flashImage,
} as const;
function warmEarthStories() {
  void Promise.allSettled([loadFlashStage(), import("../sources/observations/rainArchive")]);
}

export function EarthStoryPicker({
  layers,
  flat,
}: {
  layers: ReturnType<typeof useMapLayers>;
  flat: boolean;
}) {
  const navigation = useStoryNavigation();
  if (!navigation) return null;
  const layer = layers.inspector;
  function reading(id: PlaybackLayer) {
    return id === "radar" ? (layers.radarAt ?? layers.radar?.at) : layers.weather[id]?.frame?.at;
  }
  const at = layer === "radar" || layer === "wind" || layer === "lightning" ? reading(layer) : undefined;
  const current = {
    id: "live",
    title: layer ? mapLayerNames[layer] : "Live layers",
    detail: [at !== undefined ? layerTime(at) : null, flat ? "Map" : "Globe"].filter(Boolean).join(" · "),
  } as const;
  return (
    <SceneStoryPicker
      label="Earth"
      buttonLabel="Earth stories"
      trigger={earthPickerTrigger}
      panelId="earth-stories"
      theme="earth"
      onOpen={warmEarthStories}
      current="live"
      stories={layer === "lightning" ? [current, flash, rain] : [current, rain, flash]}
      unavailable={navigation.unavailable("rain")}
      onChoose={(id) => {
        if (id === "live") return;
        const openingLayers = layers.presentation;
        flushSync(layers.holdReadings);
        const moment =
          id === "rain"
            ? { id, map: flat, choice: rainArchiveId, at: rainArchiveStart }
            : { id, map: flat, chapter: "optical", at: flashStart };
        navigation.resume({ id, seen: Date.now(), position: { moment } }, earthPickerTrigger, false, {
          map: flat,
          openingLayers,
        });
      }}
    />
  );
}
