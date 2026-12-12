// Reserve the fixed footer without collapsing the globe to zero on short screens.
export function sheetStops(height: number, reserved = 0): [number, number, number] {
  const base = [
    Math.round(Math.max(height * 0.2, Math.min(180, height * 0.6))),
    Math.round(Math.max(height * 0.43, Math.min(280, height * 0.72))),
    Math.round(height * 0.82),
  ];
  const first = Math.max(Math.min(150, height * 0.4), base[0]! - reserved);
  const last = Math.max(first, base[2]! - reserved);
  return [
    Math.round(first),
    Math.round(Math.min(last, Math.max(first, base[1]! - reserved))),
    Math.round(last),
  ];
}

export function sheetSizes(height: number, footer: number, header: number) {
  const [expanded, half, compact] = sheetStops(height, footer);
  const balanced = Math.min(compact, half + (height >= 600 ? 32 : 0));
  // The grip straddles the sheet edge. Keep its entire 44px target below the header.
  const full = Math.min(expanded, Math.ceil(header) + 22);
  const preview = Math.min(compact, Math.max(balanced, Math.min(half + 100, compact - 56)));
  return { full, expanded, balanced, compact, preview };
}

export function nearestStop(value: number, stops: readonly number[]) {
  return stops.reduce((a, b) => (Math.abs(a - value) < Math.abs(b - value) ? a : b));
}
