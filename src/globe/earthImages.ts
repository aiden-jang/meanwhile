export function earthImages(phone = matchMedia("(max-width: 760px)").matches) {
  return {
    terrain: phone ? "/earth/terrain-small.webp" : "/earth/terrain.webp",
    lights: phone ? "/earth/lights-small.webp" : "/earth/lights.webp",
  };
}

export function preloadEarthImages() {
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
  const links = Object.values(earthImages()).map((href) => {
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    // Match Three's anonymous image requests so the renderer can reuse the response.
    link.crossOrigin = "anonymous";
    link.href = href;
    document.head.append(link);
    return link;
  });
  return () => links.forEach((link) => link.remove());
}
