import { useEffect, useState } from "react";
import { PREFIX, stored, store } from "../stored";
import { readHazardReport, type HazardReport } from "./hazardReport";
import { keepReport, readSavedReports } from "./savedReports";

const key = "hazard-reports-v1";
const full = "Your saved reports are full. Remove a report to make room.";
let sessionFallback: HazardReport[] | null = null;
const read = () => sessionFallback ?? readSavedReports(stored(key));

export function useSavedReports() {
  const [saved, setSaved] = useState(read);
  const [removed, setRemoved] = useState<{ report: HazardReport; index: number } | null>(null);
  const [feedback, setFeedback] = useState<{ notice: string; noticeKey: string | null }>({
    notice: "",
    noticeKey: null,
  });
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key && event.key !== PREFIX + key) return;
      setSaved(read());
      setFeedback({ notice: "", noticeKey: null });
    };
    window.addEventListener("storage", sync);
    setSaved(read());
    return () => window.removeEventListener("storage", sync);
  }, []);

  async function change(update: (entries: HazardReport[]) => HazardReport[] | null) {
    const apply = () => {
      const before = read();
      const next = update(before);
      if (next && next !== before) sessionFallback = store(key, JSON.stringify(next)) ? null : next;
      setSaved(next ?? before);
      return { before, next, persisted: !sessionFallback };
    };
    if (!navigator.locks) return apply();
    try {
      return await navigator.locks.request(PREFIX + key, apply);
    } catch (error) {
      if (error instanceof DOMException && error.name === "SecurityError") return apply();
      throw error;
    }
  }

  return {
    saved,
    sessionOnly: sessionFallback !== null,
    ...feedback,
    canUndo: removed !== null,
    async save(report: HazardReport) {
      const checked = readHazardReport(report);
      if (!checked) {
        setFeedback({ noticeKey: report.key, notice: "This report couldn’t be saved." });
        return false;
      }
      const { next, persisted } = await change((entries) => keepReport(entries, checked));
      if (!next) {
        setFeedback({ noticeKey: report.key, notice: full });
        return false;
      }
      setRemoved(null);
      setFeedback({
        noticeKey: report.key,
        notice: persisted
          ? "Saved on this device."
          : "Saved for this visit. This browser could not keep it after a reload.",
      });
      return true;
    },
    async remove(id: string) {
      const { before, persisted } = await change((entries) => entries.filter((entry) => entry.key !== id));
      const index = before.findIndex((entry) => entry.key === id);
      if (index < 0) return;
      setRemoved({ report: before[index]!, index });
      setFeedback({
        noticeKey: null,
        notice: persisted ? "Saved report removed." : "Report removed for this visit.",
      });
    },
    async undo() {
      if (!removed) return;
      const { next, persisted } = await change((entries) =>
        keepReport(entries, removed.report, removed.index),
      );
      if (next) setRemoved(null);
      setFeedback({
        noticeKey: null,
        notice: !next
          ? full
          : persisted
            ? "Report restored on this device."
            : "Report restored for this visit.",
      });
    },
  };
}
