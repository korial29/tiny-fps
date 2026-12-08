// Contact sheets: the renders of a run composed into ONE PNG, before and after side by side per
// camera, each tile stamped with its label, git short sha (and "dirty") and render time.
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { stamp } from './font.mjs';
import { blank, decodePng, encodePng, paste, resize } from './png.mjs';
import { sourceMtime } from './git.mjs';

const readPng = file => decodePng(readFileSync(file));
const LABEL = { back: [0, 0, 0] };

/** A tile: the picture scaled to `w`, with `lines` of label stamped on its top left corner. */
export const tile = (img, w, lines) => {
  const t = resize(img, w, Math.round((img.h * w) / img.w));
  lines.forEach((text, i) => stamp(t, text, 5, 5 + i * 11, { ...LABEL, scale: 1 }));
  return t;
};

/** Lays `rows` (arrays of tiles of one size) out on a `gap` px dark grid; returns an image. */
export const grid = (rows, gap = 2) => {
  const [tw, th] = [rows[0][0].w, rows[0][0].h];
  const cols = Math.max(...rows.map(r => r.length));
  const img = blank(
    cols * tw + (cols + 1) * gap,
    rows.length * th + (rows.length + 1) * gap,
    [24, 26, 30],
  );
  rows.forEach((row, y) =>
    row.forEach((t, x) => paste(img, t, gap + x * (tw + gap), gap + y * (th + gap))),
  );
  return img;
};

/** Throws when a render is older than the sources it should show (the stale-render bug). */
export const assertFresh = (root, files) => {
  const src = sourceMtime(root);
  for (const f of files) {
    if (statSync(f).mtimeMs < src) {
      throw new Error(
        `stale render ${f}: older than the sources (modified after it was taken). Render again.`,
      );
    }
  }
};

/**
 * Builds <runDir>/sheet.png from run.json (see cli.mjs) and returns its path. A row per camera:
 * ref then branch when the run has a ref, else tiles two to a row. Refuses a stale branch render.
 */
export const buildSheet = (runDir, root, { width = 800 } = {}) => {
  const run = JSON.parse(readFileSync(join(runDir, 'run.json'), 'utf8'));
  const names = Object.keys(run.branch.ms);
  assertFresh(
    root,
    names.map(n => join(runDir, 'branch', `${n}.png`)),
  );
  const gap = 2;
  const tw = Math.floor((width - 3 * gap) / 2);
  const side = (kind, name) => {
    const info = run[kind];
    const head =
      kind === 'ref'
        ? `REF ${info.name} ${info.sha.slice(0, 7)}`
        : `BRANCH ${info.sha.slice(0, 7)}${info.dirty ? ' DIRTY' : ''}`;
    return tile(readPng(join(runDir, kind, `${name}.png`)), tw, [
      head,
      `${run.target}/${name}  ${info.ms[name]} MS`,
    ]);
  };
  const rows = [];
  if (run.ref) {
    for (const n of names) {
      rows.push([side('ref', n), side('branch', n)]);
    }
  } else {
    for (let i = 0; i < names.length; i += 2) {
      rows.push(names.slice(i, i + 2).map(n => side('branch', n)));
    }
  }
  const file = join(runDir, 'sheet.png');
  writeFileSync(file, encodePng(grid(rows, gap)));
  return file;
};
