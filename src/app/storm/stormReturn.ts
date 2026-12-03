type Point = { x: number; y: number };

let departure: { points: readonly Point[]; selected: number; time: number } | undefined;

export function rememberStormTrack(points: readonly Point[], selected: number) {
  departure = { points, selected, time: performance.now() };
}

// The same seven numbered fixes form the map track and the saved wind trace.
export function returnStormTrack(focus: string) {
  const captured = departure;
  departure = undefined;
  if (
    !captured ||
    performance.now() - captured.time > 1500 ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const card = document.getElementById(focus)?.closest("article");
  const chart = card?.querySelector("figure svg");
  if (!(chart instanceof SVGSVGElement)) return;
  const matrix = chart.getScreenCTM();
  const panel = chart.closest("dialog");
  const bounds = chart.getBoundingClientRect();
  const visible = panel?.getBoundingClientRect();
  const heading = panel?.querySelector(".saved-collection-heading")?.getBoundingClientRect();
  if (
    !matrix ||
    !panel ||
    !visible ||
    bounds.top < (heading?.bottom ?? visible.top) ||
    bounds.bottom > visible.bottom
  )
    return;
  const circles = Array.from(chart.querySelectorAll("circle"));
  const targets = circles.map((c) =>
    new DOMPoint(c.cx.baseVal.value, c.cy.baseVal.value).matrixTransform(matrix),
  );
  const selected = targets.pop();
  if (!selected || targets.length !== captured.points.length || !captured.points[captured.selected]) return;
  const paper = document.createElement("div");
  if (!paper.showPopover) return;
  paper.popover = "manual";
  paper.className = "storm-return-sheet";
  paper.setAttribute("aria-hidden", "true");
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "100%");
  svg.setAttribute("height", "100%");
  const stroke = document.createElementNS(ns, "polyline");
  stroke.setAttribute("fill", "none");
  stroke.setAttribute("stroke-width", "2");
  const nodes = circles.map((_, i) => {
    const dot = document.createElementNS(ns, "circle");
    dot.setAttribute("r", i === circles.length - 1 ? "4.5" : "2");
    return dot;
  });
  svg.append(stroke, ...nodes);
  paper.append(svg);
  document.body.append(paper);
  paper.showPopover();
  chart.style.opacity = "0";
  const start = performance.now();
  const sources = [...captured.points, captured.points[captured.selected]!];
  targets.push(selected);
  let request = 0;
  const initialScroll = panel.scrollTop;
  const stop = () => {
    cancelAnimationFrame(request);
    chart.style.removeProperty("opacity");
    paper.remove();
    panel.removeEventListener("scroll", scroll);
    window.removeEventListener("resize", stop);
  };
  const scroll = () => {
    if (panel.scrollTop !== initialScroll) stop();
  };
  panel.addEventListener("scroll", scroll, { passive: true });
  window.addEventListener("resize", stop);
  const move = (now: number) => {
    if (!chart.isConnected || document.hidden || !panel?.open) return stop();
    const elapsed = Math.max(0, Math.min(1, (now - start) / 560));
    const t = 1 - (1 - elapsed) ** 3;
    const ink = `rgb(${Math.round(166 - 150 * t)},${Math.round(242 - 203 * t)},${Math.round(227 - 179 * t)})`;
    const path: string[] = [];
    for (const [i, target] of targets.entries()) {
      const x = sources[i]!.x * (1 - t) + target.x * t;
      const y = sources[i]!.y * (1 - t) + target.y * t;
      nodes[i]!.setAttribute("cx", String(x));
      nodes[i]!.setAttribute("cy", String(y));
      nodes[i]!.setAttribute("fill", ink);
      if (i < targets.length - 1) path.push(`${x},${y}`);
    }
    stroke.setAttribute("stroke", ink);
    stroke.setAttribute("points", path.join(" "));
    if (elapsed < 1) request = requestAnimationFrame(move);
    else stop();
  };
  move(start);
}
