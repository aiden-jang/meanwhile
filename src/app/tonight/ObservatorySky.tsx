import { Suspense, type ReactNode } from "react";
import type { ObservatoryProps } from "../observatoryProps";
import { afterDarkPickerTrigger } from "./afterDarkOrigin";
import { TonightSky } from "../ObservatoryViews";
import { StoryLoading } from "../StoryLoading";

const skyTitles = { sky: "Tonight’s Sky", moonfall: "Moonfall", meteors: "Meteor Nights" };

export function ObservatorySky({
  views: { tonight, observations, skyCity },
  explorer,
  explorePaths,
  tabs,
  returnLabel = "Back to After Dark",
  onClose,
  closeFromBrowse,
}: Pick<ObservatoryProps, "views" | "explorer" | "explorePaths"> & {
  tabs?: ReactNode;
  returnLabel?: string | undefined;
  onClose?: (() => void) | undefined;
  closeFromBrowse: (fallback: () => void) => () => void;
}) {
  const returnToStory = closeFromBrowse(() => {
    const id =
      tonight.entry.mode === "meteors"
        ? "open-meteor-nights"
        : tonight.entry.mode === "moonfall"
          ? "open-featured-moonfall"
          : "open-tonight-sky";
    observations.returnTo(id, tonight.close);
  });
  return (
    <Suspense fallback={<StoryLoading>Opening {skyTitles[tonight.entry.mode]}…</StoryLoading>}>
      <TonightSky
        key={tonight.entry.revision}
        view={tonight.view}
        onView={tonight.update}
        onJourney={tonight.handoff}
        onMeteorEarth={(map) => {
          tonight.setOrbit(!map);
          observations.setMap(map);
        }}
        onLocalSky={() => {
          tonight.setOrbit(false);
          observations.setMap(false);
        }}
        camera={explorer}
        preference={skyCity}
        projection={observations}
        initialMode={tonight.entry.mode}
        fromPicker={observations.trigger === afterDarkPickerTrigger}
        returnSky={tonight.entry.returnSky}
        initialPosition={tonight.entry.position}
        nightfall={tonight.entry.nightfall}
        orbit={tonight.orbit}
        onCityWeather={explorePaths.cityWeather}
        returnLabel={returnLabel}
        onClose={onClose ?? returnToStory}
        tabs={tabs}
      />
    </Suspense>
  );
}
