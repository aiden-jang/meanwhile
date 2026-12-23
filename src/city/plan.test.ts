import { expect, it } from "vitest";
import { skyCities } from "../app/tonight/cities";
import { readRoute } from "../app/live/paths/links";
import { currentPlan, planDay, planPath, readPlan } from "./plan";

it("round-trips only the selected night and sight in the fragment for each city", () => {
  const plan = { day: "2027-07-30", sight: "southern-delta-aquariids" };
  for (const city of skyCities) {
    const url = new URL(planPath(city.name, plan), "https://example.org/");
    expect(url.pathname).toBe(planPath(city.name));
    expect(url.search).toBe("");
    expect(readRoute(url, Date.now())).toEqual({ page: "tonight", city: city.name });
    expect(readPlan(url.hash)).toEqual(plan);
  }
  expect(planPath("Tromsø", { day: "2027-01-01", sight: "" })).toBe(
    "/share/tonight/tromso/#night=2027-01-01",
  );
});
it("rejects impossible dates, extra fields and arbitrary text", () => {
  for (const hash of [
    "",
    "#night=2026-02-29",
    "#night=2026-04-31",
    "#night=2026-1-2",
    "#sight=moon",
    "#night=2026-01-01&city=private",
    "#night=2027-01-01&sight=moon&extra=1",
    "#night=2027-01-01&sight=<planet>",
    "#night=2027-01-01&sight=" + "a".repeat(41),
  ])
    expect(readPlan(hash)).toEqual(currentPlan);
  expect(readPlan("#night=2028-02-29&sight=moon")).toEqual({ day: "2028-02-29", sight: "moon" });
});
it("keeps a selected civil date as the week advances and flags a plan outside it", () => {
  expect(planDay("2026-12-27", "2027-01-02")).toMatchObject({ offset: 6, expired: false });
  expect(planDay("2027-01-01", "2027-01-02")).toMatchObject({ offset: 1, expired: false });
  expect(planDay("2027-01-02", "2027-01-02")).toMatchObject({ offset: 0, expired: false });
  for (const day of ["2026-12-30", "2027-01-10"])
    expect(planDay("2027-01-03", day)).toMatchObject({ offset: 0, expired: true });
  expect(planDay("2027-01-03", "")).toMatchObject({ offset: 0, expired: false });
});
