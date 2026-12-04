import { lazy } from "react";
export const SunWatch = lazy(() => import("./sun/SunWatch").then(({ SunWatch }) => ({ default: SunWatch })));

const loadSky = () => import("./tonight/TonightSky").then(({ TonightSky }) => ({ default: TonightSky }));
const loadCompass = () =>
  import("./tonight/TonightCompass").then(({ TonightCompass }) => ({ default: TonightCompass }));
export const TonightSky = lazy(loadSky);
export const TonightCompass = lazy(loadCompass);

const warmSky = () => void Promise.all([loadSky(), loadCompass()]).catch(() => {});
const skyIntent = { onPointerEnter: warmSky, onFocus: warmSky, onPointerDown: warmSky };
export function skyReaderIntent(story: string) {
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
