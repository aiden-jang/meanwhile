import { useLayoutEffect, useState, type ComponentProps } from "react";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { wrapLon } from "../permalink";
import { subscribeViewLocation } from "../viewLocation";
import { LocalWindForecast } from "./LocalWindForecast";

type ForecastProps = ComponentProps<typeof LocalWindForecast>;

export function WindAtViewCenter({
  readPoint,
  ...props
}: Omit<ForecastProps, "point"> & { readPoint: () => ForecastProps["point"] }) {
  const afterRender = useStoryNavigation()?.world?.afterRender;
  const [point, setPoint] = useState(() => ({ ...readPoint() }));
  useLayoutEffect(() => {
    let previous = { ...readPoint() };
    let timer: number | undefined;
    const sample = () => {
      timer = undefined;
      if (document.hidden) return;
      const { lon, lat } = readPoint();
      const next = { lon, lat };
      previous = next;
      setPoint((current) => (lon === current.lon && lat === current.lat ? current : next));
    };
    const moved = () => {
      if (timer !== undefined || document.hidden) return;
      const { lon, lat } = readPoint();
      if (lon !== previous.lon || lat !== previous.lat) timer = window.setTimeout(sample, 120);
    };
    sample();
    afterRender?.add(moved);
    const unsubscribe = !afterRender && subscribeViewLocation(moved);
    document.addEventListener("visibilitychange", moved);
    return () => {
      window.clearTimeout(timer);
      afterRender?.delete(moved);
      if (unsubscribe) unsubscribe();
      document.removeEventListener("visibilitychange", moved);
    };
  }, [afterRender, readPoint]);
  return <LocalWindForecast {...props} point={{ lon: wrapLon(point.lon), lat: point.lat }} />;
}
