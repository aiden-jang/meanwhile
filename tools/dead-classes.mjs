// Check referenced classes against the built CSS, including generated utilities.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const ROOT = process.cwd();
const DIST = join(ROOT, "dist");

function localAssets(html, pattern) {
  const base = "https://build.invalid";
  return [...html.matchAll(pattern)].flatMap(([, reference]) => {
    const url = new URL(reference, base);
    return url.origin === base ? [url.pathname.slice(1)] : [];
  });
}

function stylesheetPaths() {
  const html = readFileSync(join(DIST, "index.html"), "utf8");
  const manifest = JSON.parse(readFileSync(join(DIST, ".vite", "manifest.json"), "utf8"));
  const scripts = localAssets(html, /<script\b[^>]*\bsrc=["']([^"']+)["']/g);
  const entry = manifest["index.html"];
  if (!entry?.isEntry || !scripts.includes(entry.file))
    throw new Error("The Vite manifest entry does not match dist/index.html.");

  const links = localAssets(html, /<link\b[^>]*\bhref=["']([^"']+)["']/g);
  const styles = new Set(links.filter((file) => file.endsWith(".css")));
  if (styles.size === 0) throw new Error("dist/index.html links no stylesheet.");

  // Orphaned files can mask missing classes if the build directory still holds an older stylesheet.
  const cssAssets = new Set(
    Object.values(manifest)
      .map((entry) => entry.file)
      .filter((f) => f.endsWith(".css")),
  );
  const visited = new Set();
  function visit(key) {
    if (visited.has(key)) return;
    visited.add(key);
    const chunk = manifest[key];
    if (!chunk) throw new Error(`The Vite manifest is missing ${key}.`);
    if (chunk.file.endsWith(".css")) styles.add(chunk.file);
    // Vite can lift a standalone CSS import into the script’s preload table, outside dynamicImports.
    if (cssAssets.size && chunk.file.endsWith(".js")) {
      const script = readFileSync(join(DIST, chunk.file), "utf8");
      for (const [, file] of script.matchAll(/"([^"\\\s]+\.css)"/g)) {
        if (cssAssets.has(file)) styles.add(file);
      }
    }
    for (const file of chunk.css ?? []) styles.add(file);
    for (const dependency of [...(chunk.imports ?? []), ...(chunk.dynamicImports ?? [])]) visit(dependency);
  }
  visit("index.html");
  return styles;
}

// Selectors come out escaped (`.hover\:bg-deck`, `.pb-\[1rem\]`); unescaping returns the source token.
const emitted = new Set();
let styles;
try {
  styles = stylesheetPaths();
  for (const file of styles) {
    const css = readFileSync(join(DIST, file), "utf8");
    for (const m of css.matchAll(/\.((?:\\.|[^\\\s.,:>~+()[\]{}'"#])+)/g)) {
      emitted.add(m[1].replace(/\\(.)/g, "$1"));
    }
  }
} catch (error) {
  console.error(`${error.message}\nRun pnpm run build before checking emitted CSS.`);
  process.exit(2);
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
          used.get(token).add(file.slice(ROOT.length + 1).replaceAll("\\", "/"));
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
}

const dead = [...used].filter(([token]) => !emitted.has(token)).sort();
if (dead.length === 0) {
  console.log(
    `No dead classes. ${used.size} tokens from ${files.length} files in ${styles.size} stylesheets.`,
  );
  process.exit(0);
}
console.error(`${dead.length} class name(s) produce no CSS:\n`);
for (const [token, files] of dead) console.error(`  ${token.padEnd(36)} ${[...files].sort().join(", ")}`);
process.exit(1);
