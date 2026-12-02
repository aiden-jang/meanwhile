import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { PassageCamera } from "../tonga/passageSurface";
import { ORIGIN } from "../tonga/tongaTimeline";
import { warmTongaPassage } from "../tonga/loadPassage";
import "./find-tonga.css";

export function FindTongaPin({ world }: { world: PassageCamera }) {
  const stage = document.getElementById("globe-view");
  const marker = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const pin = marker.current;
    const sheet = document.getElementById("observatory-find");
    if (!stage || !pin || !sheet) return;
    const position = () => {
      const point = world.controls.project(ORIGIN.lon, ORIGIN.lat, 1.006);
      const bounds = stage.getBoundingClientRect();
      const dialog = sheet.getBoundingClientRect();
      const visible =
        point &&
        point.x > Math.max(0, bounds.left) + 12 &&
        point.x < Math.min(innerWidth, bounds.right) - 12 &&
        point.y > Math.max(0, bounds.top) + 20 &&
        point.y < Math.min(innerHeight, bounds.bottom) - 20 &&
        !(
          point.x >= dialog.left &&
          point.x <= dialog.right &&
          point.y >= dialog.top &&
          point.y <= dialog.bottom
        );
      if (pin.hidden !== !visible) pin.hidden = !visible;
      if (!point || !visible) return;
      const shift = `translate(${Math.round(point.x - bounds.left)}px,${Math.round(point.y - bounds.top)}px)`;
      if (pin.style.transform !== shift) pin.style.transform = shift;
      pin.toggleAttribute("data-left", point.x > Math.min(innerWidth, bounds.right) - 115);
    };
    position();
    world.afterRender.add(position);
    const observer = new ResizeObserver(position);
    observer.observe(stage);
    observer.observe(sheet);
    void warmTongaPassage();
    return () => {
      observer.disconnect();
      world.afterRender.delete(position);
    };
  }, [stage, world]);
  return (
    stage &&
    createPortal(
      <div ref={marker} className="find-tonga-pin" data-find-locator="" aria-hidden="true" hidden>
        <i />
        <span>Hunga Tonga</span>
      </div>,
      stage,
    )
  );
}
