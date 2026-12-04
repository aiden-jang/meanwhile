import { lazy } from "react";
export const SunWatch = lazy(() => import("./sun/SunWatch").then(({ SunWatch }) => ({ default: SunWatch })));

const loadSky = () => import("./tonight/TonightSky").then(({ TonightSky }) => ({ default: TonightSky }));
const loadCompass = () =>
  import("./tonight/TonightCompass").then(({ TonightCompass }) => ({ default: TonightCompass }));
export const TonightSky = lazy(loadSky);
export const TonightCompass = lazy(loadCompass);

const warmSky = () => void Promise.all([loadSky(), loadCompass()]).catch(() => {});
const warmGround = () => void import("./earth-stories/EarthStory").catch(() => {});
const warmDrift = () =>
  void Promise.all([
    import("./observations/ObservationDeck"),
    import("../sources/observations/drifter"),
  ]).catch(() => {});
const readerIntent = (prepare: () => void) => ({
  onPointerEnter: prepare,
  onFocus: prepare,
  onPointerDown: prepare,
});
const skyIntent = readerIntent(warmSky);
const groundIntent = readerIntent(warmGround);
const driftIntent = readerIntent(warmDrift);

export function storyReaderIntent(story: string) {
  if (story === "drifter") return driftIntent;
  if (["north", "fire", "ozone", "water"].includes(story)) return groundIntent;
  return story === "sky" || story === "meteors" || story === "moonfall" ? skyIntent : undefined;
}

export const FloatDive = lazy(() =>
  import("./float/FloatDivePanel").then(({ FloatDivePanel }) => ({ default: FloatDivePanel })),
);

export function SunLoading(): JSX.Element {
  return (
    <div className="observatory-stage sun-watch-loading" role="status">
      Opening Sun Watch…
    </div>
  );
}
