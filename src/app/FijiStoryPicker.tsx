import { useRef } from "react";

export const fijiPickerTrigger = "fiji-story-picker";

export type FijiStory = "pacific" | "float" | "seafloor";

const stories = [
  { id: "fiji", title: "Beneath Fiji", detail: "Two deep earthquakes" },
  { id: "pacific", title: "Through the Pacific", detail: "Descend at Station ALOHA" },
  { id: "float", title: "Float Dive", detail: "Follow a drifting instrument" },
  { id: "seafloor", title: "Seafloor Flight", detail: "Cross the Mariana Trench" },
] as const;

export function FijiStoryPicker({
  onChoose,
  unavailable,
}: {
  onChoose: (story: FijiStory, opener: HTMLButtonElement) => void;
  unavailable: string | null;
}) {
  const opener = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  function close() {
    panel.current?.hidePopover();
    opener.current?.focus({ preventScroll: true });
  }
  return (
    <>
      <button
        ref={opener}
        className="fiji-stories-toggle"
        id={fijiPickerTrigger}
        type="button"
        {...{ popovertarget: "fiji-stories" }}
      >
        Below the Surface
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      <section
        ref={panel}
        id="fiji-stories"
        className="fiji-stories"
        {...{ popover: "auto" }}
        aria-label="Below the Surface stories"
        data-descent-reading=""
      >
        <header>
          <h3>Below the Surface</h3>
          <button type="button" onClick={close} aria-label="Close story picker">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="m4 4 8 8m0-8-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </header>
        <ul>
          {stories.map(({ id, title, detail }) => (
            <li key={id}>
              {id === "fiji" ? (
                <div className="fiji-stories-row" aria-current="true">
                  <span>
                    <strong>{title}</strong>
                    <small>{detail}</small>
                  </span>
                  <span className="fiji-stories-current">Current</span>
                </div>
              ) : (
                <button
                  className="fiji-stories-row"
                  type="button"
                  disabled={!!unavailable}
                  onClick={() => {
                    close();
                    if (opener.current) onChoose(id, opener.current);
                  }}
                >
                  <span>
                    <strong>{title}</strong>
                    <small>{unavailable ?? detail}</small>
                  </span>
                  <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
                    <path d="M4 10h11m-4-4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
