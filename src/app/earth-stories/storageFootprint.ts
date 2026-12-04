import { useMemo } from "react";
import coastline from "../../sources/earth-stories/california-coast.json";
import water from "../../sources/earth-stories/water.json";

export interface StorageRegion {
  name: string;
  west: number;
  east: number;
  north: number;
  south: number;
}

function landCells(image: HTMLImageElement, region: StorageRegion) {
  const surface = document.createElement("canvas");
  surface.width = image.naturalWidth;
  surface.height = image.naturalHeight;
  const pen = surface.getContext("2d");
  if (!pen) return undefined;
  const [west, south, east, north] = water.bounds as [number, number, number, number];
  const x = (lon: number) => ((lon - west) * surface.width) / (east - west);
  const y = (lat: number) => ((north - lat) * surface.height) / (north - south);
  // The archive is a land-cell average inside the query box. Use the globe's Natural Earth coast.
  pen.beginPath();
  for (const polygon of coastline)
    for (const ring of polygon) {
      ring.forEach(([lon, lat], i) => {
        if (i === 0) pen.moveTo(x(lon!), y(lat!));
        else pen.lineTo(x(lon!), y(lat!));
      });
      pen.closePath();
    }
  pen.clip("evenodd");
  pen.beginPath();
  pen.rect(
    x(region.west),
    y(region.north),
    x(region.east) - x(region.west),
    y(region.south) - y(region.north),
  );
  pen.clip();
  pen.drawImage(image, 0, 0);
  return surface;
}

export function useStorageFootprint(region: StorageRegion | undefined, image: HTMLImageElement | null) {
  return useMemo(() => (region && image ? landCells(image, region) : undefined), [region, image]);
}
