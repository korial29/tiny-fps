// The wood of the open Landfall (gen/open/beach/): planked boxes, logs, and the bridges over its rivers,
// a deck of planks on piles, fenced as high as the walls that hold a body (gen/open/walls.ts).
import type { OpenDef, Wall } from '../../../shared/gen/open/types';
import { SURF } from '../../../shared/gen/open/types';
import { WALL_H, WALL_T } from '../../../shared/gen/open/data';
import { DECK } from '../../../shared/gen/open/beach/data';
import { hash } from '../../../shared/maths/hash';
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { off } from '../../open/plan';
import { cut } from '../../open/kit';
import { tone } from '../../seraph/mesh';
import { rod } from '../../shape/lathe';
import { texLevel, texQuad } from '../../shape/textured';
import { PIER, RAIL, TIMBER } from './data';
import { hewn, ledge } from './stone';
import type { Stone } from './stone';

/** A box from `lo` to `hi` in planks along its longer side, `light` its packed light (shape/textured.ts lightOf()); no underside. */
export const planked = (
  o: number[],
  lo: readonly number[],
  hi: readonly number[],
  light: number,
) => {
  const [a, b] = [lo, hi];
  const wide = hi[0] - lo[0] >= hi[2] - lo[2];
  const p = (x: number, y: number, z: number): Vec3 => [
    x ? b[0] : a[0],
    y ? b[1] : a[1],
    z ? b[2] : a[2],
  ];
  const flat: Vec3 = wide ? [1, 0, 0] : [0, 0, 1];
  const side: Vec3 = wide ? [0, 0, 1] : [1, 0, 0];
  texQuad(
    o,
    [p(0, 1, 0), p(1, 1, 0), p(1, 1, 1), p(0, 1, 1)],
    [0, 1, 0],
    TEX.WOOD,
    light,
    flat,
    side,
  );
  for (const k of [0, 1]) {
    const m = k ? 1 : -1;
    texQuad(
      o,
      [p(0, 0, k), p(1, 0, k), p(1, 1, k), p(0, 1, k)],
      [0, 0, m],
      TEX.WOOD,
      light,
      [1, 0, 0],
      [0, 1, 0],
    );
    texQuad(
      o,
      [p(k, 0, 0), p(k, 0, 1), p(k, 1, 1), p(k, 1, 0)],
      [m, 0, 0],
      TEX.WOOD,
      light,
      [0, 0, 1],
      [0, 1, 0],
    );
  }
};

const mid = (lo: Vec3, hi: Vec3): Vec3 => [
  (lo[0] + hi[0]) / 2,
  (lo[1] + hi[1]) / 2,
  (lo[2] + hi[2]) / 2,
];

/** A bridge's side: the fence of planks between posts, a log along its top, the beam and the piles under the deck. */
const side = (o: number[], w: Wall, y: number, light: number) => {
  const long = w.to - w.from;
  const n = Math.max(1, Math.round(long / RAIL.pitch));
  const up: Vec3 = [0, 0, 1];
  /** The point `s` along it, `d` in from the face, at `h`. */
  const at = (s: number, d: number, h: number) =>
    mid(...(off(w, s, s, h, h, -d, -d) as [Vec3, Vec3]));
  const log = (a: Vec3, b: Vec3, r: number, k: number) => rod(o, 1, a, b, up, r, tone(TIMBER, k));
  const across: Vec3 = w.axis === 0 ? [1, 0, 0] : [0, 0, 1];
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map(k => w.from + (long * k) / n);
    // Three planks a bay, one behind the posts and two before, a gap between.
    for (const [y0, y1, k] of [
      [0.1, 0.36, 0],
      [0.42, 0.66, 0.05],
      [0.71, 0.92, -0.05],
    ]) {
      const s = (hash(i, Math.round(w.at * 3 + y0 * 50), 95) - 0.5) * 0.04;
      planked(
        o,
        ...off(w, a, b, y + y0 + s, y + y1 + s, -WALL_T / 2 - 0.05, -WALL_T / 2 + 0.05),
        light + k,
      );
    }
  }
  for (let i = 0; i <= n; i++) {
    const s = Math.min(w.to - 0.1, Math.max(w.from + 0.1, w.from + (long * i) / n));
    rod(
      o,
      1,
      at(s, WALL_T / 2, y - 0.3),
      at(s, WALL_T / 2, y + WALL_H + 0.16),
      across,
      RAIL.post,
      tone(TIMBER, 0.9),
    );
  }
  log(
    at(w.from - 0.3, WALL_T / 2, y + WALL_H),
    at(w.to + 0.3, WALL_T / 2, y + WALL_H),
    RAIL.log,
    1.15,
  );
  // The beam under the planks' ends, the piles down into the water.
  const [lo, hi] = off(w, w.from - 0.6, w.to + 0.6, y - DECK, y - 0.12, 0.08, -0.35);
  cut(o, lo, hi, tone(TIMBER, 0.8), -1, 0.05);
  const m = Math.max(1, Math.floor(long / RAIL.pile));
  for (let i = 0; i < m; i++) {
    const s = w.from + (long * (i + 0.5)) / m;
    for (const d of [0.4, 4.4]) {
      rod(o, 1, at(s, d, y - 5), at(s, d, y - DECK + 0.1), across, 0.24, tone(TIMBER, 0.7));
    }
  }
};

/** The two stone piers that hold a side's ends, out past the planks: they close the banks that stop there. */
const piers = (o: number[], w: Wall, y: number, stone: Stone) => {
  const { long, out, high } = PIER;
  for (const m of [0, 1]) {
    const [a, b] = m ? [w.to - long, w.to] : [w.from, w.from + long];
    const s = Math.round(w.at * 7 + a * 3);
    hewn(o, ...off(w, a, b, y - 5, y + high - 0.28, out, 0.03), stone, s, 0.9);
    ledge(
      o,
      ...off(w, a - 0.12, b + 0.12, y + high - 0.28, y + high, out + 0.12, 0.03),
      stone,
      s + 1,
      1.06,
    );
  }
};

/** The bridges into `o`: their planks across the way, their sides, their piers of `stone`. */
export const bridges = (o: number[], open: OpenDef, light: number, stone: Stone) => {
  for (const { q, h, surf } of open.floors) {
    if (surf !== SURF.BRIDGE) {
      continue;
    }
    const y = open.ground + h;
    // Bays of planks, each a tone of its own, a dark seam between.
    const T = 2;
    for (let z = q[1]; z < q[3]; z += T) {
      const end = Math.min(q[3], z + T);
      const k = 0.16 * (hash(Math.round(z), Math.round(q[0]), 97) - 0.5);
      texLevel(o, q[0], z, q[2], end - 0.05, y, TEX.WOOD, light + k);
      texLevel(o, q[0], end - 0.05, q[2], end, y, TEX.WOOD, light - 0.6);
    }
  }
  for (const w of open.walls) {
    // The walls under the planks' two ends, from this side to the other, seen from under the bridge.
    const across = open.walls.find(
      v =>
        v.bridge &&
        w.bridge &&
        !w.up &&
        v.up &&
        v.axis === w.axis &&
        v.at > w.at &&
        v.from < w.to &&
        v.to > w.from,
    );
    if (across) {
      const [y, d] = [open.ground + w.h, w.at - across.at];
      for (const s of [w.from, w.to]) {
        hewn(o, ...off(w, s - 0.4, s + 0.4, y - 5, y - 0.16, 0, d), stone, Math.round(s), 0.8);
      }
    }
    if (w.bridge) {
      side(o, w, open.ground + w.h, light);
      piers(o, w, open.ground + w.h, stone);
    }
  }
};
