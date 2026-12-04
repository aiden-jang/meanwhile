// A kept optical print and the live study share these two geographic registration points.
type Pin = { name: string; x: number; y: number };
let departure: { step: number; time: number; pins: Pin[] } | undefined;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function leaveFlashPrint(button: HTMLButtonElement, step: number) {
  departure = undefined;
  if (reduced()) return;
  const bounds = button.closest("dialog")?.getBoundingClientRect();
  const pins = Array.from(button.querySelectorAll("circle[data-print-city]"), (circle) => {
    const rect = circle.getBoundingClientRect();
    return {
      name: circle.getAttribute("data-print-city")!,
      x: rect.x + rect.width / 2,
      y: rect.y + rect.height / 2,
    };
  }).filter(({ y }) => !bounds || (y > bounds.top && y < bounds.bottom));
  departure = { step, time: performance.now(), pins };
}

export function unfoldFlashPins(study: HTMLElement, step: number) {
  const from = departure;
  departure = undefined;
  if (!from || from.step !== step || reduced() || performance.now() - from.time > 3500) return;
  const pairs = from.pins.map((pin) => ({
    pin,
    element: [...study.querySelectorAll<HTMLElement>(".flash-study-city")].find(
      (el) => el.dataset.city === pin.name,
    ),
  }));
  let frame = 0;
  function register() {
    const pending = pairs.filter(({ element }) => !element || element.style.visibility !== "visible");
    if (pending.length) {
      if (performance.now() - from!.time < 3500) frame = requestAnimationFrame(register);
      return;
    }
    for (const { pin, element } of pairs) {
      if (!element) continue;
      const at = element.getBoundingClientRect();
      const dx = pin.x - at.left;
      const dy = pin.y - at.top;
      element.animate(
        [{ transform: `translate(${dx}px,${dy}px) scale(.72)` }, { transform: "translate(0,0) scale(1)" }],
        { duration: 680, easing: "cubic-bezier(.22,.72,.2,1)" },
      );
    }
  }
  frame = requestAnimationFrame(register);
  return () => cancelAnimationFrame(frame);
}
