const interactions = [
  "pointerdown",
  "wheel",
  "keydown",
  "click",
  "popstate",
  "hashchange",
  "pagehide",
  "scene-annotation",
];

/** Intent wins over a late location result, including requests whose provider ignores cancellation. */
export function locationAttempt(target: EventTarget, interrupted = () => {}) {
  let active = true;
  const finish = () => {
    if (!active) return false;
    active = false;
    for (const event of interactions) target.removeEventListener(event, interrupt, true);
    return true;
  };
  const cancel = () => {
    if (finish()) interrupted();
  };
  const interrupt = (event: Event) => {
    // An annotation redraw requests a frame without changing the visitor's location.
    if (event.type === "scene-annotation" && event instanceof CustomEvent && event.detail == null) return;
    cancel();
  };
  for (const event of interactions)
    target.addEventListener(event, interrupt, { capture: true, passive: true });
  return { finish, cancel };
}
