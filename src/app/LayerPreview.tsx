import { memo } from "react";
import type { MapLayer } from "./layerVisibility";

type Diagram = { lines: string; shade: string; edge: string; ink: string };

const diagrams: Record<MapLayer, Diagram> = {
  radar: {
    lines: "M20 0v36M0 21h48M3 21a17 17 0 1 1 34 0 17 17 0 1 1-34 0M10 21a10 10 0 1 1 20 0 10 10 0 1 1-20 0",
    shade: "M20 21 35 4a23 23 0 0 1 7 23Z",
    edge: "M20 21 35 4M6 25q0-5 4-8l3-1 2-3 4-1",
    ink: "M18 21a2 2 0 1 0 4 0 2 2 0 1 0-4 0M28 27l3-4 2-5 3 1-2 6-4 3Z",
  },
  wind: {
    lines: "M-1 7C18 10 16-2 33 1M0 11C21 14 18-4 49 7M0 24C20 27 23 8 48 19M-1 34C26 34 26 18 49 27",
    shade: "M0 16C19 20 22 1 48 10v4C24 6 20 24 0 21Z",
    edge: "M2 19C21 21 22 5 43 11M8 29C24 27 27 16 44 22",
    ink: "m39 7 7 5-8 1Zm-8 11 7 2-6 3Z",
  },
  lightning: {
    lines: "M0 15q4-5 11-4 3-5 8-3M34 8q6-1 9 3h5M0 34l10-5 12 3 12-4 15 4",
    shade: "M0 11Q5 7 10 8q4-6 12-4 7-6 15 0 8-1 12 4V0H0Z",
    edge: "M20 17l-5 1-1 4-6 3m19-12 4 1 2 6 5 2",
    ink: "M30 4 17 18l6-1-5 13 13-16-6 1Z",
  },
  aurora: {
    lines:
      "M3 4 6 20M7 8l3 15M12 9l2 15M16 7l2 16M20 3l2 17M24 1l2 15M28 0l2 13M32 2l2 11M36 4l2 11M41 7l2 11M0 33q24-9 48 0",
    shade: "M0 7Q10 19 21 9T48 8v11C29-2 26 36 0 19ZM0 36Q24 27 48 36Z",
    edge: "M1 19C26 36 29-1 47 19M5 31q19-7 38 0",
    ink: "M8 20q9 3 17-5-6 10-17 5ZM34 23h1v1h-1ZM5 26h1v1H5Z",
  },
  earthquakes: {
    lines: "M6 0v36M18 0v36M30 0v36M42 0v36M0 8h48M0 18h48M0 28h48",
    shade: "M6 18h5l4-7 3 16 4-22 4 26 4-18 4 8 3-4h4v1Z",
    edge: "M1 18h8l2-3 2 6 3-10 3 15 3-21 4 26 4-18 3 9 3-6 2 2h9",
    ink: "M21 5h2l-1 7Zm4 26h2l-1-7Z",
  },
  cyclones: {
    lines: "M3 25C0 11 14 1 27 1M45 11C48 25 34 35 21 35M10 28C3 17 12 9 19 9M38 8C45 19 36 27 29 27",
    shade: "M13 31C0 10 27 2 38 15 25 8 9 17 13 31ZM35 5C48 26 21 34 10 21 23 28 39 19 35 5Z",
    edge: "M28 4C10 7 11 25 24 24M20 32C38 29 37 11 24 12",
    ink: "M40 8C30 3 18 11 20 20 13 11 29 0 40 8ZM8 28C18 33 30 25 28 16 35 25 19 36 8 28ZM22 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  },
  fires: {
    lines: "M0 23l7-8 6 8M1 26l6-6 4 5M37 26l5-8 6 8M0 34q23-7 48 0",
    shade: "M17 28Q8 22 17 13q0 4 3 5 6-8 2-15 8 4 8 13l4-5q5 13-4 17Z",
    edge: "M18 28Q9 23 17 13q0 4 3 5 6-8 2-15 8 4 8 13l4-5q5 13-4 17",
    ink: "M24 29q-6-3-3-8l2 2q4-4 3-9 8 12-2 15ZM15 7h1v3h-1ZM33 4h1v2h-1Z",
  },
  floods: {
    lines:
      "M7 0C13 9 1 10 0 16M13 0C19 10 5 11 5 19S29 22 4 37M36 0C23 10 49 5 40 17S40 21 49 26M48 21q-6 0 1-11",
    shade: "M19 0C18 9 41 4 34 14S14 17 26 23 37 34 36 36H19C32 28 9 28 11 19S37 11 24 7 16 1 16 0Z",
    edge: "M19 0C18 9 41 4 34 14S14 17 26 23 37 34 36 36M16 0C16 5 40 7 19 14S24 25 19 36",
    ink: "M23 36C38 22 1 24 25 14Q9 20 24 25T33 36ZM30 10Q23 11 19 5q2 7 11 5Z",
  },
  volcanoes: {
    lines: "M0 26l9-5 5 2M32 21l7-3 9 5M15 33l6-10M35 30l-7-8M18 8l-4-3M31 9l4-4",
    shade: "M0 35l12-8 9-12 6 1 9 10 12 5v5H0ZM22 12q-7-4 0-7 0-7 13-4-2 4-8 6l-1 5Z",
    edge: "M1 32l12-7 7-10 5 2 3-2 7 9 11 6M24 17l3 6-1 3 5 5",
    ink: "m21 15 4 1 3-1-4 4ZM23 12l-2-5 3 1ZM28 11l1-4 1 2Z",
  },
};

export const LayerPreview = memo(function LayerPreview({ layer }: { layer: MapLayer }) {
  const { lines, shade, edge, ink } = diagrams[layer];
  return (
    <svg
      className="layer-preview"
      aria-hidden="true"
      viewBox="0 0 48 36"
      width="48"
      height="36"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={lines} opacity=".29" />
      <path d={shade} stroke="none" fill="currentColor" opacity=".3" />
      <path d={edge} strokeWidth="1.55" />
      <path d={ink} stroke="none" fill="currentColor" />
    </svg>
  );
});
