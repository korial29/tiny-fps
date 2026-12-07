// The source files' run-time import graph, shared by the lint scripts (cycles.mjs, lazy.mjs).
// A static import that only brings types (`import type`, `export type`, or a clause whose every
// name is `type`) is erased by the compiler, so it makes no edge at run time and is skipped.
// Dynamic `import()` makes no edge either: it is how a chunk is loaded on demand; its targets are
// listed apart, in `lazy`. Tests are not scanned. No dependency: a regex over the import lines.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../src');

const walk = dir =>
  readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

const onlyTypes = clause => {
  const names = clause.trim().match(/^\{([^}]*)\}$/)?.[1];
  const items =
    names
      ?.split(',')
      .map(s => s.trim())
      .filter(Boolean) ?? [];
  return items.length > 0 && items.every(s => s.startsWith('type '));
};

/**
 * Reads `src`: `files` (absolute paths), `graph` (each file to the files it imports at run time)
 * and `lazy` (the files some `import()` loads on demand, each to the files that load it).
 */
export const readGraph = () => {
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
  const graph = new Map();
  const lazy = new Map();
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
    for (const [, spec] of text.matchAll(/\bimport\(\s*['"](\.[^'"]*)['"]\s*\)/g)) {
      const to = target(file, spec);
      if (to) {
        lazy.set(to, [...(lazy.get(to) ?? []), file]);
      }
    }
    graph.set(file, deps);
  }
  return { files, graph, lazy };
};
