const width = 1200,
  height = 630,
  stride = width + 1;
const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
  let c = i;
  for (let n = 0; n < 8; n++) c = (c & 1 ? 0xedb88320 : 0) ^ (c >>> 1);
  return c;
});
function chunk(name: string, data: Uint8Array) {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out.set(new TextEncoder().encode(name), 4);
  out.set(data, 8);
  let crc = -1;
  for (let i = 4; i < out.length - 4; i++) crc = crcTable[(crc ^ out[i]) & 255] ^ (crc >>> 8);
  view.setUint32(out.length - 4, crc ^ -1);
  return out;
}
export function canvas() {
  const pixels = new Uint8Array(stride * height);
  const colors = new Uint8Array(256 * 3);
  function line(x: number, y: number, len: number, c: number) {
    if (y < 0 || y >= height || len <= 0) return;
    const start = y * stride + 1;
    pixels.fill(c, start + Math.max(0, x), start + Math.min(width, x + len));
  }
  function color(i: number, r: number, g: number, b: number) {
    colors.set([r, g, b], 3 * i);
  }
  async function png() {
    const header = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 8, 3, 0, 0, 0]);
    const info = new DataView(header.buffer);
    info.setUint32(0, width);
    info.setUint32(4, height);
    const stream = new Response(pixels).body!.pipeThrough(new CompressionStream("deflate"));
    const data = new Uint8Array(await new Response(stream).arrayBuffer());
    return new Blob(
      [
        new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
        chunk("IHDR", header),
        chunk("PLTE", colors),
        chunk("IDAT", data),
        chunk("IEND", new Uint8Array()),
      ],
      { type: "image/png" },
    );
  }
  return { line, color, png, pixels, stride };
}
