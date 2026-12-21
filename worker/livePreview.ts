import { livePath } from "../src/app/live/snapshot";

const leads = {
  quake: "Earthquake replay",
  storm: "Tropical cyclone",
  aurora: "Aurora forecast",
  solar: "Sunlight in New York",
};

export async function livePreview(request: Request, assets: { fetch(request: Request): Promise<Response> }) {
  const url = new URL(request.url);
  const path = livePath(url.pathname);
  if (!path || (request.method !== "GET" && request.method !== "HEAD")) return null;
  const shell = await assets.fetch(new Request(new URL("/", url)));
  if (!shell.ok) return shell;

  // Only the validated path reaches the Worker. Keep the reading in the browser.
  const { kind, at, index } = path;
  const stop = [leads[kind], "Solar noon", "Tokyo"][index];
  const time = new Date(at).toISOString();
  const title = `${stop} · ${time.slice(11, 16)} UTC · meanwhile.`;
  const description = `Replay ${time.slice(0, 10)} at ${time.slice(11, 16)} UTC across three places on Earth. Start at ${stop}.`;
  const canonical = `https://meanwhile.aidenjang.com/share/live/${kind}/${at}/${index}/`;
  const html = (await shell.text())
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/(property="og:title"\s+content=")[^"]+"/, `$1${title}"`)
    .replace(/((?:property="og:description"|name="description")\s+content=")[^"]+"/g, `$1${description}"`)
    .replace(/((?:property="og:url"\s+content|rel="canonical"\s+href)=")[^"]+"/g, `$1${canonical}"`);
  return new Response(request.method === "HEAD" ? null : html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" },
  });
}
