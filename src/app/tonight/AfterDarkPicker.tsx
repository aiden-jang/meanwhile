import { aimAt } from "../../geo/tonight";
import type { TonightPresentation } from "../../globe/scenePresentation";
import { SceneStoryPicker } from "../SceneStoryPicker";
import type { StoryNavigationValue } from "../journeys/storyNavigationTypes";
import { afterDarkPickerTrigger } from "./afterDarkOrigin";
import { meteorCalendar, meteorDate, nextMeteor } from "./meteorCalendar";
import { meteorNight, radiantLook } from "./meteorSky";
import { warmMoonfall } from "./TonightMoonfall";
import { skyPosition } from "./skyMoment";

export function AfterDarkPicker({
  view,
  navigation,
  clock,
}: {
  view: TonightPresentation;
  navigation: StoryNavigationValue;
  clock: Intl.DateTimeFormat;
}) {
  const shower = nextMeteor(view.at) ?? meteorCalendar[meteorCalendar.length - 1]!;
  const stories = [
    { id: "sky", title: "Tonight’s Sky", detail: `${view.city.name} · ${clock.format(view.at)}` },
    { id: "moonfall", title: "Moonfall", detail: "Descend to the Apollo 17 landing site" },
    {
      id: "meteors",
      title: "Meteor Nights",
      detail: `${shower.name} · ${meteorDate.format(Date.parse(shower.day))}`,
    },
  ] as const;
  return (
    <SceneStoryPicker
      label="After Dark"
      buttonLabel="After Dark stories"
      trigger={afterDarkPickerTrigger}
      panelId="after-dark-stories"
      theme="sky"
      stories={stories}
      current="sky"
      unavailable={navigation.unavailable("sky")}
      onOpen={warmMoonfall}
      onChoose={(id) => {
        if (id === "sky") return;
        let sky = skyPosition(view, false, false);
        if (id === "meteors") {
          const night = meteorNight(view.city, shower);
          const at = night.suggested ?? Math.round((night.start + night.end) / 120_000) * 60_000;
          sky = {
            city: view.city.name,
            at,
            shower: shower.day,
            look: aimAt(radiantLook(view.city, shower, at)),
          };
        }
        navigation.resume({ id, seen: Date.now(), position: { sky } }, afterDarkPickerTrigger, false, {
          map: false,
          skyDeparture: true,
        });
      }}
    />
  );
}
