export function createReadingCueAttention() {
  let hovered: Element | null = null;
  return {
    paused: () => !!hovered?.isConnected || !!document.activeElement?.closest("[data-reading-cue] button"),
    attach(defer: () => void) {
      const selector = "[data-reading-cue] button";
      const cue = (target: EventTarget | null) =>
        target instanceof Element ? target.closest(selector) : null;
      // A drag release or moving globe can put a label under a stationary pointer.
      const move = (event: PointerEvent) => {
        const next = event.buttons === 0 && event.pointerType !== "touch" ? cue(event.target) : null;
        if (next !== hovered) {
          hovered = next;
          defer();
        }
      };
      const out = (event: PointerEvent) => {
        if (hovered && cue(event.relatedTarget) !== hovered) {
          hovered = null;
          defer();
        }
      };
      const focus = (event: FocusEvent) => {
        if (cue(event.target) || cue(event.relatedTarget)) defer();
      };
      window.addEventListener("pointermove", move, true);
      window.addEventListener("pointerout", out, true);
      window.addEventListener("focusin", focus, true);
      window.addEventListener("focusout", focus, true);
      return () => {
        hovered = null;
        window.removeEventListener("pointermove", move, true);
        window.removeEventListener("pointerout", out, true);
        window.removeEventListener("focusin", focus, true);
        window.removeEventListener("focusout", focus, true);
      };
    },
  };
}
