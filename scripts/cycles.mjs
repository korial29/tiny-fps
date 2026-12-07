// Fails when the source files import each other in a loop that survives the build.
// A static import that only brings types (`import type`, `export type`, or a clause whose every
// name is `type`) is erased by the compiler, so it makes no loop at run time and is skipped.
// Dynamic `import()` is skipped too: it is how a chunk is loaded on demand. Tests are not scanned.
// No dependency: a regex over the import lines, then Tarjan's strongly connected components.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../src');

// Loops allowed on purpose, each as the sorted list of its files (paths from src/) and the reason.
// None today: add one here only when a loop cannot be broken by moving shared constants or types
// into a `constants.ts` / `types.ts` that the others import.
const ALLOWED = [];

const walk = dir =>
  readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

// The generated Base64 payloads import nothing and are large: leave them unread.
const files = walk(SRC).filter(
  f =>
    f.endsWith('.ts') &&
    !f.endsWith('.test.ts') &&
    !/\/voice\/(mp3|opus|cast-mp3|cast-opus)\.ts$/.test(f),
);
const known = new Set(files);
const target = (from, spec) => {
  const base = resolve(dirname(from), spec);
  return [`${base}.ts`, `${base}/index.ts`].find(c => known.has(c));
};
const onlyTypes = clause => {
  const names = clause.trim().match(/^\{([^}]*)\}$/)?.[1];
  const items =
    names
      ?.split(',')
      .map(s => s.trim())
      .filter(Boolean) ?? [];
  return items.length > 0 && items.every(s => s.startsWith('type '));
};

const graph = new Map();
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const deps = new Set();
  for (const [, , type, clause, spec] of text.matchAll(
    /^(import|export)\s+(type\s+)?([^;]*?)\s*from\s*['"](\.[^'"]*)['"]/gms,
  )) {
    if (type || onlyTypes(clause)) {
      continue;
    }
    const to = target(file, spec);
    if (to) {
      deps.add(to);
    }
  }
  for (const [, spec] of text.matchAll(/^import\s+['"](\.[^'"]*)['"]/gm)) {
    const to = target(file, spec);
    if (to) {
      deps.add(to);
    }
  }
  graph.set(file, deps);
}

let counter = 0;
const stack = [];
const open = new Set();
const index = new Map();
const low = new Map();
const loops = [];
const visit = v => {
  index.set(v, counter);
  low.set(v, counter++);
  stack.push(v);
  open.add(v);
  for (const w of graph.get(v)) {
    if (!index.has(w)) {
      visit(w);
      low.set(v, Math.min(low.get(v), low.get(w)));
    } else if (open.has(w)) {
      low.set(v, Math.min(low.get(v), index.get(w)));
    }
  }
  if (low.get(v) !== index.get(v)) {
    return;
  }
  const loop = [];
  let w;
  do {
    w = stack.pop();
    open.delete(w);
    loop.push(relative(SRC, w));
  } while (w !== v);
  if (loop.length > 1 || graph.get(v).has(v)) {
    loops.push(loop.sort());
  }
};
for (const file of files) {
  if (!index.has(file)) {
    visit(file);
  }
}

const allowed = new Set(ALLOWED.map(a => a.files.join('\n')));
const bad = loops.filter(l => !allowed.has(l.join('\n')));
for (const loop of bad) {
  console.log(`FAIL import cycle:\n  ${loop.join('\n  ')}`);
}
if (bad.length) {
  process.exit(1);
}
console.log(`ok: no import cycle in ${files.length} files (${loops.length} allowed)`);
