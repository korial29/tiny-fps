// What is left of the angel on a generated Seraphfall (shared/gen/seraph/bodies.ts), drawn only,
// in the void beside the lanes: a ribcage half sunk in Hell's crust, a broken wing's fan of plumes,
// the spine's tail to the pelvis, the heart. Built from the hand-made map's own pieces (spine.ts,
// heart.ts, feather.ts) at the body's place. And the palette's tints (Remains.tint), on the bone and
// stone, on Hell's basalt and on the lava, by each vertex's material.
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { MID, type Body, type Piece, type Remains } from '../../shared/seraph/constants';
import { GILT } from '../mesh';
import { chain } from './chain';
import { plume } from './feather';
import { heart } from './heart';
import { BASALT, BONY, cast, FLESHY, HEAT, MOLTEN, VANES } from './matter';
import { ball, noise, rbox, rnd, tone } from './mesh';
import { old } from './rib';
import { spine } from './spine';
import { tube } from '../shape/sweep';
import { blend } from '../shape/vec';
import { GOLD, IRON, RUST, VESSEL } from './constants';
import { RAW } from './data';

/** A ribcage on its side, half sunk: its spine along z on the edge's side, five ribs arching over toward the lanes, the last ones broken. */
const ribs = (o: number[], [x, y, z]: Vec3, side: number) => {
  const r = 7.5;
  const root = x + side * r;
  for (let i = 0; i < 5; i++) {
    const zz = z - 6.4 + 3.2 * i;
    const h = 11 - 0.9 * Math.abs(i - 1.5);
    // The ribs nearer the tail end short, snapped.
    const n = i < 3 ? 12 : 8 - i;
    const path = Array.from({ length: n + 1 }, (_, k): Vec3 => {
      const a = (Math.PI * k) / 12;
      return [root - side * r * (1 - Math.cos(a)), y - 1 + h * Math.sin(a), zz + 1.2 * Math.sin(a)];
    });
    tube(
      o,
      path,
      k => [0.85 - 0.03 * k, 0.65 - 0.025 * k],
      7,
      q => old(q),
      [0, 0, 1],
    );
    ball(o, [root, y + 0.2, zz], [1.3, 1.1, 1.2], 5, q => old(q, 0.95));
  }
  // The vertebrae between them, along z.
  for (let k = 0; k < 7; k++) {
    ball(o, [root + side * 0.6, y - 0.2, z - 7.5 + 2.5 * k], [1.4, 1.2, 1.1], 5, q => old(q, 0.9));
  }
};

/** A broken wing: the arm's last bone, out of the crust, and a fan of great plumes off it, toward the edge. */
const wing = (o: number[], [x, y, z]: Vec3, side: number) => {
  const tip: Vec3 = [x - side * 3, y + 6, z];
  tube(
    o,
    [[x + side, y - 1, z + 1], [x - side, y + 3, z + 0.5], tip],
    k => [0.9 - 0.15 * k, 0.8 - 0.12 * k],
    7,
    q => old(q),
  );
  ball(o, tip, [0.8, 0.8, 0.8], 5, q => old(q));
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const up = 0.2 + 1.05 * t;
    const dir: Vec3 = [-side * Math.cos(up), Math.sin(up), 0.5 * (t - 0.5)];
    const len = 28 - 9 * Math.abs(t - 0.45);
    // Rolled a quarter turn: each plume's breadth in the fan's plane, side by side, not stacked.
    plume(
      o,
      [tip[0], tip[1] - 0.5 * i, tip[2] + 0.3 * (i - 3)],
      dir,
      len,
      5.6,
      Math.PI / 2 - 0.12 * i,
      0.25,
      13,
      true,
      900 + i,
    );
  }
};

/** The heart, fallen and half sunk, its top closed by a cap of muscle, two vessels torn off it. */
const lone = (o: number[], c: Vec3) => {
  heart(o, c);
  const flesh = (q: Vec3, k = 1) => tone(blend(VESSEL, RAW, 0.55 * noise(q, 0.45)), k);
  ball(o, [c[0], c[1] + 1.5, c[2]], [4.4, 1.6, 5.3], 7, q => flesh(q, 0.85));
  for (const s of [-1, 1]) {
    tube(
      o,
      [
        [c[0] + s, c[1] + 2, c[2] + s * 2],
        [c[0] + 1.6 * s, c[1] + 4.2, c[2] + s * 2.6],
        [c[0] + 2.6 * s, c[1] + 4.6, c[2] + s * 3.4],
      ],
      k => [1.1 - 0.15 * k],
      8,
      q => flesh(q, 0.75),
    );
  }
};

/** Forged iron at `q`, rusted in patches, `k` its tone. */
const iron = (q: Vec3, k = 1) => tone(blend(IRON, RUST, 0.5 * noise(q, 0.7) ** 2), k);

/**
 * A chain curtain over the box `p` (thin across x, long along z): a rail along its top on two
 * posts, and from it strands of chain a hand apart, each its own length, the light through the
 * gaps between them. Nothing stands past the box.
 */
