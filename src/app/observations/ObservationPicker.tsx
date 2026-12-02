import type { ObservationOption } from "./types";

export function ObservationPicker({
  options,
  label,
  option,
  folded,
  select,
}: {
  options: readonly ObservationOption[];
  label: string;
  option: string;
  folded: boolean;
  select: (value: string) => void;
}) {
  const picker = (
    <label className="observation-picker">
      <span>{label}</span>
      <select value={option} onChange={(event) => select(event.currentTarget.value)}>
        {option.startsWith("pin:") && <option value={option}>Custom coordinates</option>}
        {options.map(({ id, label }) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
  return folded ? (
    <details className="smoke-focus">
      <summary>Other map locations</summary>
      {picker}
    </details>
  ) : (
    picker
  );
}
