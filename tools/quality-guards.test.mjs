import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

function check(tool, files) {
  const cwd = mkdtempSync(join(tmpdir(), "eif-quality-"));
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
    "dist/index.html": '<link rel="stylesheet" href="/style.css">',
    "dist/style.css": ".known { color: gray; }",
    "src/Test.tsx": '<div className={mode === "wide" ? "known" : "missing"} />',
  };
  const result = check("dead-classes", files);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /missing\s+src\/Test\.tsx/);
  const valid = check("dead-classes", { ...files, "dist/style.css": ".known, .missing { color: gray; }" });
  assert.equal(valid.status, 0, valid.stderr);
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
