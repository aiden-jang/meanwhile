import { createContext, useContext } from "react";
import { keptPath, type Kept } from "./kept";
import type { LiveShelf } from "../useLiveShelf";

export const ViewShelf = createContext<LiveShelf | null>(null);
export function SaveView({ view, pause, label }: { view: Kept; pause?: () => void; label: string }) {
  const shelf = useContext(ViewShelf)!;
  const path = keptPath(view);
  const saved = shelf.items.some((i) => i.path === path);
  return (
    <>
      <button
        className="saveView"
        aria-pressed={saved}
        aria-label={saved ? "Remove " + label : "Save " + label}
        onClick={() => {
          pause?.();
          if (saved) void shelf.remove(path);
          else void shelf.save(path);
        }}
      >
        {saved ? "✓ Saved" : "＋ Save"}
      </button>
      {shelf.notice && (
        <span className="viewNotice" role="status">
          {shelf.notice}
        </span>
      )}
    </>
  );
}
