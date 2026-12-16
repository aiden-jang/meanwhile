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
  // Keep more of the globe above the controls on tall phones, leaving room for the first story.
  const extra =
    height >= 600 ? Math.min(162, Math.round(height * 0.185), Math.max(0, height - footer - half - 320)) : 0;
  const balanced = Math.min(compact, half + extra);
  // The grip straddles the sheet edge. Keep its entire 44px target below the header.
  const full = Math.min(expanded, Math.ceil(header) + 22);
  const previewOffset = height >= 600 ? 68 : 100;
  const preview = Math.max(balanced, Math.min(balanced + previewOffset, compact - 56));
  return { full, expanded, balanced, compact, preview, reports: half };
}

export function nearestStop(value: number, stops: readonly number[]) {
  return stops.reduce((a, b) => (Math.abs(a - value) < Math.abs(b - value) ? a : b));
}
