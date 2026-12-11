export const reportDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const area = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });

export function reportedArea(hectares: number): string {
  return area.format(hectares);
}

export function reportPosition({ lon, lat }: { lon: number; lat: number }): string {
  const latitude = Math.abs(lat).toFixed(2) + (lat < 0 ? "°S" : "°N");
  const longitude = Math.abs(lon).toFixed(2) + (lon < 0 ? "°W" : "°E");
  return latitude + "  " + longitude;
}
