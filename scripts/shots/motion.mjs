// Motion: consecutive frames of one camera on the fake clock, then GIFs (real speed and a quarter,
// the reference on the left and the branch on the right) and a strip of 12 frames.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encodeGif, planGif } from './gif.mjs';
import { cellOf, grid, tile } from './sheet.mjs';
import { decodePng, encodePng } from './png.mjs';
import { decodeDataUrl, pageUrl } from './run.mjs';

const pad = n => String(n).padStart(4, '0');

/**
 * Renders `count` consecutive frames of `cam` at `fps` with the runner running at `speed` m/s,
 * after `warmup` frames so the gait is under way, into `dir/NNNN.png`. Returns the files and the ms.
 * A map's free cameras stand still and film what moves on its own (Landfall's water), or go to their
 * `move` ({ eye, at }) at a constant speed over the frames.
 */
export const renderFrames = async (browser, base, target, camName, opts, attempt = 0) => {
  const { count, fps, speed, warmup, size, set, keys, dir } = opts;
  // A Chrome restarted mid-run (browser.eval()) reloads the page from its start: the frames after
  // it were of a fresh runner (a first-person view with no weapon in hand yet, a cycle out of step).
  // The whole sequence is shot again instead.
  const restarts = browser.restarts;
  const again = () => {
    if (browser.restarts === restarts) {
      return undefined;
    }
    if (attempt >= 2) {
      throw new Error(`${camName}: Chrome kept dying mid-sequence`);
    }
    console.error(`${camName}: Chrome restarted mid-sequence, shooting it again`);
    return renderFrames(browser, base, target, camName, opts, attempt + 1);
  };
  if (!['model', 'map', 'scene', 'standin'].includes(target.kind)) {
    throw new Error('motion is for the character, map and scene targets');
  }
  const shot = target.cams[camName];
  const way = (from, to, t) => from.map((v, k) => v + (to[k] - v) * t);
  const at = i =>
    JSON.stringify(
      shot.move?.eye
        ? {
            ...shot,
            eye: way(shot.eye, shot.move.eye, i / Math.max(count - 1, 1)),
            at: way(shot.at, shot.move.at, i / Math.max(count - 1, 1)),
          }
        : shot,
    );
  const cam = at(0);
  await browser.load(pageUrl(base, target, size, set, keys));
  mkdirSync(dir, { recursive: true });
  await browser.eval(
    `window.shots.fps(${fps}), window.shots.reset(${JSON.stringify({ ...target.page.set, ...set })}, ${speed}), window.shots.render(${cam}, ${warmup}).length`,
  );
  const retry = again();
  if (retry) {
    return retry;
  }
  const t0 = Date.now();
  const files = [];
  for (let i = 0; i < count; i++) {
    const file = join(dir, `${pad(i)}.png`);
    const png = await browser.eval(`window.shots.render(${at(i)}, 1)`);
    const retry = again();
    if (retry) {
      return retry;
    }
    writeFileSync(file, decodeDataUrl(png));
    files.push(file);
  }
  return { files, ms: Date.now() - t0 };
};

const label = (kind, info) =>
  kind === 'ref'
    ? `REF ${info.name} ${info.sha.slice(0, 7)}`
    : `BRANCH ${info.sha.slice(0, 7)}${info.dirty ? ' DIRTY' : ''}`;

/** Side-by-side frame i: [ref, branch] stamped, as one image of `width` px (cropped to `box`, fractions of the frame). */
const pair = (sides, i, width, text, box) => {
  const tw = Math.floor(width / sides.length);
  return grid(
    [
      sides.map(s =>
        tile(cellOf(decodePng(readFileSync(s.files[i])), s.kind, { crop: box }), tw, [
          label(s.kind, s.info),
          text(i),
        ]),
      ),
    ],
    0,
  );
};

/**
 * Writes `<out>-1x.gif`, `<out>-0.25x.gif` and `<out>-strip.png` from `sides`
 * ([{ kind: 'ref' | 'branch', info, files }], ref first). `crop` ([x, y, w, h] in fractions of the
 * frame) shows that part of every frame, scaled up as the stills sheet does. Returns the paths.
 */
export const composeMotion = (sides, out, { fps, width = 800, crop }) => {
  const n = sides[0].files.length;
  const clip = i => `${out.split('/').at(-1)} F${i} T ${((i / fps) * 1000).toFixed(0)} MS`;
  const frames = Array.from({ length: n }, (_, i) => pair(sides, i, width, clip, crop));
  const paths = [];
  for (const [speed, name] of [
    [1, '1x'],
    [0.25, '0.25x'],
  ]) {
    const plan = planGif(n, fps, speed);
    const file = `${out}-${name}.gif`;
    writeFileSync(
      file,
      encodeGif(
        plan.map(p => frames[p.src]),
        plan.map(p => p.delay),
      ),
    );
    paths.push(file);
  }
  // The strip: 12 frames spread over the clip, 4 to a row, a block per side (ref above branch).
  const picks = Array.from({ length: Math.min(12, n) }, (_, k) =>
    Math.round((k * (n - 1)) / Math.max(1, Math.min(12, n) - 1)),
  );
  const tw = Math.floor((width - 10) / 4);
  const rows = [];
  for (const s of sides) {
    for (let r = 0; r < picks.length; r += 4) {
      rows.push(
        picks
          .slice(r, r + 4)
          .map(i =>
            tile(cellOf(decodePng(readFileSync(s.files[i])), s.kind, { crop }), tw, [
              label(s.kind, s.info),
              `F${i}`,
            ]),
          ),
      );
    }
  }
  const strip = `${out}-strip.png`;
  writeFileSync(strip, encodePng(grid(rows)));
  paths.push(strip);
  return paths;
};

/**
 * Composes again the motion run in `runDir` (see run.json `motion`) from its saved frames, with the
 * options of the command line (`crop`, `width`). Returns the paths.
 */
export const recomposeMotion = (runDir, run, { crop, width = 800 }) => {
  const { fps, cams } = run.motion;
  const paths = [];
  for (const name of cams) {
    const sides = [];
    for (const kind of run.ref ? ['ref', 'branch'] : ['branch']) {
      const dir = join(runDir, 'motion', name, kind);
      const files = readdirSync(dir)
        .filter(f => f.endsWith('.png'))
        .sort()
        .map(f => join(dir, f));
      sides.push({ kind, info: run[kind], files });
    }
    paths.push(...composeMotion(sides, join(runDir, name), { fps, width, crop }));
  }
  return paths;
};
