import type { TimelineProps } from "./Timeline";

export function TimeNotes({
  reaches,
  notes,
  children,
}: Pick<TimelineProps, "reaches" | "notes" | "children">) {
  return (
    <div className="time-notes">
      {/* How far back each feed reaches, against the axis above it. See ARCHITECTURE.md#srcapptimenotestsx. */}
      {/* Folded: provenance, not a control. Opened, still tight to the axis it measures. */}
      {reaches.length > 0 ? (
        <details className="mt-1">
          <summary className="disclose text-[11px] text-faint hover:text-dim">Coverage by source</summary>
          {/* Tight to the axis, because these measure it. At 8 to 10px apart the axis, the two coverage
              rules and the transport read as four peers, when they are one scale, two annotations and a
              control. */}
          <div className="mt-1">
            {reaches.map((r) => (
              <div key={r.id} className="flex items-center gap-2">
                <span className="w-[34px] shrink-0 font-mono text-[10.5px] text-faint">{r.label}</span>
                {/*
                A rule, not a track, because this one cannot be dragged. The two readouts were the heavier
                pair - 3px on a filled `raised` track against the transport's 2px hairline - so they looked
                more like controls than the control did. Weight now says what is touchable.
              */}
                <span className="relative h-px min-w-0 flex-1 bg-hairline">
                  <span
                    className="absolute inset-y-0 right-0 bg-dim"
                    style={{ width: `${Math.max(r.fraction > 0 ? 1 : 0, r.fraction * 100)}%` }}
                  />
                </span>
                <span className="w-[72px] shrink-0 text-right font-mono text-[10.5px] text-faint tabular-nums">
                  {r.words}
                </span>
              </div>
            ))}
            {notes.map((note) => (
              <p key={note} className="mt-2 text-[11px] leading-relaxed text-faint">
                {note}
              </p>
            ))}
          </div>
        </details>
      ) : null}

      {children}
    </div>
  );
}
