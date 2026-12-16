// Popping of a turning view:
// `node scripts/shots/pops.mjs <motion run dir> [--hands cam:bare] [--centre 0.2]`.
//
// For each pair of consecutive frames of a motion run (npm run shots -- --frames N), finds the
// whole-pixel shift that best lays the earlier frame on the later one, and counts the pixels still
// different after it (a channel moved by more than 8 of 255, diff.mjs's threshold): what a turn
// re-rasterizes instead of carrying along, the pixel mode's crawl and pop (render/pixel/turn.ts).
// The pixels the shift brings in, and a border of BORDER more, are left out; the rest is counted in
// the centre (the middle `--centre` share of each side, a fifth by default: a turn's rotation is a
// shift there, which the pixel mode locks) and at the edges (the rest of the frame, where a
// perspective's rotation stretches the picture, 1 + x^2 times the centre's shift, x the tangent off
// the axis). The shift is searched over the centre.
//
// `--hands fpturn:fpturnbare`: a first-person camera and the same one with no own body
// (cameras/model.mjs). The hands are where the two differ (grown by HANDS_GROW): they are left out
// of fpturn's centre and edges, and reported apart, counted with no shift (they hold still on the
// screen while the world turns).
//
// Only the pairs where the picture moves are counted: a best shift other than none, or over 0.5 %
// of the pixels changed with none. Prints, per camera and side (ref, branch), the mean and the worst
// pair of each region, in %.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { decodePng } from './png.mjs';

/** A channel moved by more than this (0-255) makes a pixel different. */
const THRESHOLD = 8;
/** Pixels left out past those a shift brings in. */
const BORDER = 6;
/** The centre's share of each side (--centre). */
let CENTRE = 0.2;
/** The shifts searched, in pixels each way: a flick of the turn script moves about 14 a frame. */
const [RX, RY] = [28, 18];
/** The coarse search's sampling step, and the refinement round its best. */
const [COARSE, FINE] = [3, 2];
/** Pixels the hands' mask is grown by each way. */
const HANDS_GROW = 3;
/** Over this share of pixels changed with no shift, a pair moves (0.5 %). */
const MOVING = 0.005;

const frames = dir =>
  readdirSync(dir)
    .filter(f => f.endsWith('.png'))
    .sort()
    .map(f => decodePng(readFileSync(join(dir, f))));

const differs = (a, i, b, j) =>
  Math.abs(a[i] - b[j]) > THRESHOLD ||
  Math.abs(a[i + 1] - b[j + 1]) > THRESHOLD ||
  Math.abs(a[i + 2] - b[j + 2]) > THRESHOLD;

/**
 * The share of the sampled pixels of `b` that differ from `a` moved by (sx, sy): b(x, y) against
 * a(x - sx, y - sy), over the box [x0, x1) x [y0, y1) taken every `k` pixels.
 */
const mismatch = (a, b, sx, sy, [x0, y0, x1, y1], k, skip) => {
  let [n, d] = [0, 0];
  for (let y = y0; y < y1; y += k) {
    for (let x = x0; x < x1; x += k) {
      if (skip?.[y * b.w + x]) {
        continue;
      }
      n++;
      d += differs(b.data, (y * b.w + x) * 4, a.data, ((y - sy) * a.w + x - sx) * 4) ? 1 : 0;
    }
  }
  return n ? d / n : 0;
};

/** The shift that best lays `a` on `b` over the centre box (out of the hands' mask). */
export const bestShift = (a, b, skip) => {
  const box = [
    Math.round(b.w * (0.5 - CENTRE / 2)),
    Math.round(b.h * (0.5 - CENTRE / 2)),
    Math.round(b.w * (0.5 + CENTRE / 2)),
    Math.round(b.h * (0.5 + CENTRE / 2)),
  ];
  let best = [0, 0, mismatch(a, b, 0, 0, box, COARSE, skip)];
  for (let sy = -RY; sy <= RY; sy++) {
    for (let sx = -RX; sx <= RX; sx++) {
      const m = mismatch(a, b, sx, sy, box, COARSE, skip);
      if (m < best[2]) {
        best = [sx, sy, m];
      }
    }
  }
  const [cx, cy] = best;
  best = [cx, cy, Infinity];
  for (let sy = cy - FINE; sy <= cy + FINE; sy++) {
    for (let sx = cx - FINE; sx <= cx + FINE; sx++) {
      const m = mismatch(a, b, sx, sy, box, 1, skip);
      // Ties go to the smaller shift.
      if (m < best[2] || (m === best[2] && Math.hypot(sx, sy) < Math.hypot(best[0], best[1]))) {
        best = [sx, sy, m];
      }
    }
  }
  return best;
};

/**
 * The % of pixels still different after the shift (sx, sy), in the centre and at the edges, the
 * border left out, and the hands' mask (`skip`) apart.
 */