export const strands = (o: number[], p: Piece) => {
  const { min: lo, max: hi } = p;
  const x = (lo[0] + hi[0]) / 2;
  const top = hi[1] - 0.2;
  const [z0, z1] = [lo[2] + 0.2, hi[2] - 0.2];
  tube(
    o,
    [
      [x, top, z0],
      [x, top, z1],
    ],
    () => [0.17],
    8,
    q => iron(q, 1.2),
  );
  for (const z of [z0, z1]) {
    tube(
      o,
      [
        [x, lo[1], z],
        [x, top + 0.1, z],
      ],
      () => [0.2],
      8,
      q => iron(q, 1.1),
    );
    ball(o, [x, top + 0.15, z], [0.28, 0.28, 0.28], 4, q => iron(q, 1.3));
  }
  const n = Math.max(2, Math.round((z1 - z0) / 0.8));
  for (let i = 1; i < n; i++) {
    const z = z0 + ((z1 - z0) * i) / n;
    const foot = lo[1] + 0.15 + 1.4 * rnd(i, Math.round(z * 10));
    chain(o, [x, top - 0.1, z], [x, foot, z], [0.9, 0.5, 0.09], undefined, 1.3, i % 2, [4, 5]);
  }
};

/**
 * The cross-guard over the guard's box `p`, its top the box's: a rounded, gilt-edged bar, a block
 * of iron edged with gold where the blade goes through, under the top, and at each end a quillon
 * that sweeps down and curls back under, out of the way of a runner leaping onto it.
 */
export const crossguard = (o: number[], p: Piece) => {
  const { min: lo, max: hi } = p;
  const x = (lo[0] + hi[0]) / 2;
  const w = (hi[0] - lo[0]) / 2;
  const long = (hi[2] - lo[2]) / 2;
  // The bar: its top the box's, its edges rounded and gilt, its underside a keel deepest by the
  // block and flaring wider toward each end.
  rbox(o, lo, hi, {
    r: 0.45,
    n: 3,
    seg: [2, 2, 14],
    paint: (q, edge) => blend(iron(q, 1.35), GOLD, 0.75 * edge ** 2),
    warp: ([qx, qy, qz]) => {
      const t = Math.min(1, Math.abs(qz - MID) / long);
      const under = qy < hi[1] - 0.3 ? 1 : 0;
      return [x + (qx - x) * (1 + 0.35 * under * t ** 3), qy - under * 1.6 * (1 - t * t), qz];
    },
  });
  rbox(o, [x - w - 0.6, hi[1] - 4.2, MID - 2.8], [x + w + 0.6, hi[1] - 0.3, MID + 2.8], {
    r: 0.5,
    n: 2,
    paint: (q, edge) => blend(iron(q, 1.3), GOLD, 0.8 * edge),
  });
  ball(o, [x, hi[1] - 4.3, MID], [1.6, 0.9, 1.6], 6, () => GOLD, undefined, GILT);
  for (const [z, s] of [
    [lo[2], -1],
    [hi[2], 1],
  ]) {
    // Down from under the bar's end, out past it and back in under it: a horn, thick to thin.
    const path = Array.from({ length: 12 }, (_, i): Vec3 => {
      const a = (i / 11) * 3.9;
      return [x, hi[1] - 1 - 2.6 * (1 - Math.cos(a)), z - s * 1.4 + s * 2.2 * Math.sin(a)];
    });
    tube(
      o,
      path,
      i => [w * 0.62 - 0.11 * i, 1 - 0.06 * i],
      10,
      (q, i) => blend(iron(q, 1.3), GOLD, i > 8 ? 0.85 : 0.2),
      [1, 0, 0],
    );
    ball(o, path[11], [0.6, 0.6, 0.6], 5, () => GOLD, undefined, GILT);
  }
};

/** Red's bodies into `o`: bone, muscle and the wing's plumes, solid (not see-through) so a broken wing reads from the camps. */
export const bodies = (o: number[], list: Body[]) => {
  for (const { kind, at, side } of list) {
    const from = o.length;
    if (kind == 'ribs') {
      ribs(o, at, side);
    } else if (kind == 'wing') {
      wing(o, at, side);
    } else if (kind == 'spine') {
      // Its tail runs on down to the low edge, the pelvis past it (spine.ts).
      spine(o, at[2], [at[0], at[0]], at[1]);
    } else {
      lone(o, at);
    }
    cast(o, from, kind == 'heart' ? FLESHY : BONY);
  }
};

/** The palette's tint of a vertex's material `l`: bone and stone (and feathers), basalt, lava; none for iron, muscle, gilt. */
const tintOf = (l: number, t: Remains['tint']) =>
  Math.abs(l - MOLTEN) < 0.004
    ? t.lava
    : Math.abs(l - BASALT) <= HEAT + 0.001
      ? t.rock
      : (l >= -1 && l <= -0.975) || (l > VANES && l < -0.5)
        ? t.bone
        : undefined;

/** Tints the colours of the vertices `o` by the palette's `t`. */
export const tinted = (o: number[], t: Remains['tint']) => {
  for (let i = 0; i < o.length; i += STRIDE) {
    const k = tintOf(o[i + 8], t);
    if (k) {
      o[i + 6] *= k[0];
      o[i + 7] *= k[1];
      o[i + 9] *= k[2];
    }
  }
};
