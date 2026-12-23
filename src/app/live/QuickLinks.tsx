import { useLayoutEffect } from "react";
import { reportAnalytics } from "../../../analytics/browser";
import { useStoredFlag } from "../useStored";
import type { View } from "./EarthView";
import "./quick-links.css";

export function TodayEntry({ open }: { open: () => void }) {
  return (
    <button type="button" id="today-entry" className="today-entry" onClick={open}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2 16h20M5 20h14M6 16a6 6 0 0 1 12 0M12 3v3M3.5 7.5l2 2m13 0 2-2" />
      </svg>
      Earth today
    </button>
  );
}

function LineIcon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
export function SpinHint({ manual, idle }: { manual: boolean; idle: boolean }) {
  const [tried, remember] = useStoredFlag("globe-turn", false);
  useLayoutEffect(() => {
    if (manual && !tried) remember(true);
  }, [manual, tried, remember]);
  if (tried || manual || !idle) return null;
  return (
    <span className="turnHint">
      <LineIcon path="M2 12h20M6 8l-4 4 4 4M18 8l4 4-4 4" />
      Drag to spin
    </span>
  );
}

export type LinkState = { origin: { current: string }; blocked: boolean };
export function QuickLinks({
  go,
  city,
  origin,
  blocked,
}: LinkState & { go: (view: View) => void; city: string }) {
  useLayoutEffect(() => {
    if (!origin.current || blocked) return;
    document.getElementById(origin.current)?.focus();
    origin.current = "";
  }, [origin, blocked]);
  function link(id: string, label: string, path: string, view: View) {
    return (
      <button
        type="button"
        id={id}
        onClick={() => {
          origin.current = id;
          reportAnalytics({ name: "shortcut_opened" });
          go(view);
        }}
      >
        <LineIcon path={path} />
        {label}
      </button>
    );
  }
  return (
    <nav className="portals" aria-label="Explore more" aria-hidden={blocked || undefined}>
      {link(
        "quick-earth",
        "My Earth",
        "M12 22C9 19 4 14 4 10a8 8 0 0 1 16 0c0 4-5 9-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
        "earth",
      )}
      {link("quick-night", "Seven nights", "M20 14A9 9 0 0 1 10 4a9 9 0 1 0 10 10ZM17 3v6m-3-3h6", {
        page: "tonight",
        city,
      })}
      {link("quick-time", "Time machine", "M3 4v5h5M3 9a9 9 0 1 1 1 9M12 7v6l3 2", { page: "archive" })}
    </nav>
  );
}
