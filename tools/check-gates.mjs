// Check that verification and CI run the same real scripts with unambiguous command names.
import { globSync, readFileSync } from "node:fs";
import { report } from "./gate.mjs";

/*
 * pnpm commands that are not script shortcuts. `test`, `start`, `stop` and `restart` are left out on
 * purpose: pnpm runs the script for those, and `pnpm test` was watched running this suite.
 */
const PNPM_OWN = new Set([
  "add",
  "audit",
  "bin",
  "config",
  "create",
  "deploy",
  "dlx",
  "docs",
  "env",
  "exec",
  "fetch",
  "import",
  "init",
  "install",
  "licenses",
  "link",
  "list",
  "ls",
  "outdated",
  "pack",
  "patch",
  "prune",
  "publish",
  "rebuild",
  "remove",
  "root",
  "run",
  "server",
  "setup",
  "store",
  "unlink",
  "update",
  "why",
]);

const scripts = JSON.parse(readFileSync("package.json", "utf8")).scripts ?? {};
const ci = readFileSync(".github/workflows/ci.yml", "utf8");
/* Every workflow, not only the gate. A scheduled one names scripts too, and a typo there is invisible
   until the schedule fires. */
const workflows = globSync(".github/workflows/*.yml").map((f) => [f, readFileSync(f, "utf8")]);
const problems = [];

const named = (text) => [...text.matchAll(/pnpm (run )?([\w:-]+)/g)];

/* Neither installs anything nor gates anything: they are how a runner gets to the point of gating. */
const PLUMBING = new Set(["install", "exec", "dlx", "add"]);

const stepsIn = (text) => named(text).flatMap(([, run, name]) => (run || !PLUMBING.has(name) ? [name] : []));

/*
 * Deployment consumes the verified build; its release commands are not verification gates.
 */
const ciSteps = new Set();
for (const job of ci.split(/^ {2}(?=[\w-]+:\s*$)/m).slice(1)) {
  const [settings, steps] = job.split(/^ {4}steps:\s*$/m);
  if (settings.startsWith("deploy:") || /^ {4}if:/m.test(settings) || !steps) continue;
  for (const step of steps.split(/^ {6}- /m).slice(1)) {
    if (/^(?: {8})?if:/m.test(step)) continue;
    const command = /^(?: {8})?run: (pnpm .+)$/m.exec(step)?.[1];
    if (command) for (const script of stepsIn(command)) ciSteps.add(script);
  }
}
const verifySteps = new Set(stepsIn(scripts.verify ?? ""));

for (const name of stepsIn(scripts["verify:core"] ?? "")) {
  if (!scripts[name]) problems.push(`verify:core runs \`pnpm run ${name}\`, which is not a script`);
}
for (const name of verifySteps) {
  if (!scripts[name]) problems.push(`verify runs \`pnpm run ${name}\`, which is not a script`);
}
for (const [file, text] of workflows) {
  for (const name of stepsIn(text)) {
    if (!scripts[name]) problems.push(`${file} runs \`pnpm run ${name}\`, which is not a script`);
  }
}
for (const name of verifySteps) {
  if (!ciSteps.has(name)) problems.push(`verify runs \`${name}\` and ci.yml does not`);
}
for (const name of ciSteps) {
  if (!verifySteps.has(name)) problems.push(`ci.yml runs \`${name}\` and verify does not`);
}

/*
 * Every place a reader or a runner is told to invoke one of ours.
 *
 * Prose is not an instruction, only a fenced block is: a doc that warns bare `pnpm deploy` is a pnpm
 * builtin and will fail is the correct thing to write, and would otherwise be reported as the very
 * mistake it warns about. Scripts and workflows are scanned whole, because those run.
 */
const fencedOnly = (markdown) => [...markdown.matchAll(/```[\s\S]*?```/g)].map((m) => m[0]).join("\n");
const invocations = [
  ...Object.entries(scripts).map(([k, v]) => [`package.json ${k}`, v]),
  ...workflows,
  ...globSync("*.md").map((f) => [f, fencedOnly(readFileSync(f, "utf8"))]),
];
for (const [where, text] of invocations) {
  for (const [, run, name] of named(text)) {
    if (run || !PNPM_OWN.has(name) || !scripts[name]) continue;
    problems.push(
      `${where}: \`pnpm ${name}\` runs pnpm's own ${name}, not the script. Use \`pnpm run ${name}\`.`,
    );
  }
}

report("gate", problems);

console.log(`gates ok: verify and ci.yml run the same ${verifySteps.size} checks, none of them shadowed`);