export const regions = (a, b, sx, sy, skip) => {
  const [w, h] = [b.w, b.h];
  const [x0, x1] = [Math.max(0, sx) + BORDER, w + Math.min(0, sx) - BORDER];
  const [y0, y1] = [Math.max(0, sy) + BORDER, h + Math.min(0, sy) - BORDER];
  const [cx0, cx1] = [w * (0.5 - CENTRE / 2), w * (0.5 + CENTRE / 2)];
  const [cy0, cy1] = [h * (0.5 - CENTRE / 2), h * (0.5 + CENTRE / 2)];
  const n = { centre: [0, 0], edges: [0, 0] };
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (skip?.[y * w + x]) {
        continue;
      }
      const r = x >= cx0 && x < cx1 && y >= cy0 && y < cy1 ? n.centre : n.edges;
      r[0]++;
      r[1] += differs(b.data, (y * w + x) * 4, a.data, ((y - sy) * w + x - sx) * 4) ? 1 : 0;
    }
  }
  return {
    centre: (100 * n.centre[1]) / (n.centre[0] || 1),
    edges: (100 * n.edges[1]) / (n.edges[0] || 1),
  };
};

/** Where `full` and `bare` differ, grown by HANDS_GROW: the hands. */
const handsOf = (full, bare) => {
  const { w, h } = full;
  const on = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    on[i] = differs(full.data, i * 4, bare.data, i * 4) ? 1 : 0;
  }
  const grown = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!on[y * w + x]) {
        continue;
      }
      for (let v = Math.max(0, y - HANDS_GROW); v <= Math.min(h - 1, y + HANDS_GROW); v++) {
        grown.fill(1, v * w + Math.max(0, x - HANDS_GROW), v * w + Math.min(w, x + HANDS_GROW + 1));
      }
    }
  }
  return grown;
};

/** The pops of a list of frames, per moving pair; `bare` the same frames without the hands. */
export const popsOf = (list, bare) => {
  const masks = bare && list.map((f, i) => handsOf(f, bare[i]));
  const out = [];
  for (let i = 1; i < list.length; i++) {
    const [a, b] = [list[i - 1], list[i]];
    const skip = masks && masks[i].map((v, k) => v | masks[i - 1][k]);
    const [sx, sy] = bestShift(a, b, skip);
    const still = mismatch(a, b, 0, 0, [0, 0, b.w, b.h], 1, skip);
    if (!sx && !sy && still <= MOVING) {
      continue;
    }
    const r = { pair: i, sx, sy, ...regions(a, b, sx, sy, skip) };
    if (skip) {
      let [n, d] = [0, 0];
      for (let k = 0; k < skip.length; k++) {
        if (skip[k]) {
          n++;
          d += differs(a.data, k * 4, b.data, k * 4) ? 1 : 0;
        }
      }
      r.hands = n ? (100 * d) / n : 0;
    }
    out.push(r);
  }
  return out;
};

const summary = rows => {
  const keys = ['centre', 'edges', ...(rows[0]?.hands === undefined ? [] : ['hands'])];
  return keys
    .map(k => {
      const v = rows.map(r => r[k]).sort((x, y) => x - y);
      const mean = v.reduce((s, x) => s + x, 0) / (v.length || 1);
      const median = v[v.length >> 1] ?? 0;
      return `${k} mean ${mean.toFixed(2)} %, median ${median.toFixed(2)}, worst ${(v.at(-1) ?? 0).toFixed(2)}`;
    })
    .join(', ');
};

const main = () => {
  const args = process.argv.slice(2);
  const runDir = args[0];
  if (!runDir) {
    console.log(
      'usage: node scripts/shots/pops.mjs <motion run dir> [--hands cam:bare] [--centre 0.2]',
    );
    return;
  }
  const ci = args.indexOf('--centre');
  if (ci >= 0) {
    CENTRE = +args[ci + 1];
  }
  const hi = args.indexOf('--hands');
  const [handsCam, bareCam] = hi >= 0 ? args[hi + 1].split(':') : [];
  const run = JSON.parse(readFileSync(join(runDir, 'run.json'), 'utf8'));
  for (const cam of run.motion.cams) {
    if (cam === bareCam) {
      continue;
    }
    for (const side of run.ref ? ['ref', 'branch'] : ['branch']) {
      const list = frames(join(runDir, 'motion', cam, side));
      const bare = cam === handsCam ? frames(join(runDir, 'motion', bareCam, side)) : undefined;
      const rows = popsOf(list, bare);
      console.log(`${cam} ${side}: ${rows.length} moving pairs; ${summary(rows)}`);
    }
  }
};

if (process.argv[1]?.endsWith('pops.mjs')) {
  main();
}
