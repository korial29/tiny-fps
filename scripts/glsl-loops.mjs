// Fails on a GLSL `for` loop whose bound is not a compile-time constant. A loop bounded by a uniform
// or a varying cost up to 28 ms a frame on the Mac's Metal backend (the vision's `i<Vn-1`, #612);
// the fix is a constant bound with a `break` (`for(int i=0;i<16;i++){if(i>=Vn-1)break;`).
// Shaders are template strings in .ts files, so every `for(int` / `for(float` header in src is read
// (a TypeScript loop never declares its counter with a GLSL type). A bound may be made of:
//   - number literals;
//   - `${NAME}`, a TypeScript constant: resolved to the number literal it is declared with
//     (`const NAME = 16`) in any source file, or the lint fails;
//   - a name the shader declares `const int NAME = ...;` or `#define NAME ...`, anywhere in src;
// joined by + - * / and parentheses. Anything else (a uniform, `int(f.w)`, a function call) fails.
// Tests are not scanned.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LOOP = /\bfor\s*\(\s*(?:int|uint|float)\s+(\w+)\s*=([^;]*);([^;]*);/g;
const NUMBER = /^\d+(\.\d*)?$/;

// Loops known to have a bound read at run time, kept after a constant bound with a `break` (the way
// #612 and #706 fixed theirs) was measured and gained nothing clear. Each entry is the file and the
// loop header's text.
// - vert.ts's loop over a skin vertex's face-channel records (k()), `j<int(f.w)`, f.w read from the
//   skin's texture: at most CHANNELS (32) records a vertex. Measured 2026-12-11 (npm run perf,
//   highline, --ref 6b49ee03) against `for(int j=0;j<32;j++){if(j>=fn)break;`: GPU -0.15 to -0.53 ms
//   on 7 of 8 spots and +0.17 ms on the ninja close; xeno close 10.73 -> 10.30, far 8.22 -> 7.69,
//   crowd 11.08 -> 10.93. The rounds disagree by 0.5 ms or more, so it is within the noise: kept.
const KNOWN = [['src/client/render/shader/vert.ts', 'for(int j=0;j<int(f.w);']];

/** The names `text` declares constant: `const int N = ..;`, `#define N ..`, and TS `const N = <number>`. */
export const constants = text => {
  const shader = new Set();
  const numbers = new Set();
  for (const m of text.matchAll(/\bconst\s+(?:int|uint|float)\s+(\w+)\s*=/g)) {
    shader.add(m[1]);
  }
  for (const m of text.matchAll(/^\s*#define\s+(\w+)\b/gm)) {
    shader.add(m[1]);
  }
  for (const m of text.matchAll(/\bconst\s+(\w+)(?:\s*:\s*number)?\s*=\s*\d+(?:\.\d+)?\s*;/g)) {
    numbers.add(m[1]);
  }
  return { shader, numbers };
};

/**
 * The loops in `text` whose bound is not constant, as { line, loop, why }. `known` has the names
 * declared constant across the sources (constants()); the TS constants are the ones of its `numbers`.
 */
export const glslLoops = (text, known = constants(text)) => {
  const found = [];
  for (const m of text.matchAll(LOOP)) {
    const [loop, counter, , cond] = m;
    // `i<B`, `i<=B`, `i!=B`, or `B>i`: the side that is not the counter.
    const sides = cond.split(/<=|>=|!=|<|>/).map(s => s.trim());
    const bound = sides.length == 2 ? sides.find(s => s != counter) : undefined;
    const bad = why =>
      found.push({ line: text.slice(0, m.index).split('\n').length, loop: loop.trim(), why });
    if (bound === undefined || sides.length != 2) {
      bad('the condition is not a comparison of the counter with a bound');
      continue;
    }
    const tokens = bound
      .replace(/\$\{\s*(\w+)\s*\}/g, (_, name) => (known.numbers.has(name) ? '0' : `?${name}`))
      .split(/[-+*/()\s]+/)
      .filter(Boolean);
    const open = tokens.find(t => !NUMBER.test(t) && !known.shader.has(t));
    if (open !== undefined) {
      bad(
        open.startsWith('?')
          ? `\${${open.slice(1)}} is not a TypeScript constant declared with a number`
          : `"${open}" is not a literal, a shader const or a #define`,
      );
    }
  }
  return found;
};

const walk = dir =>
  readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = walk(join(ROOT, 'src')).filter(
    f =>
      f.endsWith('.ts') &&
      !f.endsWith('.test.ts') &&
      !/\/voice\/(mp3|opus|cast-mp3|cast-opus)\.ts$/.test(f),
  );
  const texts = files.map(f => [f, readFileSync(f, 'utf8')]);
  const known = { shader: new Set(), numbers: new Set() };
  for (const [, text] of texts) {
    const c = constants(text);
    c.shader.forEach(n => known.shader.add(n));
    c.numbers.forEach(n => known.numbers.add(n));
  }
  const bad = texts.flatMap(([f, text]) =>
    glslLoops(text, known)
      .filter(({ loop }) => !KNOWN.some(([k, l]) => relative(ROOT, f) == k && loop == l))
      .map(({ line, loop, why }) => `${relative(ROOT, f)}:${line}: ${loop} ${why}`),
  );
  if (bad.length > 0) {
    console.error(
      `${bad.join('\n')}\nBound a GLSL loop by a constant and \`break\` on the uniform (see scripts/glsl-loops.mjs).`,
    );
    process.exit(1);
  }
  console.log(`glsl-loops: ${files.length} files, none`);
}
