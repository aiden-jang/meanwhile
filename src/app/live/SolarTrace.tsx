import { useMemo } from "react";
import { sunElevation } from "../../geo/sun";
import type { SkyCity } from "../../geo/tonight";

export function SolarTrace({ city, now }: { city: SkyCity; now: number }) {
  const { lat, lon } = city;
  const minute = Math.floor(now / 60000);
  const heights = useMemo(
    () =>
      Array.from({ length: 49 }, (_, i) => {
        const at = (minute + (i - 24) * 30) * 60000;
        return 30 - sunElevation(lon, lat, at) * 0.28;
      }),
    [lat, lon, minute],
  );
  const path = heights.map((y, i) => i * 2.5 + "," + y.toFixed(2)).join(" ");
  return (
    <svg className="solar-trace" viewBox="0 0 120 60" fill="none" aria-hidden="true">
      <title>Sun elevation over 24 hours, centered on the current minute</title>
      <path d="M0 30H120M1 27v6M30 28v4M60 4v52M90 28v4M119 27v6" stroke="currentColor" opacity=".35" />
      <polyline points={path} stroke="currentColor" strokeWidth="1.5" />
      <circle cx="60" cy={heights[24]} r="4.5" fill="var(--peach)" stroke="#090e14" strokeWidth="1.5" />
    </svg>
  );
}
