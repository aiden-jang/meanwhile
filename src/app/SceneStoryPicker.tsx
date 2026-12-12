import { useRef } from "react";
import "./scene-story-picker.css";

export function SceneStoryPicker<T extends string>({
  label,
  buttonLabel,
  trigger,
  panelId,
  theme,
  stories,
  current,
  onChoose,
  onOpen,
  unavailable,
}: {
  label: string;
  buttonLabel?: string;
  trigger: string;
  panelId: string;
  theme: "depth" | "sky" | "earth";
  stories: readonly { id: T; title: string; detail: string; image?: string }[];
  current: T;
  onChoose: (id: T, opener: HTMLButtonElement) => void;
  onOpen?: () => void;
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
        className={theme === "sky" ? "scene-stories-toggle sky-story-opener" : "scene-stories-toggle"}
        id={trigger}
        type="button"
        {...{ popovertarget: panelId }}
        aria-label={buttonLabel}
        title={theme === "earth" ? buttonLabel : undefined}
        onClick={() => {
          if (!panel.current?.matches(":popover-open")) onOpen?.();
          opener.current?.focus({ preventScroll: true });
          const rect = opener.current?.getBoundingClientRect();
          if (theme === "depth" || !rect || !panel.current) return;
          panel.current.style.setProperty("--story-picker-top", `${rect.bottom + 6}px`);
          panel.current.style.setProperty("--story-picker-right", `${rect.right}px`);
        }}
      >
        {theme === "earth" ? (
          <>
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="2.5" y="6.5" width="19" height="14" rx="3" />
              <path d="M6.5 3.25h11M10.25 10.5l4.75 3-4.75 3z" />
            </svg>
            <span>{buttonLabel}</span>
          </>
        ) : (
          label
        )}
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      <section
        ref={panel}
        id={panelId}
        className="scene-stories"
        {...{ popover: "auto" }}
        aria-label={`${label} stories`}
        data-scene-story-picker=""
        data-descent-reading={theme === "depth" ? "" : undefined}
        data-theme={theme}
      >
        <header>
          <h3>{theme === "earth" ? buttonLabel : label}</h3>
          <button type="button" onClick={close} aria-label="Close story picker">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="m4 4 8 8m0-8-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </header>
        <ul>
          {stories.map(({ id, title, detail, image }) => (
            <li key={id}>
              {id === current ? (
                <div className="scene-stories-row" aria-current="true">
                  <span>
                    <strong>{title}</strong>
                    <small>{detail}</small>
                  </span>
                  <span className="scene-stories-current">Current</span>
                </div>
              ) : (
                <button
                  className="scene-stories-row"
                  type="button"
                  disabled={!!unavailable}
                  onClick={() => {
                    close();
                    if (opener.current) onChoose(id, opener.current);
                  }}
                >
                  {image && <img src={image} alt="" width="57" height="40" />}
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
