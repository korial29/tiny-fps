// Seraphfall's heart (docs/SERAPH.md): the basin a runner climbs into under the chest, cut into the
// top of the seraph's heart. Its floor and its rim are the boxes' (rounded at ROUND, under SKIN);
// what nobody touches is the heart itself, a mass of muscle hanging under the basin to a leaning
// apex, a groove down its front, and veins of ichor that glow up its sides and on into the ribs.
import type { Vec3 } from '../mesh';
import { MID, type Piece } from '../../shared/seraph/constants';
import { ICHOR, VESSEL } from './constants';
import { noise, rbox, soften, tone } from './mesh';
import { blend } from '../shape/vec';
import { grid } from '../shape/grid';
import { TAU } from '../../shared/physics';
import { tube } from '../shape/sweep';
import { ARCH_END, ARCH_ENDS, HEART_GLOW as GLOW, RAW, SCAR } from './data';

/** Muscle at `q`: mottled, `k` its tone. */
const flesh = (q: Vec3, k = 1) =>
  tone(blend(VESSEL, RAW, 0.55 * noise(q, 0.45)), k * (0.8 + 0.2 * noise(q, 1.7)));

/** The rim: a low wall of muscle, fibres up it, its lip paler, a tide line of ichor on its foot. */
export const rim = (o: number[], p: Piece) => {
  const { min: lo, max: hi } = p;
  const a = hi[0] - lo[0] > hi[2] - lo[2] ? 0 : 2;
  const seg = [1, 1, 1];
  seg[a] = Math.max(1, Math.round((hi[a] - lo[a]) / 4));
  rbox(o, lo, hi, {
    seg,
    paint: (q, edge) => {
      const fibre = 0.9 + 0.1 * Math.sin(q[a] * 5.3 + 2 * noise(q, 0.8));
      const tide = Math.max(0, 1 - (q[1] - lo[1]) / 0.5);
      return blend(blend(flesh(q, fibre), RAW, 0.5 * edge), tone(ICHOR, 0.55), 0.5 * tide);
    },
    // The fibres: the faces' normals lean either way along the wall.
    tilt: (q, m) => {
      const t: Vec3 = [m[0], m[1], m[2]];
      t[a] += 0.22 * Math.sin(q[a] * 5.3 + 2 * noise(q, 0.8)) * (1 - Math.abs(m[1]));
      return t;
    },
  });
};

/** The heart's place (x, y, z) at the turn `t` from its top and `f` round, pushed `out` metres out. */
const heartAt = (c: Vec3, t: number, f: number, out = 0): Vec3 => {
  const [st, ct] = [Math.sin(t), Math.cos(t)];
  const down = Math.max(0, -ct);
  // Half-widths: flat on top under the basin, deep down to the apex, which narrows.
  const rx = 5 * (1 - 0.32 * down * down) + out;
  const rz = 6 * (1 - 0.4 * down * down) + out;
  const ry = (ct > 0 ? 3.4 : 5.8) + out;
  // The groove from the top down its front to the apex, and lumps of muscle.
  const g = st * Math.sin(f - 0.6);
  const k =
    (1 - 0.07 * Math.exp(-((g / 0.14) ** 2)) * Math.min(1, t)) *
    (0.96 + 0.08 * noise([st * Math.cos(f) * 2.5, ct * 2.5, st * Math.sin(f) * 2.5], 1));
  return [
    c[0] + rx * k * st * Math.cos(f) + 1.4 * down * down,
    c[1] + ry * k * ct,
    c[2] + rz * k * st * Math.sin(f) + 0.7 * down * down,
  ];
};

/** The heart hanging from `c`, its top's middle: a mass of muscle to a leaning apex, a groove down its front and veins of ichor up its sides. */
export const heart = (o: number[], c: Vec3) => {
  const from = o.length;
  // From a third of the way down: above that it is under the floor.
  const rows = 8;
  const cols = 20;
  grid(o, rows, cols, (i, j) => {
    const [t, f] = [(Math.PI * (1 + (2 * i) / rows)) / 3, (j / cols) * TAU];
    const q = heartAt(c, t, f);
    const g = Math.sin(t) * Math.sin(f - 0.6);
    const groove = Math.exp(-((g / 0.16) ** 2)) * Math.min(1, t);
    return [
      q,
      [0, 1, 0],
      blend(flesh(q, 0.95 - 0.35 * Math.max(0, -Math.cos(t))), SCAR, 0.7 * groove),
    ];
  });
  soften(o, from, 0.2);
  // Veins up its sides, from near the apex.
  for (const [f0, lean] of [
    [0.9, 1],
    [2.3, -1],
    [3.9, 1],
    [5.2, -1],
  ]) {
    const path = Array.from({ length: 8 }, (_, i) => {
      const t = 2.65 - i * 0.2;
      return heartAt(c, t, f0 + lean * 0.22 * Math.sin(3 * t + f0), 0.04);
    });
    tube(
      o,
      path,
      i => [0.05 + 0.012 * i],
      4,
      (_, i) => tone(ICHOR, 0.7 + 0.1 * i),
      [0, 1, 0],
      false,
      GLOW,
    );
  }
};

/**
 * The basin's floor, and what nobody touches: the heart hanging under it, its veins, and the pool
 * of ichor on the floor, a glow that fades to its edge.
 */
export const basin = (o: number[], p: Piece) => {
  const { min: lo, max: hi } = p;
  rbox(o, lo, hi, { paint: (q, edge) => flesh(q, 0.7 + 0.3 * edge) });
  // The heart: its top under the floor, nowhere over 5 m up where it leaves the basin's footprint.
  const c: Vec3 = [(lo[0] + hi[0]) / 2 + 0.75, lo[1] - 3.4, MID];
  heart(o, c);
  // And from either flank up into the ribs that end by the rim: each to its rib's end (rib.ts arches()), and on along it.
  for (const s of [-1, 1]) {
    for (const x of ARCH_ENDS) {
      const [dz, y] = ARCH_END;
      const path: Vec3[] = [
        [x, c[1] + 0.4, MID + s * 5.6],
        [x - 0.3, lo[1] - 0.4, MID + s * (hi[2] - MID + 0.7)],
        [x - 0.2, y - 2, MID + s * (dz + 0.5)],
        [x, y - 0.4, MID + s * (dz + 0.15)],
      ];
      tube(
        o,
        path,
        i => [0.1 - 0.01 * i],
        4,
        (_, i) => tone(ICHOR, 0.8 + 0.15 * i),
        [1, 0, 0],
        false,
        GLOW,
      );
    }
  }
  // The pool, between the two flights up to the sternum.
  grid(
    o,
    3,
    28,
    (i, j) => {
      const a = (j / 28) * TAU;
      const r = [0, 1.6, 3.2, 4.3][i];
      return [
        [(lo[0] + hi[0]) / 2 + r * Math.cos(a), hi[1] + 0.03, MID + 0.53 * r * Math.sin(a)],
        [0, 1, 0],
        blend(tone(ICHOR, 1.5), flesh([c[0], hi[1], c[2]], 0.6), (i / 3) ** 1.5),
      ];
    },
    GLOW,
  );
};
