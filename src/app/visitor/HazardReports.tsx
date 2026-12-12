import { createContext, useContext, type ReactNode } from "react";
import type { Store } from "../../data/store";
import type { HazardInput } from "../hazards";
import type { HazardReport } from "./hazardReport";
import type { ExploreTarget } from "./observatorySearch";
import { useSavedReports } from "./useSavedReports";

export interface HazardReportData extends HazardInput {
  quakes: Pick<Store, "newest">;
  revision: number;
  archived: boolean;
}

type Reports = ReturnType<typeof useSavedReports> & {
  data: HazardReportData;
  openSaved: (report: HazardReport, trigger: string) => void;
};

const ReportsContext = createContext<Reports | null>(null);

export function useHazardReports() {
  const reports = useContext(ReportsContext);
  if (!reports) throw new Error("Hazard reports need the observatory’s report library.");
  return reports;
}

export function HazardReports({
  data,
  open,
  children,
}: {
  data: HazardReportData;
  open: (target: ExploreTarget) => void;
  children: ReactNode;
}) {
  const library = useSavedReports();
  function openSaved(report: HazardReport, trigger: string) {
    // Touch activation doesn't always focus the button before the route captures the collection.
    document.getElementById(trigger)?.focus({ preventScroll: true });
    open({ kind: "report", report, saved: true, collection: true });
  }
  return (
    <ReportsContext.Provider value={{ ...library, data, openSaved }}>{children}</ReportsContext.Provider>
  );
}
