import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const names = new Map(
  Object.entries({
    shortcut_opened: "Shortcut opens",
    local_report_opened: "Local reports",
    favorite_added: "Cities starred",
    view_saved: "Views saved",
    share_created: "Shares",
    reminder_created: "Reminders",
  }),
);
function fields(line) {
  return line.split(",").map((value) => value.trim().replace(/^"([^"]*)"$/, "$1"));
}
export function activity(csv) {
  const [header, ...rows] = csv.trim().split(/\r?\n/);
  const columns = fields(header);
  if (!["app,event,category,events", "app,event,events"].includes(columns.join(",")))
    throw Error("Expected the aggregate export from docs/ANALYTICS.md");
  const totals = new Map();
  for (const line of rows) {
    const parts = fields(line);
    const [app, event] = parts,
      count = parts.at(-1);
    if (
      parts.length !== columns.length ||
      app !== "meanwhile" ||
      !/^[a-z][a-z_]{0,63}$/.test(event) ||
      !/^\d+(?:\.0+)?$/.test(count)
    )
      throw Error("Invalid aggregate row");
    const total = (totals.get(event) ?? 0) + Number(count);
    if (!Number.isSafeInteger(total)) throw Error("Invalid count");
    totals.set(event, total);
  }
  const values = [...totals].sort((a, b) => b[1] - a[1]);
  const max = values[0]?.[1] || 1;
  const chart = values
    .map(([key, value]) => {
      const label = names.get(key) ?? key[0].toUpperCase() + key.slice(1).replaceAll("_", " ");
      return `<div class="stat"><div>${label}</div><i style="width:${(value / max) * 100}%"></i><span>${value.toLocaleString("en-US")}</span></div>`;
    })
    .join("\n");
  return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>Activity · meanwhile.</title>
<style>
body{background:#06101c;color:#faf6ec;font:17px/1.55 system-ui;margin:auto;width:min(830px,88vw);padding:6vw 0}
small,span{font-family:ui-monospace,monospace}small{color:#ffbd96}
h1{font:400 clamp(58px,8vw,110px)/1 Georgia;letter-spacing:-.04em;margin:16px 0}
p{color:#d3dfeb;margin:20px 0 34px}
.stat{display:grid;grid-template-columns:30% 1fr auto;align-items:center;gap:20px;border-top:1px solid #8399ab44;padding:16px 0;font-size:18px;overflow-wrap:anywhere}
i{height:8px;background:#ffb88a;border-radius:0 6px 6px 0}
@media(max-width:600px){.stat{font-size:14px;gap:12px;grid-template-columns:38% 1fr minmax(3ch,auto)}}
</style><main><small>Private · Meanwhile</small><h1>Activity.</h1>
<p>Totals by action. Repeat visits can count more than once.</p>
${chart || "<p>No events in this export.</p>"}<p>Source · Cloudflare aggregate export</p></main></html>`;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(activity(readFileSync(0, "utf8")));
