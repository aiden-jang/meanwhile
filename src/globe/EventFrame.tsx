const corners =
  "M3 12 V9 Q3 3 9 3 H12 M24 3 H27 Q33 3 33 9 V12 M33 24 V27 Q33 33 27 33 H24 M12 33 H9 Q3 33 3 27 V24";

export function EventFrame() {
  return (
    <svg aria-hidden="true" className="event-frame" viewBox="0 0 36 36" fill="none" strokeLinecap="round">
      <path d={corners} vectorEffect="non-scaling-stroke" stroke="var(--color-void)" strokeWidth="3.8" />
      <path d={corners} vectorEffect="non-scaling-stroke" stroke="var(--color-ink)" strokeWidth="1.8" />
    </svg>
  );
}
