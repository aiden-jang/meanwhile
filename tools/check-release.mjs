import { gzipSync } from "node:zlib";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { skyCities } from "../src/app/tonight/cities.ts";
import { slug } from "../src/city/slug.ts";

const origin = "https://meanwhile.aidenjang.com";
const cityPath = (city) => "/city/" + slug(city.name) + "/";
const local = (path) => readFile("dist" + path + (path.endsWith("/") ? "index.html" : ""));
const references = (html) =>
  Array.from(html.matchAll(/(?:href|src)="(\/a\/[\w.-]+\.(?:js|css))"/g), (m) => m[1]).sort();

async function live(path) {
  const response = await fetch(origin + path, {
    signal: globalThis.AbortSignal.timeout(20000),
    redirect: "error",
  });
  assert.equal(response.status, 200, path + " returned " + response.status);
  const type = response.headers.get("content-type") ?? "";
  if (path.endsWith("/")) assert.match(type, /^text\/html/i, path);
  else if (path.endsWith(".js")) assert.match(type, /javascript/i, path);
  else if (path.endsWith(".css")) assert.match(type, /^text\/css/i, path);
  else assert.doesNotMatch(type, /text\/html/i, path);
  return Buffer.from(await response.arrayBuffer());
}

const deferred = /^\/a\/(?:three|land|landWorker|Globe|Observatory|ExplorerPanels)-[\w-]+\.js$/;

function staticFiles(manifest, entry) {
  const files = new Set();
  function visit(key) {
    const chunk = manifest[key];
    assert.ok(chunk?.file, "Missing build entry " + key);
    const script = "/" + chunk.file;
    if (files.has(script)) return;
    files.add(script);
    for (const css of chunk.css ?? []) files.add("/" + css);
    for (const dependency of chunk.imports ?? []) visit(dependency);
  }
  visit(entry);
  return files;
}

export async function checkStartup(manifest, read) {
  const sizes = new Map();
  const workers = new Set();
  const home = staticFiles(manifest, "index.html");
  for (const entry of ["index.html", "city.html", "planner.html"]) {
    for (const file of staticFiles(manifest, entry)) {
      assert.ok(!deferred.test(file), entry + " imports " + file + " at startup");
    }
  }
  async function measure(name, files, limit) {
    let total = 0;
    for (const file of files) {
      if (!sizes.has(file)) {
        const body = await read(file);
        if (home.has(file) && file.endsWith(".js")) {
          // Vite references worker URLs inside the importing script, outside the module graph.
          for (const [worker] of body.toString().matchAll(/\ba\/landWorker-[\w-]+\.js\b/g))
            workers.add("/" + worker);
        }
        sizes.set(file, gzipSync(body).length);
      }
      total += sizes.get(file);
    }
    assert.ok(total <= limit * 1024, name + " grew to " + total + " bytes gzip, limit " + limit + " KiB");
    return total;
  }

  const opening = await measure("Live", home, 270);
  assert.equal(workers.size, 1, "Expected one land worker in the opening scripts");
  const assets = new Set([
    ...home,
    ...staticFiles(manifest, "src/globe/Globe.tsx"),
    ...staticFiles(manifest, "src/globe/globe-styles.css"),
    ...workers,
  ]);
  const rendered = await measure("Live with globe", assets, 530);
  for (const entry of ["src/geo/land.ts", "src/app/Observatory.tsx", "src/app/ExplorerPanels.ts"]) {
    for (const file of staticFiles(manifest, entry)) assets.add(file);
  }
  return { assets, opening, rendered };
}

export function checkPage(path, html, expected, city) {
  const url = origin + path;
  assert.ok(
    html.includes('<link rel="canonical" href="' + url + '"'),
    path + " has a missing or incorrect canonical URL",
  );
  assert.ok(
    html.includes('property="og:url" content="' + url + '"'),
    path + " has incorrect social metadata",
  );
  assert.doesNotMatch(html, /CITY_[A-Z]+/, path);
  const files = references(html);
  assert.ok(
    files.some((file) => file.endsWith(".js")),
    path + " has no scripts",
  );
  assert.deepEqual(files, references(expected), path + " is loading a different build");
  for (const file of files) assert.ok(!deferred.test(file), path + " loads the globe or panels eagerly");
  if (city) {
    assert.ok(html.match(/<title>([^<]+)<\/title>/)?.[1].includes(city.name), path + " missing city name");
    assert.ok(html.includes('property="og:description"'), path + " missing social description");
    if (path.startsWith("/city/")) {
      assert.ok(
        html.includes('href="/share/tonight/' + slug(city.name) + '/"'),
        path + " missing Seven nights link",
      );
    }
    assert.ok(
      !files.some((name) => /^\/a\/(?:three|land|Globe|index)-.*\.js$/.test(name)),
      path + " loads the globe",
    );
  }
  if (path.startsWith("/share/tonight/")) assert.match(html, /noindex/, path);
  else assert.doesNotMatch(html, /noindex/, path);
  return files;
}

