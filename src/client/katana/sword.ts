import { glow as lit, tri } from '../flag/flag';
import { button, grip } from '../gun/reload';
import { dim, place } from '../mesh';
import type { Vec3 } from '../mesh';
import { turn } from '../rig';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { ID, ORIGIN, mesh } from '../render/store';
import type { Pieces } from '../render/store';
import { katana } from './blade';
import { BASE, BEHIND, C, S, TALL, TIP } from './constants';
import { bend, rnd, sum } from './maths';
import {
  ARCS_FAR,
  ARCS_NEAR,
  ARC_CLEAR,
  ARC_FROM,
  ARC_GLOW,
  ARC_HALF,
  ARC_JITTER,
  ARC_LIFT,
  ARC_MORE,
  ARC_RATE,
  ARC_SHORT,
  ARC_SKIP,
  LINE_POINTS,
  POMMEL,
} from './data';

/** Appends arcs of lightning flickering along the blade at the clock `t` (s): a few zigzags of thin crossed ribbons, each new every 1 / ARC_RATE s (data.ts). */
export const arcs = (out: Out, at: Vec3, [r, u, f]: Vec3[], t: number, lod: number, k = 1) => {
  const step = Math.floor(t * ARC_RATE);
  const from = out.length;
  for (let a = 0; a < (lod ? ARCS_NEAR : ARCS_FAR); a++) {
    const h = (j: number) => rnd(step * 31 + a * 7 + j);
    if (h(0) < ARC_SKIP) {
      continue;
    }
    const len = ARC_SHORT + ARC_MORE * h(2);
    const f0 = ARC_FROM + (TIP - ARC_CLEAR - len) * h(1);
    const P = Array.from({ length: 5 }, (_, j) => {
      const d = f0 + (len * j) / 4;
      const [x, y] = j ? [(h(3 + j) - 0.5) * ARC_JITTER, (h(8 + j) - 0.5) * ARC_JITTER] : [0, 0];
      return sum([at, 1], [r, x * k], [u, (y + bend(d) + ARC_LIFT) * k], [f, d * k]);
    });
    for (let j = 1; j < 5; j++) {
      for (const d of [r, u]) {
        const w = ARC_HALF * k;
        const [p, q, s, v] = [
          sum([P[j - 1], 1], [d, -w]),
          sum([P[j - 1], 1], [d, w]),
          sum([P[j], 1], [d, w]),
          sum([P[j], 1], [d, -w]),
        ];
        tri(out, p, q, s, ARC_GLOW);
        tri(out, p, s, v, ARC_GLOW);
      }
    }
  }
  lit(out, from, 1);
};

/** The middle of the sword from the pommel to the point, as a strip of points: its shadow where the blade lies edge-on to the sun (Draw.l). */
const LINE = Array.from({ length: LINE_POINTS }, (_, i) => {
  const f = -POMMEL + ((TIP + POMMEL) * i) / (LINE_POINTS - 1);
  return [0, bend(Math.max(f, BASE)), -f, 0, 1, 0, 0, 0, 0, 0];
}).flat();

/**
 * Appends the katana with its right-hand grip at `at`, axes `[right, up, forward]`, `k` times its
 * size; with the clock `t` (s) it crackles, once its glow is all on (`light`, 0 off to 1).
 */
export const sword = (
  out: Out,
  at: Vec3,
  ax: Vec3[],
  lod: number,
  t?: number,
  k = 1,
  light = 1,
  press = 0,
  /** The hand's turn and the frame's pieces: the blade, lit, is then made once into the store and placed there (store.ts). */
  q?: Quat,
  list?: Pieces,
) => {
  const from = out.length;
  if (q && list && light == 1) {
    list.push({
      m: mesh(`katana ${lod}`, o => place(o, katana(lod), ORIGIN, axes(ID), [0, 0, 0], 1)),
      q,
      t: at,
      k,
      l: mesh('katana line', o => place(o, LINE, ORIGIN, axes(ID), [0, 0, 0], 1)),
    });
  } else {
    place(out, katana(lod), at, ax, [0, 0, 0], k);
  }
  dim(out, from, 0.08 + 0.92 * light);
  const knob: number[] = [];
  button(knob, 1, press, light, [0.25, 0.9, 1]);
  place(out, knob, at, ax, [0, 0, 0], k);
  if (t !== undefined && light > 0.98) {
    arcs(out, at, ax, t, lod, k);
  }
};

/** The sword's axes [right, up, forward] for a hand turned by `q` (see body.ts): the back of the hand to its right, the blade off the thumb toward the fingers. */
export const axes = (q: Quat): Vec3[] => {
  const [th, back, fing] = [turn(q, [0, 0, -1]), turn(q, [1, 0, 0]), turn(q, [0, -1, 0])];
  return [back, sum([th, S], [fing, -C]), sum([th, C], [fing, S])];
};

/** Where the fingers point for a sword with axes `ax`: the inverse of axes(). */
export const fingers = ([, u, f]: Vec3[]): Vec3 => sum([f, S], [u, -C]);

/** The right and the left wrist for a sword with its right-hand grip at `at`: the left hand is BEHIND the right one, mirrored. */
export const wrists = (at: Vec3, ax: Vec3[]): Vec3[] => {
  const g = fingers(ax);
  return [
    sum([at, 1], [g, -0.078], [ax[0], 0.022]),
    sum([at, 1], [ax[2], -BEHIND], [g, -0.078], [ax[0], -0.022]),
  ];
};

/** Appends the katana held in the right hand at `pos` turned by `q`. */
export const held = (
  out: Out,
  pos: Vec3,
  q: Quat,
  lod: number,
  t?: number,
  k = 1,
  light = 1,
  press = 0,
  list?: Pieces,
) => sword(out, grip(pos, q), axes(q), lod, t, k, light, press, q, list);

/** The root of the blade and its point, in the world, for the hand at `pos` turned by `q`. */
export const ends = (pos: Vec3, q: Quat): Vec3[] => {
  const [at, [, u, f]] = [grip(pos, q), axes(q)];
  return [sum([at, 1], [f, BASE]), sum([at, 1], [f, TIP], [u, bend(TIP) + TALL / 2])];
};
