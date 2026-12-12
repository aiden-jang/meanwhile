import { useEffect, useId, useRef, type ReactNode } from "react";

export function TimelineDock({
  children,
  onOpenChange,
}: {
  children: ReactNode;
  onOpenChange: (open: boolean) => void;
}) {
  const id = useId();
  const dock = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const close = () => {
    dock.current?.hidePopover();
    launcher.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    const panel = dock.current;
    if (!panel) return;
    const update = () => onOpenChange(panel.matches(":popover-open"));
    panel.addEventListener("toggle", update);
    return () => panel.removeEventListener("toggle", update);
  }, [onOpenChange]);
  return (
    <>
      <button type="button" ref={launcher} {...{ popovertarget: id }} className="time-launch">
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        >
          <path d="M2 12v-4m4 8V4m4 9V7m4 11V2m4 10V8" />
        </svg>
        Timeline
      </button>
      <div
        ref={dock}
        id={id}
        {...{ popover: "auto" }}
        role="region"
        aria-label="Earthquake timeline"
        className="time-dock"
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          close();
        }}
      >
        <div className="time-dock-bar">
          <strong>Earthquake timeline</strong>
          <button
            type="button"
            aria-label="Open archive calendar"
            onClick={() => {
              const field = document.getElementById("archive-day");
              if (!field) return;
              dock.current?.hidePopover();
              field.scrollIntoView({ block: "center" });
              field.focus({ preventScroll: true });
            }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <rect x="2.5" y="4" width="15" height="13.5" rx="2.5" />
              <path d="M6 2v4m8-4v4M3 8h14M6 12h1m3 0h1" />
            </svg>
            <span>Archive</span>
          </button>
          <button type="button" aria-label="Close timeline" onClick={close}>
            <svg
              width="18"
              height="18"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="m5 5 10 10m0-10L5 15" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </>
  );
}