async function batches(paths, visit) {
  for (let i = 0; i < paths.length; i += 4) await Promise.all(paths.slice(i, i + 4).map(visit));
}

async function verify(remote) {
  const read = remote ? live : local;
  const text = async (path) => (await read(path)).toString("utf8");
  const cities = skyCities.map(cityPath);
  const sitemap = await text("/sitemap.xml");
  const links = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (m) => m[1]);
  assert.deepEqual(
    links.sort(),
    ["/", ...cities].map((p) => origin + p).sort(),
    "Unexpected URLs in the sitemap",
  );
  assert.ok((await text("/robots.txt")).includes("Sitemap: " + origin + "/sitemap.xml"));
  const assets = new Set([
    "/reader.js",
    "/offline/reader.js",
    "/share.png",
    "/earth/lights-small.webp",
    "/earth/terrain-small.webp",
  ]);
  const chunks = JSON.parse(await readFile("dist/.vite/manifest.json", "utf8"));
  const { assets: startup, opening, rendered } = await checkStartup(chunks, local);
  for (const file of startup) assets.add(file);
  console.log("Live gzip bytes:", opening, "at opening,", rendered, "with globe and land worker");
  const shell = await local("/");
  const app = checkPage("/", await text("/"), shell.toString());
  for (const file of app) assets.add(file);
  const pages = skyCities.flatMap((city) => [
    [cityPath(city), city],
    ["/share/tonight/" + slug(city.name) + "/", city],
  ]);
  await batches(pages, async ([path, city]) => {
    const files = checkPage(path, await text(path), (await local(path)).toString(), city);
    if (path.startsWith("/share/"))
      assert.ok(
        files.some((name) => name.startsWith("/a/planner-") && name.endsWith(".js")),
        path + " missing the planner entry",
      );
    for (const file of files) assets.add(file);
  });
  const offline = await text("/offline/");
  assert.ok(
    offline.includes("<title>Saved offline · meanwhile.</title>") && offline.includes("Add to Home Screen"),
    "Offline reader missing",
  );
  const manifest = JSON.parse(await text("/manifest.webmanifest"));
  assert.equal(manifest.start_url, "/");
  assert.ok(manifest.shortcuts.some((s) => s.url === "/offline/"));
  assert.ok(manifest.icons.length);
  for (const icon of manifest.icons) {
    assert.match(icon.src, /^\/[\w-]+\.png$/);
    assets.add(icon.src);
  }
  await batches([...assets], async (path) => {
    const body = await read(path);
    assert.ok(
      body.length > 0 && !/^\s*<(?:!doctype|html)/i.test(body.subarray(0, 100).toString()),
      path + " missing or replaced by HTML",
    );
    if (path.endsWith(".png")) assert.equal(body.readUInt32BE(0), 0x89504e47, path);
    if (path.endsWith(".webp")) assert.equal(body.toString("ascii", 8, 12), "WEBP", path);
    if (path === "/reader.js") assert.ok(body.includes("/offline/reader.js"));
    if (path === "/offline/reader.js") assert.ok(body.includes("meanwhile-reader-v1"));
    if (remote) assert.ok((await local(path)).equals(body), path + " differs from the local build");
  });
  console.log(
    (remote ? origin : "dist") +
      " passed: " +
      cities.length +
      " cities, " +
      cities.length +
      " night planners, " +
      assets.size +
      " assets, homepage, sitemap, manifest and offline reader.",
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  assert.ok(
    !args.length || (args.length === 1 && args[0] === "--live"),
    "Usage: node tools/check-release.mjs [--live]",
  );
  await verify(args.includes("--live"));
}
