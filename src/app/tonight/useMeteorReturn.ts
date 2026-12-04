import { useRef } from "react";
import type { TonightView } from "../../geo/tonight";
import { returnToScene, sceneEntry, type SceneEntry } from "../continuity/sceneEntry";

export function useMeteorReturn(
  view: TonightView,
  checkpoint: (view: TonightView) => void,
  toSky: () => void,
) {
  const origin = useRef<{ scene: SceneEntry | undefined; view: TonightView; scroll: number }>();
  return {
    leave() {
      const opener = document.getElementById("meteor-earth-entry");
      opener?.focus({ preventScroll: true });
      origin.current = {
        scene: sceneEntry(),
        view,
        scroll: document.getElementById("observatory-intro")?.scrollTop ?? 0,
      };
      checkpoint(view);
    },
    back() {
      const saved = origin.current;
      if (returnToScene(saved?.scene)) return;
      if (saved) checkpoint(saved.view);
      toSky();
      requestAnimationFrame(() => {
        if (saved) document.getElementById("observatory-intro")?.scrollTo(0, saved.scroll);
        document.getElementById("meteor-earth-entry")?.focus({ preventScroll: true });
      });
    },
  };
}
