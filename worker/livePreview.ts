import { previewArt } from "./previewArt";
import { skyCities } from "../src/app/tonight/cities";
import { readPair, weekInfo } from "../src/app/live/paths/links";
import { dayPath } from "../src/app/live/dayPath";
import { livePath } from "../src/app/live/snapshot";

const leads = {
  quake: "Earthquake replay",
  storm: "Tropical cyclone",
  aurora: "Aurora forecast",
  solar: "Sunlight in New York",
};

function metadata(pathname: string) {
  const pair = readPair(pathname);
  const week = weekInfo(pathname);
  if (pair || week) {
    const time = new Date(pair?.at ?? week!.end);
    const local = (name: string) =>
      time.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        timeZone: skyCities.find((c) => c.name === name)!.zone,
      });
    const date = time.toISOString().slice(0, 10);
    return {
      title: pair
        ? pair.first + " and " + pair.second + " · Two skies · meanwhile."
        : "Earth this week · meanwhile.",
      description: pair
        ? local(pair.first) +
          " in " +
          pair.first +
          " and " +
          local(pair.second) +
          " in " +
          pair.second +
          ". Compare the skies on " +
          date +
          " UTC."
        : "Replay three moments from the seven days before " + date + " UTC.",
      canonical: "https://meanwhile.aidenjang.com" + pathname,
      card: false,
    };
  }
  const date = dayPath(pathname);
  if (date) {
    const day = new Date(date).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" });
    return {
      title: "Earth today · " + day,
      description:
        "Replay " +
        day +
        " in three stories from around the globe. Watch all 30 seconds or choose a place to start.",
      canonical: "https://meanwhile.aidenjang.com/share/day/" + date + "/",
      card: true,
    };
  }
  const path = livePath(pathname);
  if (!path) return null;
  const { kind, at, index } = path;
  const stop = [leads[kind], "Solar noon", "Tokyo"][index];
  const time = new Date(at).toISOString();
  const title = `${stop} · ${time.slice(11, 16)} UTC · meanwhile.`;
  const description = `Replay ${time.slice(0, 10)} at ${time.slice(11, 16)} UTC across three places on Earth. Start at ${stop}.`;
  const canonical = `https://meanwhile.aidenjang.com/share/live/${kind}/${at}/${index}/`;
  return { title, description, canonical, card: false };
}

export async function livePreview(request: Request, assets: { fetch(request: Request): Promise<Response> }) {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const url = new URL(request.url);
  if (url.pathname.endsWith("/card.png")) {
    if (url.search || !/^\/share\/(pair|week)\//.test(url.pathname))
      return new Response(null, { status: 404 });
    try {
      const image = await previewArt(url.pathname.slice(0, -8));
      if (!image) return new Response(null, { status: 404 });
      return new Response(request.method === "HEAD" ? null : image, {
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "public, max-age=86400",
          "Content-Length": String(image.size),
        },
      });
    } catch {
      return assets.fetch(new Request(new URL("/share.png", url), { method: request.method }));
    }
  }
  const meta = metadata(url.pathname);
  if (!meta) return null;
  const shell = await assets.fetch(new Request(new URL("/", url)));
  if (!shell.ok) return shell;
  const { title, description, canonical, card } = meta;
  let html = (await shell.text())
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/(property="og:title"\s+content=")[^"]+"/, `$1${title}"`)
    .replace(/((?:property="og:description"|name="description")\s+content=")[^"]+"/g, `$1${description}"`)
    .replace(/((?:property="og:url"\s+content|rel="canonical"\s+href)=")[^"]+"/g, `$1${canonical}"`);
  if (/^\/share\/(pair|week)\//.test(url.pathname)) {
    html = html
      .replace(
        /(property="og:image"\s+content=")[^"]+"/,
        "$1" + canonical.replace(/\/?$/, "/") + "card.png" + '"',
      )
      .replace(
        /((?:name="twitter:image:alt"|property="og:image:alt")\s+content=")[^"]+"/g,
        "$1" + description + '"',
      );
  } else if (card) {
    html = html
      .replace(
        /(property="og:image"\s+content=")[^"]+"/,
        '$1https://meanwhile.aidenjang.com/share/earth-today.png"',
      )
      .replace(
        /((?:name="twitter:image:alt"|property="og:image:alt")\s+content=")[^"]+"/g,
        '$1Earth today. Three stories in 30 seconds on a globe above the Atlantic."',
      );
  }
  return new Response(request.method === "HEAD" ? null : html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" },
  });
}
