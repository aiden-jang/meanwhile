import { skyline } from "../../elsewhere/city/skyline";
import { landscape, lightHour } from "./landscape";
import { byName, type Pair } from "./links";
import { editionDate, utc } from "../moment";
import { timeLabel } from "./Controls";

async function horizon(name: string, time: number) {
  const city = byName(name);
  const hour = lightHour(city, time);
  const node = document.createElement("canvas");
  if (name === "New York" || name === "Tokyo") {
    const drawing = skyline(name === "Tokyo" ? "tokyo" : "ny", hour, "postcard");
    const svg = drawing.replace('width="100%" height="100%"', 'width="1080" height="1080"');
    const image = new Image();
    image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    try {
      await image.decode();
      node.width = node.height = 1080;
      node.getContext("2d")!.drawImage(image, 0, 0);
      return node;
    } catch {
      // Embedded SVG images can be blocked by browser image policies.
    }
  }
  landscape(node, city, time, hour);
  return node;
}

export async function pairArt(pair: Pair) {
  const names = [pair.first, pair.second];
  const art = await Promise.all(names.map((name) => horizon(name, pair.at)));
  await document.fonts.ready;
  return (canvas: HTMLCanvasElement, progress = 0) => {
    const ctx = canvas.getContext("2d")!;
    const portrait = canvas.height > canvas.width;
    const wide = canvas.width > canvas.height;
    const width = wide ? canvas.width / 2 : canvas.width;
    const height = wide ? canvas.height : canvas.height / 2;
    const movement = Math.sin(progress * Math.PI) ** 2;
    ctx.fillStyle = "#071426";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    art.forEach((image, i) => {
      ctx.save();
      ctx.translate(wide ? i * width : 0, wide ? 0 : i * height);
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.clip();
      const size = Math.max(width, height) * (1 + 0.09 * movement);
      ctx.drawImage(image, (width - size) / 2, (height - size) * 0.58, size, size);
      const shade = ctx.createLinearGradient(0, 0, 0, height);
      shade.addColorStop(0, "#020b1eda");
      shade.addColorStop(0.55, "#07112c33");
      shade.addColorStop(1, "#040a17b8");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#fff7eb";
      const sizeText = width * (names[i].length > 10 ? 0.087 : 0.114);
      ctx.font = sizeText + 'px "Instrument Serif", serif';
      const y = height * (portrait ? 0.25 : 0.18) + sizeText;
      ctx.fillText(names[i], width * 0.065, y, width * (portrait ? 0.76 : 0.87));
      ctx.font = "500 " + width * 0.052 + 'px "Geist Variable", sans-serif';
      ctx.fillText(timeLabel(pair.at, byName(names[i]).zone), width * 0.065, y + width * 0.07);
      ctx.restore();
    });
    ctx.fillStyle = "#fff7eb";
    ctx.font = '600 32px "Geist Variable", sans-serif';
    ctx.fillText("meanwhile.", width * 0.065, portrait ? 214 : 51);
    ctx.font = '25px "Geist Mono Variable", monospace';
    ctx.textAlign = "right";
    ctx.fillText(
      editionDate(pair.at) + " · " + utc(pair.at),
      canvas.width - (portrait ? 180 : 41),
      canvas.height - (portrait ? 320 : 31),
    );
    ctx.textAlign = "left";
  };
}
