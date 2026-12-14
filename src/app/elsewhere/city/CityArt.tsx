import { useId, useLayoutEffect, useMemo, useRef } from "react";
import { cityLight, type CityName } from "./cityLight";
import { skyline } from "./skyline";
import "./city-art.css";

export function CityArt({ city, hour }: { city: CityName; hour: number }) {
  const id = useId();
  const panel = useRef<HTMLSpanElement>(null);
  // Only the paint changes with the clock. Rebuilding the paths would also restart every boat and ripple.
  const image = useMemo(() => ({ __html: skyline(city, 0, id) }), [city, id]);
  const inks = useRef<{ element: Element; attribute: string; key: string }[]>([]);
  useLayoutEffect(() => {
    for (const element of panel.current!.querySelectorAll("[data-ink]")) {
      const [attribute, key] = element.getAttribute("data-ink")!.split(" ");
      inks.current.push({ element, attribute, key });
    }
    return () => {
      inks.current = [];
    };
  }, [image]);
  useLayoutEffect(() => {
    const values = cityLight(city, hour);
    for (const { element, attribute, key } of inks.current) {
      const value = String(values[key]);
      if (element.getAttribute(attribute) !== value) element.setAttribute(attribute, value);
    }
  }, [city, hour]);
  return <span className="city-art" ref={panel} aria-hidden="true" dangerouslySetInnerHTML={image} />;
}
