// The ring and the crescents of the guards' chief (docs/CAVES.md "The chief"), at the rule's own radius, height and width. Unlit,
// as the bosses' (boss/storm/write.ts): plain numbers, nothing allocated.
import { ringR } from '../../../shared/boss/dread/ring';
import { CRESCENT, RING } from '../../../shared/caves/chief/data';
import { RING_TICKS, flightOf, flown } from '../../../shared/caves/chief/state';
import type { Crescent } from '../../../shared/caves/chief/state';
import { hash } from '../../../shared/maths/hash';
import type { Ring } from '../../../shared/types';
import { band, circle, point, POINT } from '../../boss/storm/write';
import { room } from '../../verts';
import type { Floats, Out } from '../../verts';
import { duelNow, flownTicks } from './clock';
import { SPECIALS as S } from './data';

type Rgb = readonly number[];
const ROUND = circle(S.ring.sides);

/** A wall from (ax, az) to (bx, bz), standing on `y`, `ha` and `hb` high. */
const wall = (
  a: Floats,
  w: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  y: number,
  ha: number,
  hb: number,
  foot: Rgb,
  top: Rgb,
  k: number,
): number => {
  w = point(a, w, ax, y, az, foot, k);
  w = point(a, w, bx, y, bz, foot, k);
  w = point(a, w, bx, y + hb, bz, top, k);
  w = point(a, w, ax, y, az, foot, k);
  w = point(a, w, bx, y + hb, bz, top, k);
  return point(a, w, ax, y + ha, az, top, k);
};

const drawRing = (out: Out, { x, y, z }: Ring, t: number, n: number): void => {
  if (t >= RING_TICKS) {
    return;
  }
  const a = room(out, S.ring.sides * 18 * POINT);
  let w = out.length;
  const r = ringR(t, RING);
  const left = Math.min(1, (RING_TICKS - t) / S.gone);
  const floor = y + S.lift;
  w = band(a, w, ROUND, x, floor, z, Math.max(0, r - RING.half), r, S.dark, S.edge);
  w = band(a, w, ROUND, x, floor, z, r, r + RING.half, S.edge, S.dark);
  const tall = (i: number) =>
    RING.h * left * (1 - S.ring.jag * hash(i % S.ring.sides, 7 + n, Math.floor(t / 4)));
  for (let i = 0; i < S.ring.sides; i++) {
    const [ax, az] = [x + ROUND[2 * i] * r, z + ROUND[2 * i + 1] * r];
    const [bx, bz] = [x + ROUND[2 * i + 2] * r, z + ROUND[2 * i + 3] * r];
    w = wall(a, w, ax, az, bx, bz, floor, tall(i), tall(i + 1), S.edge, S.hot, left);
  }
  out.length = w;
};

const drawBlade = (out: Out, c: Crescent, t: number): void => {
  const life = flightOf(c.back);
  if (t >= life) {
    return;
  }
  const { back, deep, n, at } = S.blade;
  const a = room(out, n * 18 * POINT);
  let w = out.length;
  const k = Math.min(1, (life - t) / S.gone);
  const [fx, fz] = [-Math.sin(c.yaw), -Math.cos(c.yaw)];
  const r = flown(t, c.back);
  const y = c.y + CRESCENT.h * at;
  const foot = c.y + S.lift;
  for (let i = 0; i < n; i++) {
    const [u, v] = [(2 * i) / n - 1, (2 * i + 2) / n - 1];
    // Its front bows out ahead, its back less: it thins to a point at each horn.
    const [f, g] = [r - back * u * u, r - back * v * v];
    const [p, q] = [f - deep * (1 - u * u), g - deep * (1 - v * v)];
    const [su, sv] = [u * CRESCENT.half, v * CRESCENT.half];
    const [ax, az] = [c.x + fx * f - fz * su, c.z + fz * f + fx * su];
    const [bx, bz] = [c.x + fx * g - fz * sv, c.z + fz * g + fx * sv];
    const [px, pz] = [c.x + fx * p - fz * su, c.z + fz * p + fx * su];
    const [qx, qz] = [c.x + fx * q - fz * sv, c.z + fz * q + fx * sv];
    w = point(a, w, ax, y, az, S.hot, k);
    w = point(a, w, bx, y, bz, S.hot, k);
    w = point(a, w, qx, y, qz, S.edge, k);
    w = point(a, w, ax, y, az, S.hot, k);
    w = point(a, w, qx, y, qz, S.edge, k);
    w = point(a, w, px, y, pz, S.edge, k);
    // Its edge stands as high as it cuts, thinning to its horns: seen from ahead, where it is flat; and its light on the ground under it.
    const [hu, hv] = [0.24 * (1 - u * u) + 0.03, 0.24 * (1 - v * v) + 0.03];
    w = wall(a, w, ax, az, bx, bz, y - hu / 2, hu, hv, S.hot, S.hot, k);
    w = point(a, w, ax, foot, az, S.edge, 0.5 * k);
    w = point(a, w, bx, foot, bz, S.edge, 0.5 * k);
    w = point(a, w, qx, foot, qz, S.dark, k);
    w = point(a, w, ax, foot, az, S.edge, 0.5 * k);
    w = point(a, w, qx, foot, qz, S.dark, k);
    w = point(a, w, px, foot, pz, S.dark, k);
  }
  out.length = w;
};

/** Appends those of the fight as it is now (clock.ts). */
export const drawSpecials = (out: Out): void => {
  const d = duelNow();
  if (!d) {
    return;
  }
  for (let k = 0; k < d.rings.length; k++) {
    drawRing(out, d.rings[k], flownTicks(k), k);
  }
  for (let k = 0; k < d.blades.length; k++) {
    drawBlade(out, d.blades[k], flownTicks(d.rings.length + k));
  }
};
