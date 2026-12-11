export function reportMapFrame(lon: number, lat: number, width: number, height: number, world: boolean) {
  const inset = 14;
  const scaleX = world
    ? Math.min((width - 2 * inset) / 360, (height - 2 * inset) / 180)
    : width / (width > 640 ? 66 : 41);
  const scaleY = world ? scaleX : scaleX / Math.max(0.3, Math.cos((lat * Math.PI) / 180));
  const centreLon = world ? 0 : lon;
  const latitudeLimit = Math.max(0, 90 - (height / 2 - inset) / scaleY);
  const centreLat = world ? 0 : Math.max(-latitudeLimit, Math.min(latitudeLimit, lat));
  const left = width / 2 - centreLon * scaleX;
  const top = height / 2 + centreLat * scaleY;
  return { left, top, scaleX, scaleY, markerX: left + lon * scaleX, markerY: top - lat * scaleY };
}

// Split at the date line so a short Pacific segment also fits the edges of the world view.
export function reportMapLine(points: readonly (readonly number[])[]): string {
  let path = "";
  let previous: readonly number[] | undefined;
  const vertex = (lon: number, lat: number) => lon.toFixed(3) + "," + (-lat).toFixed(3);
  for (const point of points) {
    const lon = point[0]!,
      lat = point[1]!;
    if (previous && Math.abs(lon - previous[0]!) > 180) {
      const seam = lon < previous[0]! ? 180 : -180;
      const delta = lon + 2 * seam - previous[0]!;
      const fraction = delta === 0 ? 0 : (seam - previous[0]!) / delta;
      const crossingLat = previous[1]! + fraction * (lat - previous[1]!);
      path += "L" + vertex(seam, crossingLat) + "M" + vertex(-seam, crossingLat);
    }
    path += (previous ? "L" : "M") + vertex(lon, lat);
    previous = point;
  }
  return path;
}
