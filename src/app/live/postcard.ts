import { loadStars } from "../../geo/stars";
import type { Evening, SkyReading } from "./evening";
import type { Capture } from "./MomentActions";

export type SkyCard = { night: Evening; when: number; reading: SkyReading };
export type Card = {
  title: string;
  stamp: string;
  caption: string;
  source: string;
  url: string;
  sky?: SkyCard;
  capture?: Capture;
};
function globeFrame(capture: Capture) {
  const source = capture.current?.();
  if (!source?.width || !source.height) throw new Error("No frame");
  const bleed = Number(getComputedStyle(source).getPropertyValue("--landing-sky-bleed")) / 100 || 0;
  const size = Math.min(source.width * (1 - bleed), source.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1080;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("No canvas");
  c.drawImage(
    source,
    ((1 + bleed) * source.width - size) / 2,
    (source.height - size) / 2,
    size,
    size,
    0,
    0,
    1080,
    1080,
  );
  return canvas;
}
export async function picture(card: Card) {
  if (card.capture) return globeFrame(card.capture);
  const sky = card.sky!;
  const [{ paintSky }, stars] = await Promise.all([import("./paintSky"), loadStars()]);
  const canvas = document.createElement("canvas");
  paintSky(canvas, sky.night.city, sky.when, sky.reading, stars, [], { width: 540, height: 960, ratio: 2 });
  return canvas;
}
export function paintCard(canvas: HTMLCanvasElement, art: HTMLCanvasElement, card: Card, progress = 0) {
  const c = canvas.getContext("2d");
  if (!c) throw new Error("Canvas unavailable");
  const h = canvas.height,
    square = h === 1080;
  c.fillStyle = "#06111d";
  c.fillRect(0, 0, 1080, h);
  const w = 1080 * (1 + 0.1 * progress);
  c.drawImage(
    art,
    (1080 - w) / 2,
    (card.sky ? (square ? -300 : 0) : square ? -130 : 100) - progress * 45,
    w,
    (w * art.height) / art.width,
  );
  const gradient = c.createLinearGradient(0, h - (square ? 570 : 1100), 0, h - (square ? 70 : 310));
  gradient.addColorStop(0, "#06111d00");
  gradient.addColorStop(0.6, "#06111df2");
  gradient.addColorStop(1, "#06111d");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 1080, h);
  const line = (text: string, font: string, y: number, color = "#fbf6ed") => {
    c.fillStyle = color;
    c.font = font;
    c.fillText(text, 72, square ? y : y - 245, square ? 936 : 820);
  };
  line("meanwhile.", '600 54px "Geist Variable", sans-serif', square ? 98 : 490);
  line(card.stamp, '35px "Geist Mono Variable", monospace', h - (square ? 335 : 490), "#ffbe96");
  line(
    card.title + ".",
    "400 " + (square ? 123 : 168) + 'px "Instrument Serif", serif',
    h - (square ? 198 : 280),
  );
  line(card.caption, '500 48px "Geist Variable", sans-serif', h - (square ? 117 : 170));
  line(card.source, '34px "Geist Mono Variable", monospace', h - (square ? 46 : 83), "#ffbe96");
}
