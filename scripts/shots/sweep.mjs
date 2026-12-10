// `--sweep CONST=v1,v2`: renders the cameras once per value of one `export const` of src/, by
// rewriting its initializer in the working tree and restoring the file afterwards (also on error and
// SIGINT). Values are separated by `;` when the text has one (needed for arrays, whose items use
// commas: `STAND=[0.1,-0.2];[0.3,0.4]`), else by `,`.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** `NAME=v1,v2` as { name, values }. */
export const parseSweep = text => {
  const at = text.indexOf('=');
  const name = text.slice(0, at).trim();
  if (at < 1 || !/^[A-Za-z_$][\w$]*$/.test(name)) {
    throw new Error(`--sweep wants CONST=v1,v2 (or v1;v2 for arrays), not ${text}`);
  }
  const rest = text.slice(at + 1);
  const values = (rest.includes(';') ? rest.split(';') : rest.split(','))
    .map(v => v.trim())
    .filter(Boolean);
  if (values.length < 1) {
    throw new Error(`--sweep ${name} has no value`);
  }
  return { name, values };
};

const SKIP = new Set(['node_modules', 'voice']);

/** The files under `dir` (relative to nothing) that are sources: .ts, .tsx and .mjs, no tests. */
const sources = dir =>
  readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      return SKIP.has(e.name) ? [] : sources(p);
    }
    return /\.(ts|tsx|mjs)$/.test(e.name) && !/\.test\./.test(e.name) ? [p] : [];
  });

const declaration = name =>
  new RegExp(`^export const ${name.replace(/\$/g, '\\$')}\\b[^=\\n]*=`, 'm');

/** The one file of src/ that declares `export const <name>`; `file` (under root) names it. Throws on 0 or more than 1. */
export const locateConstant = (root, name, file) => {
  if (file) {
    const path = join(root, file);
    if (!declaration(name).test(readFileSync(path, 'utf8'))) {
      throw new Error(`${file} has no \`export const ${name}\``);
    }
    return path;
  }
  const found = sources(join(root, 'src')).filter(f =>
    declaration(name).test(readFileSync(f, 'utf8')),
  );
  if (found.length !== 1) {
    throw new Error(
      found.length
        ? `\`export const ${name}\` is in ${found.length} files (${found.map(f => relative(root, f)).join(', ')}); pass --file`
        : `no \`export const ${name}\` under src/; pass --file if it lives elsewhere`,
    );
  }
  return found[0];
};

/** [start, end) of the initializer of `export const <name>`: after the `=`, up to its `;` at depth 0. */
export const initializer = (source, name) => {
  const m = declaration(name).exec(source);
  if (!m) {
    throw new Error(`no \`export const ${name}\``);
  }
  const start = m.index + m[0].length;
  let depth = 0;
  for (let i = start; i < source.length; i++) {
    const c = source[i];
    if (c === '"' || c === "'" || c === '`') {
      for (i++; i < source.length && source[i] !== c; i++) {
        i += source[i] === '\\' ? 1 : 0;
      }
    } else if (c === '/' && source[i + 1] === '/') {
      i = source.indexOf('\n', i) - 1;
    } else if (c === '/' && source[i + 1] === '*') {
      i = source.indexOf('*/', i) + 1;
    } else if ('([{'.includes(c)) {
      depth++;
    } else if (')]}'.includes(c)) {
      depth--;
    } else if (c === ';' && depth === 0) {
      return [start, i];
    }
  }
  throw new Error(`the initializer of ${name} has no closing ;`);
};

/** `source` with the initializer of `export const <name>` replaced by `value` (one space after the `=`). */
export const rewrite = (source, name, value) => {
  const [a, b] = initializer(source, name);
  return `${source.slice(0, a)} ${value}${source.slice(b)}`;
};

/**
 * Runs `each(value, i)` once per value with the constant rewritten in `file`, and puts the file back
 * byte for byte afterwards: on success, on error and on SIGINT/SIGTERM (the handler restores; the
 * caller's own handler exits).
 */
export const sweepConstant = async (file, name, values, each) => {
  const original = readFileSync(file, 'utf8');
  const restore = () => writeFileSync(file, original);
  process.on('SIGINT', restore);
  process.on('SIGTERM', restore);
  try {
    for (let i = 0; i < values.length; i++) {
      writeFileSync(file, rewrite(original, name, values[i]));
      await each(values[i], i);
    }
  } finally {
    restore();
    process.off('SIGINT', restore);
    process.off('SIGTERM', restore);
  }
};
