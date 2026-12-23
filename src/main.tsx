import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { writeStoryMoment } from "./app/observations/storyMoment";
import { StorySourceProvider } from "./app/observations/StorySourceStatus";
import { readLiveLink } from "./app/live/snapshot";
import { readDayLink } from "./app/live/dayLink";
import type { InitialEntry } from "./app/live/useOpening";
import { App } from "./App";
import "./index.css";

if (matchMedia("(display-mode: standalone)").matches && navigator.serviceWorker)
  void navigator.serviceWorker.register("/reader.js").catch(() => {});

const root = document.getElementById("root");
if (!root) throw new Error("#root missing from index.html");

async function start() {
  let entry: InitialEntry | null = null;
  if (location.pathname.startsWith("/share/")) {
    try {
      if (/^\/share\/(pair|week|tonight)\//.test(location.pathname)) {
        const { readRoute } = await import("./app/live/paths/links");
        const route = readRoute(location, Date.now());
        if (!route) throw new Error("Invalid shared view");
        entry = { route };
      } else if (location.pathname.startsWith("/share/day/")) {
        entry = readDayLink(location, Date.now());
        if (!entry) throw new Error("Invalid recap link");
      } else if (location.pathname.startsWith("/share/live/")) {
        entry = readLiveLink(location, Date.now());
        if (!entry) throw new Error("Invalid moment link");
      }
      const params = new URLSearchParams(location.hash.slice(1));
      const decode = async () => {
        if (location.pathname.startsWith("/share/tonga/")) {
          const { pressureMoment } = await import("./app/tonga/pressureShare");
          const moment = pressureMoment(location.pathname);
          return moment && { ...moment, map: params.get("p") === "map" };
        }
        if (location.pathname.startsWith("/share/moonfall/")) {
          const { moonfallMoment } = await import("./app/moonfall/moonfallShare");
          return moonfallMoment(location.pathname, params, Date.now());
        }
      };
      const moment = await decode();
      if (moment) {
        const fragment = new URLSearchParams();
        writeStoryMoment(fragment, moment);
        history.replaceState(null, "", `/#${fragment.toString()}`);
      }
    } catch {
      // Pasting a corrected fragment keeps this document open without mounting the app.
      window.addEventListener("hashchange", () => window.location.reload(), { once: true });
      createRoot(root!).render(
        <main style={{ padding: "40px", color: "#e4edeb" }}>
          {/^\/share\/(day|week)\//.test(location.pathname) ? (
            <>
              <h1>This recap couldn’t open.</h1>
              <p>Ask the sender for the full link, including the part after the #.</p>
            </>
          ) : (
            <>
              <h1>This finding couldn’t open.</h1>
              <p>The saved link is unchanged. Reload this page to try again.</p>
            </>
          )}
          <a href="/">Explore the observatory</a>
        </main>,
      );
      return;
    }
  }
  createRoot(root!).render(
    <StrictMode>
      <StorySourceProvider>
        <App entry={entry} />
      </StorySourceProvider>
    </StrictMode>,
  );
}
void start();
