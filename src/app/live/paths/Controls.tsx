import { Wordmark } from "../../Wordmark";
import { useRef, useLayoutEffect, type ReactNode } from "react";
import { skyCities } from "../../tonight/cities";
export const dateLabel = (t: number, zone = "UTC") =>
  new Date(t).toLocaleDateString("en-GB", { timeZone: zone, day: "numeric", month: "short" });
export const timeLabel = (t: number, zone: string) =>
  new Date(t).toLocaleTimeString("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" });
export function Top({
  home,
  label,
  action,
  children,
}: {
  home: () => void;
  label: string;
  action: () => void;
  children?: ReactNode;
}) {
  return (
    <header className="top">
      <Wordmark onHome={home} />
      <div>
        {children}
        {label && (
          <button className="edge" onClick={action}>
            {label}
          </button>
        )}
      </div>
    </header>
  );
}
export function Choice({
  value,
  onPick,
  except,
  label,
}: {
  value: string;
  onPick: (v: string) => void;
  except?: string;
  label: string;
}) {
  return (
    <label className="citychoice">
      {value}
      <svg width="20" height="14" viewBox="0 0 20 14">
        <path d="m2 3 8 8 8-8" stroke="currentColor" fill="none" strokeWidth="1.7" />
      </svg>
      <select aria-label={label} value={value} onChange={(e) => onPick(e.currentTarget.value)}>
        {skyCities
          .filter((c) => c.name !== except)
          .map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
      </select>
    </label>
  );
}
export function Paper({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className="paper"
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => e.target === ref.current && close()}
    >
      <button className="x" aria-label="Close" onClick={close}>
        ×
      </button>
      <small>meanwhile.</small>
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}
