export function earthImages(phone = matchMedia("(max-width: 760px)").matches) {
  return {
    terrain: phone ? "/earth/terrain-small.webp" : "/earth/terrain.webp",
    lights: phone ? "/earth/lights-small.webp" : "/earth/lights.webp",
  };
}

const pending = new Map<string, HTMLImageElement>();

export function preloadEarthImages() {
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
  const images = Object.values(earthImages()).map((url) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = url;
    pending.set(url, image);
    return { url, image };
  });
  return () => {
    for (const { url, image } of images) {
      if (pending.get(url) === image) pending.delete(url);
    }
  };
}

// Three's loader fires on a later task even for a cached image. Reuse complete pixels on frame one.
export function takeEarthImage(url: string) {
  const image = pending.get(url);
  pending.delete(url);
  return image?.complete && image.naturalWidth ? image : undefined;
}
