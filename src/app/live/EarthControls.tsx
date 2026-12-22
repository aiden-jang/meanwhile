import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { LiveProps } from "./LiveLanding";
import { useLiveTour } from "./useLiveTour";
export function EarthPin({
  live,
  aim,
  still = false,
  at,
  label,
  open,
}: {
  live: LiveProps;
  still?: boolean;
  aim: { lat: number; lon: number };
  at: number;
  label: string;
  open: () => void;
}) {
  const { setDisplayTime } = live;
  const { pin, manual, go } = useLiveTour(
    live.app.world,
    live.moment,
    live.hold,
    live.release,
    0,
    aim,
    still,
  );
  useLayoutEffect(() => {
    setDisplayTime(at);
  }, [at, setDisplayTime]);
  useLayoutEffect(() => () => setDisplayTime(null), [setDisplayTime]);
  return (
    <>
      <button ref={pin} hidden className="live-pin" onClick={open}>
        <i />
        <span>{label}</span>
      </button>
      {manual && (
        <button className="live-return" onClick={() => go(0)}>
          Return to place
        </button>
      )}
    </>
  );
}
export function Sheet({
  title,
  close,
  children,
  studio = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  studio?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={studio ? "moment-panel" : "live-drawer"}
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div>
        <button className="live-close" aria-label="Close" onClick={close}>
          ×
        </button>
        {children}
      </div>
    </dialog>
  );
}
