import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

function check(tool, files) {
  const cwd = mkdtempSync(join(tmpdir(), "meanwhile-quality-"));
  try {
    for (const [name, text] of Object.entries(files)) {
      const path = join(cwd, name);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
    }
    const path = fileURLToPath(new URL(`./${tool}.mjs`, import.meta.url));
    const result = spawnSync(process.execPath, [path], { cwd, encoding: "utf8", timeout: 5_000 });
    assert.ifError(result.error);
    return result;
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

test("a CSS comment cannot supply a property declaration", () => {
  const rule = ".known { color: var(--ink); }";
  const valid = check("check-css-vars", { "src/test.css": `:root { --ink: gray; }\n${rule}` });
  assert.equal(valid.status, 0, valid.stderr);
  const result = check("check-css-vars", { "src/test.css": `/* --ink: gray; */\n${rule}` });
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /--ink\s+src\/test\.css:2/);
});

test("conditional JSX classes are checked without treating the condition as a class", () => {
  const files = {
    "dist/index.html":
      '<script type="module" src="/app.js"></script><link rel="stylesheet" href="/style.css">',
    "dist/.vite/manifest.json": JSON.stringify({ "index.html": { file: "app.js", isEntry: true } }),
    "dist/style.css": ".known { color: gray; }",
    "src/Test.tsx": '<div className={mode === "wide" ? "known" : "missing"} />',
  };
  const result = check("dead-classes", files);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /missing\s+src\/Test\.tsx/);
  const valid = check("dead-classes", { ...files, "dist/style.css": ".known, .missing { color: gray; }" });
  assert.equal(valid.status, 0, valid.stderr);
});

test("only stylesheets reachable in the current build can supply a class", () => {
  const manifest = {
    "index.html": { file: "a/app.js", isEntry: true, dynamicImports: ["src/Story.tsx"] },
    "src/Story.tsx": { file: "a/story.js", imports: ["_shared.js"] },
    "_shared.js": { file: "a/shared.js", css: ["a/story.css"] },
  };
  const scan = (graph) =>
    check("dead-classes", {
      "dist/index.html":
        '<script type="module" src="/a/app.js"></script><link rel="stylesheet" href="/a/home.css">',
      "dist/.vite/manifest.json": JSON.stringify(graph),
      "dist/a/home.css": ".home { color: gray; }",
      "dist/a/story.css": ".story { color: gray; }",
      "src/Story.tsx": '<div className="home story" />',
    });

  const reachable = scan(manifest);
  assert.equal(reachable.status, 0, reachable.stderr);
  const orphaned = scan({ ...manifest, "index.html": { file: "a/app.js", isEntry: true } });
  assert.equal(orphaned.status, 1, orphaned.stderr);
  assert.match(orphaned.stderr, /story\s+src\/Story\.tsx/);
  const stale = scan({ ...manifest, "index.html": { file: "a/previous.js", isEntry: true } });
  assert.equal(stale.status, 2, stale.stderr);
  assert.match(stale.stderr, /manifest entry does not match/);
});

test("conditional CI jobs and steps cannot supply an unconditional verification gate", () => {
  const header = "jobs:\n  check:\n";
  const run = "    steps:\n      - run: pnpm run verify:core\n";
  const manifest = JSON.stringify({ scripts: { verify: "pnpm run verify:core", "verify:core": "true" } });
  const verify = (workflow) =>
    check("check-gates", { "package.json": manifest, ".github/workflows/ci.yml": workflow });
  const valid = verify(header + run);
  assert.equal(valid.status, 0, valid.stderr);
  for (const workflow of [header + "    if: false\n" + run, header + run + "        if: false\n"]) {
    const result = verify(workflow);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /verify runs `verify:core` and ci\.yml does not/);
  }
});

test("an explicit pnpm run cannot hide a missing script behind a builtin name", () => {
  const result = check("check-gates", {
    "package.json": JSON.stringify({ scripts: {} }),
    ".github/workflows/ci.yml": "jobs:\n",
    ".github/workflows/scheduled.yml": "jobs:\n  sample:\n    steps:\n      - run: pnpm run exec\n",
  });
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /scheduled\.yml runs `pnpm run exec`, which is not a script/);
});

test("a standalone stylesheet must be referenced by a reachable script", () => {
  const scan = (source) =>
    check("dead-classes", {
      "dist/index.html": '<link href="/a/base.css"><script src="/a/start.js"></script>',
      "dist/.vite/manifest.json": JSON.stringify({
        "index.html": { file: "a/start.js", isEntry: true },
        "src/scene.css": { file: "a/scene.css" },
        "src/orphan.ts": { file: "a/orphan.js" },
      }),
      "dist/a/base.css": ".base{}",
      "dist/a/scene.css": ".reading{}",
      "dist/a/orphan.js": 'load(["a/scene.css"])',
      "dist/a/start.js": source,
      "src/scene.tsx": '<div className="reading" />',
    });
  const valid = scan('load(["a/scene.css"])');
  assert.equal(valid.status, 0, valid.stderr);
  assert.match(valid.stdout, /1 tokens from 1 files in 2 stylesheets/);
  const orphaned = scan("load([])");
  assert.equal(orphaned.status, 1);
  assert.match(orphaned.stderr, /reading/);
});
