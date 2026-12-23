import { slug } from "./slug";

export type Plan = { day: string; sight: string };
export const currentPlan: Plan = { day: "", sight: "" };

export function planPath(city: string, plan: Plan = currentPlan) {
  const path = "/share/tonight/" + slug(city) + "/";
  if (!plan.day) return path;
  return path + "#night=" + plan.day + (plan.sight ? "&sight=" + plan.sight : "");
}

export function readPlan(hash: string): Plan {
  const match = /^#night=(\d{4}-\d\d-\d\d)(?:&sight=([a-z-]{1,40}))?$/.exec(hash);
  if (!match) return currentPlan;
  const at = Date.parse(match[1]);
  if (!Number.isFinite(at) || !new Date(at).toISOString().startsWith(match[1])) return currentPlan;
  return { day: match[1], sight: match[2] ?? "" };
}

export function planDay(first: string, chosen: string) {
  const days = Array.from({ length: 7 }, (_, i) => new Date(Date.parse(first) + 86400000 * i));
  const index = chosen ? days.findIndex((d) => d.toISOString().slice(0, 10) === chosen) : 0;
  return { days, offset: Math.max(0, index), expired: index < 0 };
}
