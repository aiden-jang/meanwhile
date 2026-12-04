// This shared mask removes only the source's connected ocean surround. Every land pixel
// retains the same registration and intensity across the four NASA observations.
export function nightSurfaces(images: readonly HTMLImageElement[], mask: HTMLImageElement) {
  const { naturalWidth: w, naturalHeight: h } = mask;
  return images.map((image) => {
    const surface = document.createElement("canvas");
    surface.width = w;
    surface.height = h;
    const context = surface.getContext("2d")!;
    context.drawImage(image, 0, 0);
    context.globalCompositeOperation = "destination-in";
    context.drawImage(mask, 0, 0);
    return surface;
  });
}
