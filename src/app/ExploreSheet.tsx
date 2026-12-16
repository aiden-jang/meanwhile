import { useLayoutEffect, useState } from "react";
import { Resizer } from "./Resizer";
import { sheetSizes } from "./sheetLayout";
import { useStoryNavigation } from "./journeys/StoryNavigation";
import { useNarrow } from "./useNarrow";
import "./explore-sheet.css";

export function ExploreSheet({
  height,
  onResize,
  visible,
  flat,
  selection,
  reports,
}: {
  height: number;
  onResize: (height: number) => void;
  visible: boolean;
  flat: boolean;
  selection?: string | null;
  reports: boolean;
}) {
  const [viewport, setViewport] = useState({ height: window.innerHeight, footer: 0, header: 0 });
  const navigation = useStoryNavigation();
  const preview = navigation?.previewOpen;
  const destination = navigation?.findReturn?.destination;
  const [previewHeight, setPreviewHeight] = useState<number>();
  const narrow = useNarrow();
  const [reading, setReading] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const shown = visible && narrow;
  useLayoutEffect(() => {
    if (!narrow) return;
    const resize = () => {
      const rail = document.getElementById("chrome-rail");
      setViewport({
        height: window.innerHeight,
        footer: rail ? parseFloat(getComputedStyle(rail).marginBottom) || 0 : 0,
        header: document.getElementById("chrome-head")?.getBoundingClientRect().height || 60,
      });
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [narrow]);
  const sizes = sheetSizes(viewport.height, viewport.footer, viewport.header);
  const { full, expanded, compact } = sizes;
  const balanced = reports ? sizes.reports : sizes.balanced;
  useLayoutEffect(() => {
    if (!narrow) return;
    const zones = document.querySelector<HTMLElement>(".zones");
    if (!zones) return;
    zones.style.setProperty("--sheet-min", `${expanded}px`);
    zones.style.setProperty("--sheet-default", `${balanced}px`);
    zones.style.setProperty("--sheet-max", `${compact}px`);
    return () => {
      for (const name of ["--sheet-min", "--sheet-default", "--sheet-max"]) zones.style.removeProperty(name);
    };
  }, [expanded, balanced, compact, narrow]);
  useLayoutEffect(() => {
    if (!preview) setPreviewHeight(undefined);
    setReading(false);
    setDrag(null);
  }, [preview, shown, destination, flat, height, selection]);
  useLayoutEffect(() => {
    if (!reading) return;
    const world = document.getElementById("globe-view");
    const reveal = (event: Event) => {
      const target = (event as CustomEvent).detail;
      if (target && (target.lon !== undefined || target.revealReading || target.camera === "reset"))
        setReading(false);
    };
    world?.addEventListener("scene-annotation", reveal, true);
    return () => world?.removeEventListener("scene-annotation", reveal, true);
  }, [reading]);

  const split = height || balanced;
  const chosen = preview ? (previewHeight ?? Math.max(split, sizes.preview)) : split;
  const resting = Math.min(compact, Math.max(expanded, chosen));
  const current = drag ?? (reading ? full : resting);
  const temporary = shown && (preview || reading || drag !== null);
  useLayoutEffect(() => {
    if (!temporary) return;
    const zones = document.querySelector<HTMLElement>(".zones");
    zones?.style.setProperty("--preview-sheet", `${current}px`);
    return () => {
      zones?.style.removeProperty("--preview-sheet");
    };
  }, [temporary, current]);

  if (!shown) return null;
  const resizeSheet = (next: number) => {
    const fill = next === full && full < expanded;
    setReading(fill);
    if (!fill) (preview ? setPreviewHeight : onResize)(Math.max(next, expanded));
  };
  const moreWorld = current < compact;
  const action = moreWorld ? (flat ? "More map" : "More globe") : "More controls";
  const raised = current < expanded;
  const size = raised
    ? "Full-height"
    : current === compact
      ? "Compact"
      : current === expanded
        ? "Expanded"
        : "Split";
  return (
    <div
      className={moreWorld ? "explore-sheet-edge" : "explore-sheet-edge sheet-most-world"}
      data-raised={raised || undefined}
      data-dragging={drag !== null || undefined}
      data-compact={!moreWorld || undefined}
      style={{ top: current - 22 }}
      onKeyDown={(event) => {
        if (reading && event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          setReading(false);
        }
      }}
    >
      <Resizer
        axis="y"
        label="Sheet height"
        value={current}
        min={reading ? full : expanded}
        max={compact}
        snap={{ stops: [full, expanded, balanced, compact], preview: setDrag }}
        measure={(event) => event.clientY}
        onChange={resizeSheet}
        onTap={() => resizeSheet(moreWorld ? compact : balanced)}
        valueText={`${size} panel, ${Math.round(current)} pixels from the top. Tap or press Enter for ${action.toLowerCase()}.`}
        caption={action}
        grip
        className="mobile-sheet-grip absolute"
      />
      {full < expanded && (
        <button type="button" aria-controls="chrome-rail" onClick={() => setReading(!reading)}>
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d={reading ? "M6 2v4H2m8 8v-4h4M2 2l4 4m4 4 4 4" : "M2 6V2h4m8 8v4h-4M2 2l4 4m4 4 4 4"} />
          </svg>
          {reading ? "Restore panel" : "Full panel"}
        </button>
      )}
    </div>
  );
}
