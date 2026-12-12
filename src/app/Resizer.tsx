import { useEffect, useRef } from "react";
import { nearestStop } from "./sheetLayout";

/* A draggable edge, horizontal or vertical. See ARCHITECTURE.md#srcappresizertsx. */

export interface ResizerProps {
  axis: "x" | "y";
  label: string;
  value: number;
  min: number;
  max: number;
  /** Turns a pointer position into a new value, since only the caller knows what it is measuring. */
  measure: (event: PointerEvent) => number;
  onChange: (value: number) => void;
  /** Draws a short bar across the middle instead of a hairline. For a handle nobody can hover: on a phone
   * the hairline only appears on reach, and a touch never reaches. */
  grip?: boolean;
  snap?: { stops: readonly number[]; preview: (value: number | null) => void };
  onTap?: () => void;
  valueText?: string;
  caption?: string;
  className?: string;
  style?: React.CSSProperties;
}

export function Resizer({
  axis,
  label,
  value,
  min,
  max,
  measure,
  onChange,
  grip = false,
  snap,
  onTap,
  valueText,
  caption,
  className,
  style,
}: ResizerProps): JSX.Element {
  const dragging = useRef<{ id: number; origin: number; start: number } | null>(null);
  const lastValue = useRef<number | null>(null);
  const latest = useRef({ measure, onChange, snap, onTap });
  latest.current = { measure, onChange, snap, onTap };

  useEffect(() => {
    let frame: number | undefined;
    const onMove = (e: PointerEvent): void => {
      const pointer = dragging.current;
      if (!pointer || e.pointerId !== pointer.id) return;
      e.preventDefault();
      const { measure: m, onChange: change, snap: snapping } = latest.current;
      const position = m(e);
      const delta = position - pointer.origin;
      if (lastValue.current === null && latest.current.onTap && Math.abs(delta) < 4) return;
      if (!snapping) {
        lastValue.current = Math.max(min, Math.min(max, position));
        change(lastValue.current);
        return;
      }
      // Follow the initial grab offset. Only the final stop belongs in persistent preferences.
      lastValue.current = Math.max(snapping.stops[0]!, Math.min(max, pointer.start + delta));
      if (frame === undefined)
        frame = requestAnimationFrame(() => {
          frame = undefined;
          latest.current.snap?.preview(lastValue.current);
        });
    };
    const onUp = (event?: Event): void => {
      const pointer = dragging.current;
      if (!pointer || (event instanceof PointerEvent && event.pointerId !== pointer.id)) return;
      dragging.current = null;
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
      const { snap: snapping, onTap: tap, onChange: change } = latest.current;
      if (snapping && lastValue.current !== null) {
        snapping.preview(null);
        if (event?.type === "pointerup") change(nearestStop(lastValue.current, snapping.stops));
      } else if (lastValue.current === null && event?.type === "pointerup") tap?.();
      lastValue.current = null;
      document.body.style.cursor = "";
      // Text selection is off during a drag, because dragging across a list of place names otherwise
      // highlights all of them and the drag ends with half the rail selected.
      document.body.style.userSelect = "";
    };
    // On window, not on the handle: a pointer moving faster than the layout updates leaves a 4px
    // handle behind, and the drag would stop the moment the cursor overtook it.
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("blur", onUp);
    return () => {
      onUp();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", onUp);
    };
  }, [min, max]);

  const horizontal = axis === "y";
  const [less, more] = horizontal ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];

  return (
    <div
      role="separator"
      aria-label={label}
      // The orientation of the separator, not of the drag: a splitter you move up and down is a
      // horizontal line. Naming it after the gesture is the reading that feels right and is wrong.
      aria-orientation={horizontal ? "horizontal" : "vertical"}
      aria-valuenow={Math.round(value)}
      aria-valuemin={Math.min(value, min)}
      aria-valuemax={max}
      aria-valuetext={valueText}
      title={valueText}
      tabIndex={0}
      onPointerDown={(e) => {
        if (e.button !== 0 || !e.isPrimary || dragging.current) return;
        e.preventDefault();
        dragging.current = { id: e.pointerId, origin: measure(e.nativeEvent), start: value };
        if (snap && e.isTrusted) e.currentTarget.setPointerCapture?.(e.pointerId);
        lastValue.current = null;
        document.body.style.cursor = horizontal ? "row-resize" : "col-resize";
        document.body.style.userSelect = "none";
      }}
      onKeyDown={(e) => {
        if (onTap && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onTap();
          return;
        }
        if (e.key === "Home" || e.key === "End") {
          e.preventDefault();
          onChange(e.key === "Home" ? min : max);
          return;
        }
        const step = e.shiftKey ? 48 : 16;
        if (e.key === less) onChange(Math.max(min, value - step));
        else if (e.key === more) onChange(Math.min(max, value + step));
        else return;
        e.preventDefault();
      }}
      // Wider than it looks: a 1px line is the correct visual weight and an unusable target, so the
      // hit area straddles the border and only the border is painted.
      className={`group z-[2] ${grip ? "sheet-grip" : ""} ${horizontal ? "h-3 cursor-row-resize" : "w-3 cursor-col-resize"} ${className ?? ""}`}
      style={style}
    >
      {/* Barely there until reached for. A permanent rule through the interface is the seam the
          floating layout exists to remove, and an invisible handle is one nobody finds. */}
      <span
        className={`pointer-events-none absolute bg-hairline/40 transition-colors duration-150 group-hover:bg-dim group-focus-visible:bg-ink ${
          horizontal ? "inset-x-0 top-[6px] h-px" : "inset-y-0 left-[6px] w-px"
        }`}
      />
      {caption && (
        <span className="resizer-visible-label" aria-hidden="true">
          {caption}
        </span>
      )}
      {/* The bar, where hovering is not a thing that happens. Short and centred, which is what a sheet
          edge looks like everywhere else, so it reads as a handle without a label saying so. */}
      {grip ? (
        <span
          className={`pointer-events-none absolute rounded-full bg-dim ${
            horizontal
              ? "top-[4px] left-1/2 h-[4px] w-9 -translate-x-1/2"
              : "top-1/2 left-[4px] h-9 w-[4px] -translate-y-1/2"
          }`}
        />
      ) : null}
    </div>
  );
}
