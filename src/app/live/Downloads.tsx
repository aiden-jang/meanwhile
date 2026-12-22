import { useEffect, useState } from "react";
import { downloads, updateDownload, type Download } from "./offlineReadings";
export function Downloads({ items }: { items: Download[] }) {
  const [saved, change] = useState(downloads);
  const [online, connect] = useState(navigator.onLine);
  const [message, say] = useState("");
  const [pending, wait] = useState(false);
  const [view, select] = useState<Download | null>(null);
  useEffect(() => {
    const sync = () => {
      connect(navigator.onLine);
      change(downloads());
    };
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const kept = saved.find((d) => d.id === view?.id);
  async function toggle(d: Download) {
    wait(true);
    say("");
    try {
      change(await updateDownload(d, !!kept));
      if (kept) {
        say("Download removed.");
        select(null);
      }
    } catch (err) {
      say(
        err instanceof Error && /^(Downloads are|Storage unavailable|Offline access)/.test(err.message)
          ? err.message
          : "Couldn’t prepare the offline reader. Check your connection and browser storage, then retry.",
      );
    } finally {
      wait(false);
    }
  }
  const candidates = [...saved, ...items.filter((item) => !saved.some((s) => s.id === item.id))];
  if (!candidates.length) return null;
  return (
    <div className="offline-reader">
      <small>
        {online ? "Online" : "Offline · Live updates paused"} · {saved.length} of {candidates.length}{" "}
        downloaded
      </small>
      {saved.length > 0 && (
        <a href="/offline/" target="_blank" rel="noopener noreferrer">
          Open offline reader ↗
        </a>
      )}
      <details open={!online || undefined}>
        <summary>Manage downloads</summary>
        <p>
          Bookmark the offline reader to reopen these summaries without a connection. Removing a bookmark
          leaves its download here.
        </p>
        {view ? (
          <>
            <button
              className="live-kicker"
              onClick={() => {
                select(null);
                say("");
              }}
            >
              ← Back to downloads
            </button>
            <h3>{view.title}</h3>
            <small>{(kept ?? view).source}</small>
            <p>
              {kept || online
                ? (kept ?? view).body
                : "Connect to download this summary. Your bookmark is still saved."}
            </p>
            <button
              className="live-take"
              disabled={pending || (!online && !kept)}
              onClick={() => void toggle(view)}
            >
              {pending ? "Working…" : kept ? "Remove download" : "Download reading ↓"}
            </button>
          </>
        ) : (
          candidates.map((item) => (
            <button
              key={item.id}
              className="live-line"
              onClick={() => {
                select(item);
                say("");
              }}
            >
              {item.title}
              <em>{saved.includes(item) ? "✓ Offline" : "↓ Download"}</em>
            </button>
          ))
        )}
        <p role="status">{message || (kept && "Available in the offline reader.")}</p>
      </details>
    </div>
  );
}
