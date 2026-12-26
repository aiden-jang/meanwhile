import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { gzipSync } from "node:zlib";
import { checkPage, checkStartup } from "./check-release.mjs";
import { skyCities } from "../src/app/tonight/cities.ts";
import { slug } from "../src/city/slug.ts";
import { cityPages } from "./city-pages.mjs";
import { readFileSync } from "node:fs";

const script = '<script type="module" src="/a/city-012345.js"></script>';
const builtCity = readFileSync("city.html", "utf8").replace(/<script type="module".*?<\/script>/, script);
const appShell = readFileSync("planner.html", "utf8").replace(
  /<script type="module".*?<\/script>/,
  script.replace("/a/city-", "/a/planner-"),
);
function pages() {
  const out = new Map();
  const bundle = { "city.html": { source: builtCity }, "planner.html": { type: "asset", source: appShell } };
  cityPages().generateBundle.handler.call(
    {
      emitFile(asset) {
        assert.ok(!out.has(asset.fileName), asset.fileName + " generated twice");
        out.set(asset.fileName, asset.source);
      },
    },
    {},
    bundle,
  );
  assert.ok(!("planner.html" in bundle));
  assert.ok(!("city.html" in bundle));
  return out;
}

test("all built city pages and planner links describe the correct place", () => {
  const output = pages();
  assert.ok(skyCities.length > 0);
  for (const city of skyCities) {
    for (const prefix of ["/city/", "/share/tonight/"]) {
      const path = prefix + slug(city.name) + "/";
      const page = output.get(path.slice(1) + "index.html");
      assert.ok(page, path);
      const isCity = prefix === "/city/";
      assert.deepEqual(checkPage(path, page, isCity ? builtCity : appShell, city), [
        isCity ? "/a/city-012345.js" : "/a/planner-012345.js",
      ]);
      assert.equal(page.match(/<title>/g)?.length, 1);
      assert.equal(page.match(/rel="canonical"/g)?.length, 1);
      assert.equal(page.match(/property="og:title"/g)?.length, 1);
    }
  }
});

test("the release check rejects substituted shells, stale builds and eager globe dependencies", () => {
  const output = pages();
  const city = skyCities.find((c) => c.name === "New York");
  const path = "/city/new-york/";
  const page = output.get("city/new-york/index.html");
  for (const broken of [
    appShell,
    page.replace("012345", "old"),
    page.replace('rel="canonical"', 'rel="alternate"'),
    page.replace("/share/tonight/new-york/", "/share/tonight/london/"),
    page.replace("New York", "CITY_NAME"),
    page.replace("og:description", "og:missing"),
    page.replace("</head>", '<meta name="robots" content="noindex"></head>'),
  ])
    assert.throws(() => checkPage(path, broken, page, city));
  const heavy = page.replace("/a/city-", "/a/three-");
  assert.throws(() => checkPage(path, heavy, heavy, city), /loads the globe/);
  const planner = output.get("share/tonight/new-york/index.html");
  const map = planner.replace("/a/planner-", "/a/land-");
  assert.throws(() => checkPage("/share/tonight/new-york/", map, map, city), /loads the globe/);
  assert.throws(() =>
    checkPage("/share/tonight/new-york/", planner.replace("noindex", "index"), planner, city),
  );
});

function startup() {
  return {
    "index.html": { file: "a/index-main.js", imports: ["shared"], dynamicImports: ["src/globe/Globe.tsx"] },
    "city.html": { file: "a/city-main.js", imports: ["shared"] },
    "planner.html": { file: "a/planner-main.js" },
    shared: { file: "a/shared-util.js", css: ["a/common.css"] },
    "src/globe/Globe.tsx": { file: "a/Globe-main.js", imports: ["shared", "renderer"] },
    "src/globe/globe-styles.css": { file: "a/globe-styles-main.css" },
    renderer: { file: "a/three-vendor.js" },
    "src/geo/land.ts": { file: "a/land-fallback.js" },
    "src/app/Observatory.tsx": { file: "a/Observatory-main.js", css: ["a/stories.css"] },
    "src/app/ExplorerPanels.ts": { file: "a/ExplorerPanels-main.js" },
  };
}

const scriptBody = 'new Worker("/a/landWorker-hash.js")';
const built = (path) => (path === "/a/index-main.js" ? scriptBody : "content");

test("startup counts shared scripts and styles once and checks deferred assets", async () => {
  const { assets, opening, rendered } = await checkStartup(startup(), built);
  const scriptSize = gzipSync(scriptBody).length;
  const fileSize = gzipSync("content").length;
  assert.equal(opening, scriptSize + 2 * fileSize);
  assert.equal(rendered, scriptSize + 6 * fileSize);
  assert.deepEqual(
    assets,
    new Set([
      "/a/index-main.js",
      "/a/common.css",
      "/a/shared-util.js",
      "/a/Globe-main.js",
      "/a/globe-styles-main.css",
      "/a/three-vendor.js",
      "/a/landWorker-hash.js",
      "/a/land-fallback.js",
      "/a/Observatory-main.js",
      "/a/stories.css",
      "/a/ExplorerPanels-main.js",
    ]),
  );
});

test("startup rejects eager imports, missing dependencies and missing worker references", async () => {
  const eager = startup();
  eager.shared.imports = ["renderer"];
  await assert.rejects(checkStartup(eager, built), /index.html imports .*three-vendor/);
  const planner = startup();
  planner["planner.html"].imports = ["src/app/Observatory.tsx"];
  await assert.rejects(checkStartup(planner, built), /planner.html imports .*Observatory/);
  const broken = startup();
  delete broken.renderer;
  await assert.rejects(checkStartup(broken, built), /Missing build entry renderer/);
  await assert.rejects(
    checkStartup(startup(), () => ""),
    /Expected one land worker/,
  );
});

test("startup includes shared styles and worker code in the compressed limits", async () => {
  const large = randomBytes(700 * 1024);
  const enlarge = (file) => (path) => (path === file ? large : built(path));
  await assert.rejects(checkStartup(startup(), enlarge("/a/common.css")), /Live grew/);
  await assert.rejects(checkStartup(startup(), enlarge("/a/globe-styles-main.css")), /Live with globe grew/);
  await assert.rejects(checkStartup(startup(), enlarge("/a/landWorker-hash.js")), /Live with globe grew/);
});
