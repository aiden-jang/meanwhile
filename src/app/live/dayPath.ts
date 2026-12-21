export function dayPath(path: string) {
  const date = /^\/share\/day\/(20\d\d-\d\d-\d\d)\/?$/.exec(path)?.[1];
  if (!date) return null;
  const at = Date.parse(date + "T00:00:00Z");
  return Number.isFinite(at) && new Date(at).toISOString().startsWith(date) ? date : null;
}
