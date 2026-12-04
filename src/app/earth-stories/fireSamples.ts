export interface FireSample {
  lon: number;
  lat: number;
  power: number;
}

// Keep the strongest real detection in each displayed neighborhood. The full pass
// remains on the globe. Spacing is only for target legibility, never an area estimate.
export function fireSamples(rows: readonly number[][]): FireSample[] {
  const chosen: FireSample[] = [];
  for (const row of [...rows].sort((a, b) => b[3]! - a[3]!)) {
    const [, lon, lat, power] = row;
    if (lon === undefined || lat === undefined || power === undefined || !Number.isFinite(power)) continue;
    if (chosen.some((s) => Math.hypot((s.lon - lon) * Math.cos((lat * Math.PI) / 180), s.lat - lat) < 0.24))
      continue;
    chosen.push({ lon, lat, power });
    if (chosen.length === 3) break;
  }
  return chosen;
}

export const heatColour = (mw: number) => (mw < 10 ? 0xc87855 : mw < 50 ? 0xffb971 : 0xffe4af);
