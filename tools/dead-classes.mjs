// Check referenced classes against the built CSS, including generated utilities.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const ROOT = process.cwd();
const DIST = join(ROOT, "dist");

/*
 * The stylesheet index.html actually links, resolved from the href rather than guessed at. This
 * build writes its assets to `a/`, not `assets/`, and picking the first `.css` out of the folder
 * means auditing a stale file whenever a previous build's output is still sitting there.
 */
let href;
try {
  href = /<link[^>]+href=["']([^"']+\.css)["']/.exec(readFileSync(join(DIST, "index.html"), "utf8"))?.[1];
} catch {
  console.error("No dist/ found. Run the build first:\n  pnpm run build");
  process.exit(2);
}
if (!href) {
  console.error("dist/index.html links no stylesheet. Did the build finish?");
  process.exit(2);
}
const css = readFileSync(join(DIST, href.replace(/^\//, "")), "utf8");

// Selectors come out escaped (`.hover\:bg-deck`, `.pb-\[1rem\]`); unescaping returns the source token.
const emitted = new Set();
for (const m of css.matchAll(/\.((?:\\.|[^\\\s.,:>~+()[\]{}'"#])+)/g)) {
  emitted.add(m[1].replace(/\\(.)/g, "$1"));
}

function sources(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry) && !/\.test\./.test(entry) ? [path] : [];
  });
}

function* classText(expression) {
  if (!expression) return;
  if (ts.isStringLiteralLike(expression)) yield expression.text;
  else if (ts.isJsxExpression(expression)) yield* classText(expression.expression);
  else if (ts.isParenthesizedExpression(expression)) yield* classText(expression.expression);
  else if (ts.isConditionalExpression(expression)) {
    yield* classText(expression.whenTrue);
    yield* classText(expression.whenFalse);
  } else if (ts.isTemplateExpression(expression)) {
    yield expression.head.text;
    for (const span of expression.templateSpans) {
      yield* classText(span.expression);
      yield span.literal.text;
    }
  } else if (ts.isBinaryExpression(expression)) {
    const op = expression.operatorToken.kind;
    if (op === ts.SyntaxKind.AmpersandAmpersandToken) yield* classText(expression.right);
    if (op === ts.SyntaxKind.BarBarToken || op === ts.SyntaxKind.QuestionQuestionToken) {
      yield* classText(expression.left);
      yield* classText(expression.right);
    }
  }
}

const used = new Map();
const files = sources(join(ROOT, "src"));
for (const file of files) {
  const src = readFileSync(file, "utf8");
  if (!src.includes("className")) continue;
  const tree = ts.createSourceFile(file, src, ts.ScriptTarget.Latest);
  function visit(node) {
    if (ts.isJsxAttribute(node) && node.name.getText(tree) === "className") {
      for (const chunk of classText(node.initializer)) {
        for (const token of chunk.split(/\s+/)) {
          if (!token || token.includes("$") || token.includes("{")) continue;
          if (!used.has(token)) used.set(token, new Set());
          used.get(token).add(file.slice(ROOT.length + 1));
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
}

const dead = [...used].filter(([token]) => !emitted.has(token)).sort();
if (dead.length === 0) {
  console.log(`No dead classes. ${used.size} tokens from ${files.length} files, all present in ${href}.`);
  process.exit(0);
}
console.error(`${dead.length} class name(s) produce no CSS:\n`);
for (const [token, files] of dead) console.error(`  ${token.padEnd(36)} ${[...files].sort().join(", ")}`);
process.exit(1);
