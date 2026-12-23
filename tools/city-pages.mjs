import { storyPreviewPage } from "./story-preview-pages.mjs";
import { readFileSync } from "node:fs";
import { skyCities } from "../src/app/tonight/cities.ts";
import { slug } from "../src/city/slug.ts";

const origin = "https://meanwhile.aidenjang.com";
const pathFor = (city) => "/city/" + slug(city.name) + "/";
const planPath = (city) => "/share/tonight/" + slug(city.name) + "/";
function planner(shell, city) {
  return storyPreviewPage(shell, {
    path: planPath(city),
    title: "Seven nights in " + city.name,
    description:
      "Plan a night of skywatching in " +
      city.name +
      ". Check local viewing times for the Moon and planets and save a calendar reminder.",
    image: "/share.png",
    alt: "A dark globe showing coastlines and tectonic plate boundaries across the western Pacific.",
  });
}
function page(shell, city) {
  const name = city.name;
  const links = skyCities
    .map((c) => `<a href="${pathFor(c)}" ${c === city ? 'aria-current="page"' : ""}>${c.name}</a>`)
    .join("");
  return shell
    .replaceAll("CITY_NAME", name)
    .replaceAll("CITY_ZONE", city.zone.replaceAll("_", " "))
    .replaceAll("CITY_SLUG", slug(name))
    .replace("CITY_OPTIONS", links);
}

export function cityPages() {
  return {
    name: "city-pages",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split("?")[0];
        if (path === "/sitemap.xml") {
          res.setHeader("Content-Type", "application/xml");
          res.end(sitemap());
          return;
        }
        const city = skyCities.find(
          (c) => path === pathFor(c) || path === planPath(c) || path + "/" === planPath(c),
        );
        if (!city) return next();
        try {
          const source =
            path === pathFor(city)
              ? page(readFileSync("city.html", "utf8"), city)
              : planner(readFileSync("planner.html", "utf8"), city).source;
          const html = await server.transformIndexHtml(path, source);
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(html);
        } catch (error) {
          next(error);
        }
      });
    },
    generateBundle: {
      order: "post",
      handler(_options, bundle) {
        const shell = bundle["city.html"].source;
        const night = bundle["planner.html"].source;
        for (const city of skyCities) {
          this.emitFile({ type: "asset", ...planner(night, city) });
          this.emitFile({
            type: "asset",
            fileName: pathFor(city).slice(1) + "index.html",
            source: page(shell, city),
          });
        }
        delete bundle["planner.html"];
        delete bundle["city.html"];
        this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap() });
        this.emitFile({
          type: "asset",
          fileName: "robots.txt",
          source: `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`,
        });
      },
    },
  };
}
function sitemap() {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${["/", ...skyCities.map(pathFor)].map((p) => `<url><loc>${origin + p}</loc></url>`).join("\n")}</urlset>`;
}
