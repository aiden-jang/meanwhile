import type { OpeningEntry } from "./useOpening";
import { shelfPath, type LiveShelf } from "./useLiveShelf";

export function KeepLive({ shelf, entry, label }: { shelf: LiveShelf; entry: OpeningEntry; label: string }) {
  const path = shelfPath(entry);
  const kept = shelf.items.some((item) => item.path === path);
  return (
    <>
      <button
        type="button"
        aria-pressed={kept}
        onClick={() => void (kept ? shelf.remove(path) : shelf.save(path))}
      >
        {kept ? "✓ Saved" : label}
      </button>
      {shelf.notice && <span role="status">{shelf.notice}</span>}
    </>
  );
}
