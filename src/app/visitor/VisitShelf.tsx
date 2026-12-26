import { KeepMark } from "./KeepMark";
import { savedCoastScan } from "./savedCoastScan";
import { useStoryNavigation } from "../journeys/StoryNavigation";
import { savedVisitKey, type Visit } from "./library";
import "./visitor.css";

export function SaveVisit({ scan, showIcon = false }: { scan?: Visit; showIcon?: boolean } = {}) {
  const navigation = useStoryNavigation();
  if (!navigation?.active || ["float", "tonga", "sun"].includes(navigation.active)) return null;
  const lunar = navigation.active === "moonfall" ? navigation.current()?.position.sky?.lunar : undefined;
  if (lunar && lunar.station !== null) return null;
  const visit = scan ?? (navigation.active === "rain" ? navigation.current() : undefined);
  const coast = visit && savedCoastScan(visit);
  const key = coast && visit ? savedVisitKey(visit) : navigation.active;
  const saved = navigation.library.saved.some((entry) => savedVisitKey(entry) === key);
  return (
    <div className="visit-save">
      <button
        type="button"
        onClick={() => {
          const visit = scan ?? navigation.current();
          const previous =
            visit && navigation.library.saved.find((entry) => savedVisitKey(entry) === savedVisitKey(visit));
          if (!visit) return;
          if (visit.id === "river" && visit.position.moment) {
            const { at: _, ...basin } = visit.position.moment;
            void _;
            navigation.library.save({
              ...visit,
              position: { moment: basin },
              ...(previous?.note ? { note: previous.note } : {}),
            });
          } else {
            navigation.library.save({ ...visit, ...(previous?.note ? { note: previous.note } : {}) });
          }
        }}
      >
        {showIcon && <KeepMark kept={saved} />}
        {coast
          ? saved
            ? "Update saved scan"
            : "Save this scan"
          : saved
            ? navigation.active === "river"
              ? "Update river bookmark"
              : navigation.active === "aurora"
                ? "Update forecast bookmark"
                : "Update saved view"
            : navigation.active === "river"
              ? "Bookmark river"
              : navigation.active === "aurora"
                ? "Bookmark forecast"
                : "Save view"}
      </button>
      <span role="status" aria-label="Saved view status">
        {navigation.library.notice}
      </span>
    </div>
  );
}
