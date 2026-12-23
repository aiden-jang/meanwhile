import { planPath, readPlan, type Plan } from "./plan";
import { createRoot } from "react-dom/client";
import { useEarthPins } from "../app/elsewhere/places/useEarthPins";
import { Highlights } from "../app/live/paths/Highlights";
import { pairPath, readRoute } from "../app/live/paths/links";
import { reportAnalytics } from "../../analytics/browser";
import "../index.css";
import "../app/live/paths/paths.css";
import "./planner.css";

function home() {
  location.assign("/");
}

function Planner({ initial }: { initial: string }) {
  const { favorites } = useEarthPins();
  function compare(first: string) {
    const second =
      favorites.find((city) => city.name !== first)?.name ?? (first === "Seoul" ? "New York" : "Seoul");
    location.assign(pairPath({ first, second, at: Math.floor(Date.now() / 60000) * 60000 }));
  }
  function update(city: string, plan: Plan) {
    history.replaceState(null, "", planPath(city, plan));
    document.title = "Seven nights in " + city + " · meanwhile.";
  }
  return (
    <Highlights
      initial={initial}
      home={home}
      compare={compare}
      initialPlan={readPlan(location.hash)}
      onPlan={update}
    />
  );
}

const root = document.getElementById("planner")!;
const app = createRoot(root);
let revision = 0;
function render() {
  const route = readRoute(location, Date.now());
  if (route?.page !== "tonight" || !route.city) return location.replace("/");
  app.render(<Planner key={revision++} initial={route.city} />);
  root.focus({ preventScroll: true });
}
render();
window.addEventListener("hashchange", render);
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector("dialog[open]")) home();
});
reportAnalytics({ name: "highlights_opened" });
