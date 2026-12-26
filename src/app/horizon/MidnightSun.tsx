import { Panorama } from "./Panorama";
import type { Horizon, HorizonProps } from "./horizon";
import { midnightDates, midnightSite, midnightReading, midnightPosition, createMidnight } from "./midnight";

const sun: Horizon = {
  id: "midnight",
  views: midnightDates.map((date) => ({ ...date, ...midnightSite, place: "Tromsø, Norway" })),
  group: "Solar midnight",
  compare: "Trace Sun",
  compareOff: "Hide path",
  duration: 32000,
  still: 0.5,
  read(index, p) {
    const { altitude, azimuth } = midnightReading(index, p);
    const lowest = Math.abs(p - 0.5) < 0.055;
    const atSolstice = index === 0;
    const caption = atSolstice
      ? p < 0.26
        ? "Watch the Sun sink toward the north."
        : lowest
          ? "Solar midnight. The Sun still clears the horizon."
          : p < 0.5
            ? "The reflection slides along the fjord."
            : p < 0.76
              ? "Already climbing, without a sunset."
              : "Eight hours of light, all the way through the night."
      : altitude < 0
        ? lowest
          ? "At solar midnight the Sun is below the horizon."
          : p < 0.5
            ? "The Sun has dipped below the horizon."
            : "Daylight is on its way back."
        : p < 0.5
          ? "On this night the Sun will set."
          : "The Sun has risen again.";
    return {
      caption,
      label: (altitude > 0 ? "+" : "") + altitude.toFixed(1) + "°",
      detail: (Math.round(azimuth) % 360) + "° bearing",
    };
  },
  async create() {
    const scene = createMidnight();
    let samples: ReturnType<typeof midnightPosition>[] = [];
    let key = "";
    return {
      draw(ctx, w, h, i, p, trace) {
        const point = scene.draw(ctx, w, h, i, p);
        if (trace) {
          const size = w + "/" + h + "/" + i;
          if (key !== size) {
            samples = Array.from({ length: 145 }, (_, j) => midnightPosition(w, h, i, j / 144));
            key = size;
          }
          ctx.save();
          ctx.lineWidth = 1.25;
          ctx.strokeStyle = "rgba(255,245,208,.83)";
          ctx.shadowColor = "#352435";
          ctx.shadowBlur = 3;
          ctx.setLineDash([2, 5]);
          ctx.beginPath();
          for (let j = 0; j <= 144; j++) {
            const pos = samples[j]!;
            if (j === 0) ctx.moveTo(pos.x, pos.y);
            else ctx.lineTo(pos.x, pos.y);
          }
          ctx.stroke();
          for (let j = 0; j <= 8; j++) {
            const pos = samples[j * 18]!;
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, j === 4 ? 3.5 : 2, 0, 2 * Math.PI);
            ctx.fillStyle = "#fff5de";
            ctx.fill();
          }
          ctx.restore();
        }
        return point;
      },
      dispose: () => scene.dispose(),
    };
  },
};

export default function MidnightSun(props: HorizonProps) {
  return <Panorama {...props} story={sun} />;
}
