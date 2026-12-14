import { postcardFormats } from "../../film/postcardImage";
import { cityLight, type CityName } from "./cityLight";
import { cityTime, dusk, swing } from "./cityTime";
import { skyline } from "./skyline";
import skin from "./card.css?raw";
import player from "./postcardPlayer.html?raw";

function panorama(city: CityName, minute: number) {
  const { hour, name, time, label } = cityTime(city, minute);
  return `<div class="worlds-half">${skyline(city, hour, city)}
 <div class="worlds-log"><strong>${name}</strong>
 <div><time>${time}</time><span>${label}</span></div></div></div>`;
}

export function animatedPostcard(format: (typeof postcardFormats)[number], minute: number) {
  const ratio = postcardFormats.indexOf(format);
  const first = dusk - swing;
  const offset = Math.round(minute) - first;
  if (ratio < 0 || !Number.isFinite(offset) || offset < 0 || offset > swing * 2)
    throw new Error("Invalid postcard settings.");
  // Export only the illustrated light values. The downloaded page needs neither the app nor a network.
  const frames = Array.from({ length: swing * 2 + 1 }, (_, index) =>
    (["ny", "tokyo"] as const).map((city) => {
      const { time, hour } = cityTime(city, first + index);
      return { time, light: cityLight(city, hour) };
    }),
  );
  const width = ["129vh", "86vh", "69vh"][ratio];
  const html = `<!doctype html>
 <html lang="en"><head><meta charset="utf-8">
 <meta name="viewport" content="width=device-width, initial-scale=1">
 <title>Meanwhile. New York and Tokyo</title>
 <style>
 ${skin}
 body{margin:0;min-height:100svh;display:grid;align-content:center;justify-items:center;gap:12px;background:#060f22;color:#fffbef}
 .worlds-print{width:min(91vw,${width});padding:min(1.6vw,1.6vh)}
 button{color:inherit;border:1px solid #fff4;background:#fff1;border-radius:30px;padding:10px 23px;font:15px system-ui;cursor:pointer}
 .paused svg *{animation-play-state:paused!important}
 </style></head>
 <body><main class="worlds-print" data-ratio="${ratio}">
 <div class="worlds-scenes">${panorama("ny", minute)}${panorama("tokyo", minute)}</div>
 <div class="worlds-seal">meanwhile.<span>One moment &nbsp; / &nbsp; 13 hours apart</span></div></main>
 <button type="button">Play</button>
 <script type="application/json" id="sky">${JSON.stringify({ frames, offset })}</script>
 ${player}</body></html>`;
  return new File([html], "Meanwhile-New-York-Tokyo.html", { type: "text/html;charset=UTF-8" });
}
