import { isArchivableDay, typedDay } from "./day";
import type { useArchive } from "./useArchive";
import "./archive-date.css";

const dayLabel = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const shortcuts = [1, 7, 30] as const;

export function ArchiveDatePicker({ state }: { state: ReturnType<typeof useArchive> }) {
  const { archiveDay, setArchiveDay, dayFault, archiveBusy, loadArchive, newestDay, loadedDay, earlyDay } =
    state;
  const valid = isArchivableDay(archiveDay, Date.now());
  const newest = Date.parse(newestDay);
  return (
    <div className="archive-picker">
      <div className="archive-picker-heading">
        <label htmlFor="archive-day">Open archive date</label>
        <span>UTC</span>
      </div>
      <div className="archive-date-line">
        <div className="archive-date-entry">
          <input
            id="archive-day"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            placeholder="YYYY-MM-DD"
            aria-invalid={dayFault ? true : undefined}
            aria-describedby="archive-day-hint"
            value={archiveDay}
            onChange={(e) => setArchiveDay(typedDay(e.target.value))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !archiveBusy && valid) {
                e.preventDefault();
                void loadArchive(archiveDay);
              }
            }}
          />
          <span className="archive-date-calendar">
            <svg
              width="18"
              height="18"
              viewBox="0 0 20 20"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            >
              <rect x="2.25" y="4" width="15.5" height="13.75" rx="2.75" />
              <path d="M2.5 8h15M6 2v4m8-4v4m-8 5.5h1m2.5 0h1m2.5 0h1m-8 3h1m2.5 0h1" />
            </svg>
            <input
              type="date"
              aria-label="Pick a day from a calendar"
              max={newestDay}
              value={valid ? archiveDay : ""}
              disabled={archiveBusy}
              onChange={(e) => {
                const picked = e.target.value;
                if (!picked) return;
                setArchiveDay(picked);
                if (isArchivableDay(picked, Date.now())) void loadArchive(picked);
              }}
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker?.();
                } catch {
                  // Embedded browsers can refuse showPicker. ISO entry remains available.
                }
              }}
            />
          </span>
        </div>
        <button type="button" disabled={archiveBusy || !valid} onClick={() => void loadArchive(archiveDay)}>
          {archiveBusy ? "Loading…" : "Open date"}
        </button>
      </div>
      <p id="archive-day-hint" aria-live="polite">
        {dayFault ??
          (earlyDay
            ? "Before about 1970 only the large ones were recorded anywhere. A quiet day back there may mean nobody was listening."
            : "Choose a completed UTC day.")}
      </p>
      <div className="archive-quick-days" role="group" aria-label="Recent UTC dates">
        {shortcuts.map((days) => {
          const at = newest - (days - 1) * 86_400_000;
          const iso = new Date(at).toISOString().slice(0, 10);
          const date = dayLabel.format(at);
          const label = days === 1 ? "Yesterday" : `${days} days ago`;
          return (
            <button
              key={days}
              type="button"
              aria-label={`${label}, ${date} ${iso.slice(0, 4)} UTC`}
              aria-current={loadedDay === iso ? "date" : undefined}
              disabled={archiveBusy}
              onClick={() => void loadArchive(iso)}
            >
              {label} <time dateTime={iso}>{date}</time>
            </button>
          );
        })}
      </div>
    </div>
  );
}
