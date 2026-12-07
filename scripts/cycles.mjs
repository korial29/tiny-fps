// Fails when the source files import each other in a loop that survives the build: the run-time
// import graph (graph.mjs, type-only imports and `import()` left out), then Tarjan's strongly
// connected components.
import { relative } from 'node:path';
import { SRC, readGraph } from './graph.mjs';

// Loops allowed on purpose, each as the sorted list of its files (paths from src/) and the reason.
// None today: add one here only when a loop cannot be broken by moving shared constants or types
// into a `constants.ts` / `types.ts` that the others import.
const ALLOWED = [];

const { files, graph } = readGraph();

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
