import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import "./story-controls.css";

const DockTarget = createContext<HTMLElement | null>(null);

export function StoryDockProvider({ children }: { children: ReactNode }): JSX.Element {
  const [target, setTarget] = useState<HTMLDivElement | null>(null);
  return (
    <DockTarget.Provider value={target}>
      {children}
      <div className="story-dock-host" ref={setTarget} />
    </DockTarget.Provider>
  );
}

export function StoryDock({
  children,
  label = "Story playback",
  deferOnShortPhone = false,
}: {
  children: ReactNode;
  label?: string;
  deferOnShortPhone?: boolean;
}): JSX.Element | null {
  const target = useContext(DockTarget);
  const dock = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = dock.current;
    const zones = element?.closest<HTMLElement>(".zones");
    if (!element || !zones) return;
    let frame = 0;
    const measure = () => {
      const height = `${element.offsetHeight}px`;
      if (zones.style.getPropertyValue("--story-dock-height") !== height)
        zones.style.setProperty("--story-dock-height", height);
    };
    // Changing the parent layout inside resize delivery can resize the observed dock again in WebKit.
    const resize = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    resize.observe(element);
    measure();
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      zones.style.removeProperty("--story-dock-height");
    };
  }, [target]);
  return target
    ? createPortal(
        <div
          ref={dock}
          className="story-dock"
          role="group"
          aria-label={label}
          data-short-opening={deferOnShortPhone || undefined}
        >
          {children}
        </div>,
        target,
      )
    : null;
}
