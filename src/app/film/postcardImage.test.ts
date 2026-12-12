import { expect, it, vi } from "vitest";
import { makePostcard } from "./postcardImage";

const art = { naturalWidth: 1600, naturalHeight: 1600 } as HTMLImageElement;

function preview(blob: Blob | null) {
  const drawImage = vi.fn();
  const fillText = vi.fn();
  const ctx = {
    drawImage,
    fillText,
    createLinearGradient: () => ({ addColorStop: vi.fn() }),
    fillRect: vi.fn(),
  };
  const toBlob = vi.fn((callback: BlobCallback) => callback(blob));
  const canvas = { getContext: () => ctx, toBlob } as unknown as HTMLCanvasElement;
  return { canvas, drawImage, fillText, toBlob };
}

it.each([
  ["3:2", 1500, 1000],
  ["1:1", 1500, 1500],
  ["4:5", 1200, 1500],
] as const)("exports the visible %s crop from the aurora tile", async (ratio, width, height) => {
  const blob = new Blob(["image"], { type: "image/jpeg" });
  const { canvas, drawImage, fillText, toBlob } = preview(blob);
  const file = await makePostcard(canvas, art, ratio);
  expect([canvas.width, canvas.height]).toEqual([width, height]);
  const [image, x, y, w, h, ...dest] = drawImage.mock.calls[0];
  expect(image).toBe(art);
  expect(x).toBeGreaterThanOrEqual(0);
  expect(y).toBeGreaterThanOrEqual(0);
  expect(x + w).toBeLessThan(art.naturalWidth / 2);
  expect(y + h).toBeLessThan(art.naturalHeight / 2);
  expect(w / h).toBeCloseTo(width / height);
  expect(dest).toEqual([0, 0, width, height]);
  expect(fillText.mock.calls[2][0]).toMatch(/TROMSØ.*ILLUSTRATION/);
  expect(toBlob).toHaveBeenCalledWith(expect.any(Function), blob.type, 0.95);
  expect(file.name).toBe("Meanwhile-Tromso.jpg");
  expect(file.type).toBe(blob.type);
  expect(file.size).toBe(blob.size);
});

it("leaves an empty canvas export unavailable for download", async () => {
  await expect(makePostcard(preview(null).canvas, art, "3:2")).rejects.toThrow("encode");
});
