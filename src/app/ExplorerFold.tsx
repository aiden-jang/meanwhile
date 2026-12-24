import { flushSync } from "react-dom";
import { shiftGlobe } from "./presentationMotion";
import { globeFramingRect } from "../globe/frameBounds";
import { afterPanelLoad } from "./panelReturn";
import "./explore-panel.css";

export function ExplorerFold({
  open,
  pane,
  onChange,
}: {
  open: boolean;
  pane: "layers" | "stories";
  onChange: (open: boolean) => void;
}) {
  function change() {
    onChange(!open);
    requestAnimationFrame(() =>
      afterPanelLoad("chrome-rail", () =>
        document
          .querySelector<HTMLElement>(open ? "#explorer-fold" : ".explorer-tabs [aria-selected=true]")
          ?.focus({ preventScroll: true }),
      ),
    );
  }
  function fold() {
    const scene = document.querySelector<HTMLElement>("#globe-view .globe-scene");
    if (!scene?.animate || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      change();
      return;
    }
    const from = globeFramingRect(scene);
    scene
      .getAnimations()
      .find((motion) => motion.id === "globe-fold")
      ?.cancel();
    flushSync(change);
    shiftGlobe(scene, from, "globe-fold");
  }
  const label = pane === "stories" ? "Stories" : "Layers";
  return (
    <button
      type="button"
      id="explorer-fold"
      className="explorer-fold"
      onClick={fold}
      aria-expanded={open}
      aria-controls="chrome-rail"
      aria-label={open ? `Hide ${label}` : label}
      title={open ? `Hide ${label}` : `Show ${label}`}
    >
      <span className="explorer-fold-chevron" aria-hidden="true" />
      {!open && label}
    </button>
  );
}
