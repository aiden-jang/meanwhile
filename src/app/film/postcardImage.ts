export const postcardFormats = ["3:2", "1:1", "4:5"] as const;
type Format = (typeof postcardFormats)[number];

const wordmark = '520 37px "Geist Variable", sans-serif';
const title = '112px "Instrument Serif", Georgia, serif';
const caption = '28px "Geist Mono Variable", monospace';
const location = "TROMSØ     /     NORWAY      ·      ILLUSTRATION";

export async function loadPostcard(url: string): Promise<HTMLImageElement> {
  const art = new Image();
  art.src = url;
  await Promise.all([
    art.decode(),
    Promise.allSettled([
      document.fonts.load(wordmark, "meanwhile."),
      document.fonts.load(title, "The northern lights"),
      document.fonts.load(caption, location),
    ]),
  ]);
  return art;
}

export async function makePostcard(
  canvas: HTMLCanvasElement,
  art: HTMLImageElement,
  format: Format,
): Promise<File> {
  const width = (canvas.width = format === "4:5" ? 1200 : 1500);
  const height = (canvas.height = format === "3:2" ? 1000 : 1500);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable.");
  // The northern lights occupy the upper-left quarter. Leave a gutter at the tile seams.
  const tileWidth = art.naturalWidth * 0.493;
  const tileHeight = art.naturalHeight * 0.493;
  const scale = Math.max(width / tileWidth, height / tileHeight);
  const w = width / scale;
  const h = height / scale;
  ctx.drawImage(art, (tileWidth - w) / 2, (tileHeight - h) / 2, w, h, 0, 0, width, height);
  const fade = ctx.createLinearGradient(0, height * 0.52, 0, height);
  fade.addColorStop(0, "#01071200");
  fade.addColorStop(1, "#010712ed");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "white";
  ctx.font = wordmark;
  ctx.fillText("meanwhile.", 62, 88);
  ctx.font = title;
  ctx.fillText("The northern lights", 62, height - 133, width - 124);
  ctx.fillStyle = "#beffe7";
  ctx.font = caption;
  ctx.fillText(location, 68, height - 66, width - 136);
  return new Promise<File>((resolve, reject) =>
    canvas.toBlob(
      (blob) => {
        if (!blob?.size) return reject(new Error("Could not encode postcard."));
        const extension = blob.type === "image/jpeg" ? "jpg" : "png";
        resolve(new File([blob], `Meanwhile-Tromso.${extension}`, { type: blob.type }));
      },
      "image/jpeg",
      0.95,
    ),
  );
}
