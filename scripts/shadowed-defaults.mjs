// Fails when a function's default-parameter initializer names an identifier that the same function's
// body redeclares (const, let, var, function or class, at any block depth). Terser 5.51 binds such a
// default to the body's local: `(t = S) => { const S = t; return S }` is rewritten so the default reads
// the local, and the built game breaks while an unminified build works (palette() in the skin did).
// The fix is to rename the local. Tests are not scanned.
// The parser is Rolldown's (it ships with Vite, which builds the game): the `typescript` package is
// the native compiler since 7.0 and has no JavaScript AST API.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseAst } from 'rolldown/parseAst';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FUNCTIONS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);

const children = node =>
  Object.entries(node).flatMap(([key, value]) =>
    key === 'typeAnnotation' || key === 'returnType' || key === 'typeParameters'
      ? []
      : Array.isArray(value)
        ? value.filter(v => v && typeof v.type === 'string')
        : value && typeof value.type === 'string'
          ? [value]
          : [],
  );

// Every identifier a pattern binds: `a`, `{ a, b: [c] }`, `[a = 1, ...rest]`.
const bound = pattern => {
  if (!pattern) {
    return [];
  }
  switch (pattern.type) {
    case 'Identifier':
      return [pattern.name];
    case 'AssignmentPattern':
      return bound(pattern.left);
    case 'RestElement':
      return bound(pattern.argument);
    case 'ArrayPattern':
      return pattern.elements.flatMap(bound);
    case 'ObjectPattern':
      return pattern.properties.flatMap(p => bound(p.type === 'RestElement' ? p : p.value));
    default:
      return [];
  }
};

// Names declared in a function's own body: nested functions are other scopes, but their names are ours.
const declared = (node, names = new Set()) => {
  if (node.type === 'VariableDeclaration') {
    node.declarations.forEach(d => bound(d.id).forEach(n => names.add(n)));
  }
  if ((node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration') && node.id) {
    names.add(node.id.name);
  }
  if (!FUNCTIONS.has(node.type)) {
    children(node).forEach(c => declared(c, names));
  }
  return names;
};

// Identifiers read by an initializer (not `.prop` names nor `{ key: ... }` keys).
const read = (node, names = new Set(), parent = null) => {
  const isName =
    node.type === 'Identifier' &&
    !(parent?.type === 'MemberExpression' && parent.property === node && !parent.computed) &&
    !(parent?.type === 'Property' && parent.key === node && !parent.computed && !parent.shorthand);
  if (isName) {
    names.add(node.name);
  }
  children(node).forEach(c => read(c, names, node));
  return names;
};

// The default initializers of one parameter (nested patterns included).
const defaults = (pattern, out = []) => {
  if (pattern.type === 'AssignmentPattern') {
    out.push(pattern.right);
    defaults(pattern.left, out);
  } else {
    children(pattern).forEach(c => defaults(c, out));
  }
  return out;
};

// [{ line, name }] for each shadowed default in `text`; `file` picks the language by its extension.
export const shadowedDefaults = (text, file = 'x.ts') => {
  const lang = file.endsWith('.ts') ? 'ts' : 'js';
  const found = [];
  const visit = node => {
    if (FUNCTIONS.has(node.type) && node.body) {
      const used = new Set();
      node.params.forEach(p => defaults(p).forEach(d => read(d, used)));
      const own = node.body.type === 'BlockStatement' ? declared(node.body) : new Set();
      for (const name of used) {
        if (own.has(name)) {
          found.push({ line: text.slice(0, node.start).split('\n').length, name });
        }
      }
    }
    children(node).forEach(visit);
  };
  parseAst(text, { lang }, file).body.forEach(visit);
  return found;
};

const walk = dir =>
  readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = (
    process.argv.length > 2
      ? process.argv.slice(2)
      : walk(join(ROOT, 'src')).filter(f => f.endsWith('.ts'))
  ).filter(f => !f.endsWith('.test.ts') && !/\/voice\/(mp3|opus|cast-mp3|cast-opus)\.ts$/.test(f));
  const bad = files.flatMap(f =>
    shadowedDefaults(readFileSync(f, 'utf8'), f).map(
      ({ line, name }) =>
        `${relative(ROOT, f)}:${line}: default parameter reads "${name}", which the body redeclares`,
    ),
  );
  if (bad.length > 0) {
    console.error(`${bad.join('\n')}\nTerser binds such a default to the local: rename the local.`);
    process.exit(1);
  }
  console.log(`shadowed-defaults: ${files.length} files, none`);
}
