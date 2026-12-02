// Enforce module and local-state budgets; existing exceptions may only shrink.
import { globSync, readFileSync } from "node:fs";
import { report } from "./gate.mjs";

const MAX_LINES = 400;
const MAX_STATE = 12;

// Existing exceptions are pinned and must shrink with their files.
const ALREADY_OVER = {
  "src/App.tsx": { lines: 1183, state: 8 },
  "src/globe/Globe.tsx": { lines: 565 },
  "src/globe/scene.ts": { lines: 589 },
  "src/app/MagnitudeFilter.tsx": { lines: 530 },
  "src/geo/land.ts": { lines: 477 },
  "src/app/Timeline.tsx": { lines: 442 },
  "src/app/format.ts": { lines: 433 },
};

// Test cases include fixtures and exercise several call paths together, so their length has a different purpose.
const files = globSync("{src,tools,worker,analytics}/**/*.{ts,tsx,mjs}").filter(
  (f) => !/\.(test|spec)\.(?:tsx?|mjs)$/.test(f),
);
const problems = [];

for (const file of files) {
  const source = readFileSync(file, "utf8");
  // Counted the way `wc -l` counts, so the number here is the number a person reads off the file.
  const lines = source.split("\n").length - (source.endsWith("\n") ? 1 : 0);
  // useState in a component, not every hook: a count of these is how much one file keeps track of.
  const state = (source.match(/\buseState[(<]/g) ?? []).length;
  const allowed = ALREADY_OVER[file] ?? {};
  const lineCap = allowed.lines ?? MAX_LINES;
  const stateCap = allowed.state ?? MAX_STATE;

  if (lines > lineCap) problems.push(`${file} is ${lines} lines, over ${lineCap}`);
  if (state > stateCap) problems.push(`${file} holds ${state} pieces of state, over ${stateCap}`);

  if (!ALREADY_OVER[file]) continue;
  if (lines <= MAX_LINES && state <= MAX_STATE) {
    problems.push(`${file} is under the ceiling now: drop it from ALREADY_OVER`);
  } else {
    if (allowed.lines !== undefined && lines < allowed.lines) {
      problems.push(`${file} is down to ${lines} lines: lower its ALREADY_OVER entry from ${allowed.lines}`);
    }
    if (allowed.state !== undefined && state < allowed.state) {
      problems.push(`${file} is down to ${state} state: lower its ALREADY_OVER entry from ${allowed.state}`);
    }
  }
}

for (const file of Object.keys(ALREADY_OVER)) {
  if (!files.includes(file)) problems.push(`${file} is listed as being decomposed but does not exist`);
}

report("size", problems);

const decomposing = Object.keys(ALREADY_OVER).length;
console.log(
  `size ok: ceiling ${MAX_LINES} lines / ${MAX_STATE} state` +
    (decomposing > 0 ? `, with ${decomposing} file(s) still being decomposed` : ""),
);
