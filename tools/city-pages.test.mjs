import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cityPages } from "./city-pages.mjs";
test("generates unique city addresses, local links and an indexable sitemap", () => {
  const pages = new Map();
  const shell = readFileSync("city.html", "utf8");
  cityPages().generateBundle.handler.call(
    { emitFile: ({ fileName, source }) => pages.set(fileName, source) },
    {},
    { "city.html": { source: shell } },
  );
  const cities = [...pages.keys()].filter((n) => n.startsWith("city/"));
  assert.equal(cities.length, 23);
  for (const file of cities) {
    const html = pages.get(file);
    const url = "/" + file.replace("index.html", "");
    assert.ok(html.includes('rel="canonical" href="https://meanwhile.aidenjang.com' + url + '"'));
    assert.ok(html.includes('href="' + url.replace("/city/", "/share/tonight/") + '"'));
    assert.ok(pages.get("sitemap.xml").includes(url + "</loc>"));
    assert.doesNotMatch(html, /CITY_|noindex/);
  }
});
