// The clearing where the evacuation ship waits (docs/CAVES.md, The way out): its cliffs' rim of rocks, the jungle over
// it, ferns and bushes at its foot, flowers in its grass, its fallen trunks.
import { hash, spanAt } from '../../../shared/caves/layout';
import { BLOCKS, HALLS } from '../../../shared/caves/map.data';
import { CRAGS, GROUND, TRUNKS } from '../../../shared/caves/outside.data';
import { CAVES_PLACES } from '../../../shared/caves/places';
import type { Vec3 } from '../../mesh';
import { unit } from '../../mesh';
import { meet } from '../crystals/build';
import type { Tint } from '../data';
import { crag } from '../dress/crag';
import { moss } from '../dress/growth';
import { add, times, turned } from '../dress/shapes';
import type { Ring } from '../dress/shapes';
import { offAir } from '../dress/spot';
import type { SpotAt } from '../dress/spot';
import { BUSHES } from './bushes';
import { RIM_ROCKS, outdoors, outOf } from './data';
import { BEHIND, CROWNS, FLOWERS, FOOT, PALMS, TREES } from './glade.data';
import { creeper, fern, tuft } from './plants';
import { clump, forest, leaning, log, painted, tree } from './trees';

const UP: Vec3 = [0, 1, 0];
const { glade: hall, canyon } = HALLS;
const between = ([least, more]: readonly [number, number], k: number) => least + more * k;

/** The cliff met from the middle of the clearing the way `a` round it, at the height `y`; none through the canyon's mouth. */
const cliff = (a: number, y: number) => {
  const mid: Vec3 = [hall.at[0], y, hall.at[1]];
  const hit = meet(mid, add(mid, [Math.cos(a), 0, Math.sin(a)], 15));
  return hit && outOf(hit.p[0], hit.p[2]) < 1.16 ? hit : undefined;
};

/** The rim: its rocks, then the trees and the palms over them, and the forest behind it all. */
function* rim(spot: SpotAt, slot: (t: Tint) => number): Generator<undefined, void, undefined> {
  const rnd = (k: number) => hash(k, 37, 13);
  const { size, tall } = RIM_ROCKS[0];
  for (let i = 0; i < 54; i++) {
    const a = (6.2832 * (i + 0.6 * rnd(i))) / 54;
    const hit = cliff(a, 43.2);
    if (hit) {
      const r = size[0] + size[1] * rnd(i + 100) ** 2;
      const at: Vec3 = [hit.p[0] + Math.cos(a) * r * 0.75, 43.1, hit.p[2] + Math.sin(a) * r * 0.75];
      const h = r * tall * (0.7 + 0.7 * rnd(i + 200));
      crag(spot(at, UP, 1.5, 0).big, at, r, h, slot('rock'), 1.5, 0.6 * rnd(i + 300));
    }
  }
  yield;
  const [far, from] = [TREES.n + BEHIND.n, [canyon.at[0], canyon.at[1]]];
  for (let i = 0; i < far; i++) {
    const ours = i < TREES.n;
    const a = ours
      ? (6.2832 * (i + 0.7 * rnd(i + 400))) / TREES.n
      : (6.2832 * (i - TREES.n + 0.7 * rnd(i + 400))) / BEHIND.n;
    const d = between(ours ? TREES.off : BEHIND.off, rnd(i + 500));
    const hit = ours ? cliff(a, 43.2) : undefined;
    const at: Vec3 = hit
      ? [hit.p[0] + Math.cos(a) * d, TREES.up, hit.p[2] + Math.sin(a) * d]
      : [
          from[0] + Math.cos(a) * (canyon.r[0] + d),
          TREES.up,
          from[1] + Math.sin(a) * (canyon.r[1] + d),
        ];
    if (i % 12 === 11) {
      yield;
    }
    if ((ours && !hit) || offAir(at[0], at[2]) < 1.4) {
      continue;
    }
    const crown = between(TREES.crown, rnd(i + 700));
    const { leaves } = ours ? TREES : BEHIND;
    tree(spot(at, UP, 1.5, 0).big, at, between(TREES.tall, rnd(i + 600)), crown, 900 + i, leaves);
  }
  for (let i = 0; i < PALMS.n; i++) {
    const a = (6.2832 * (i + 0.8 * rnd(i + 800))) / PALMS.n;
    const hit = cliff(a, 43.2);
    if (hit) {
      const d = between(PALMS.off, rnd(i + 850));
      const at: Vec3 = [hit.p[0] + Math.cos(a) * d, PALMS.up, hit.p[2] + Math.sin(a) * d];
      leaning(spot(at, UP, 1.5, 0).big, at, [-Math.cos(a), 0, -Math.sin(a)], 950 + i);
    }
  }
  yield;
  forest(p => spot(p, UP, 1.5, 0).big);
}

/** The hewn stones fallen off the clearing's tall rocks, at their foot (the rocks themselves are the skin's, 2026-12-31). */
const fallen = (spot: SpotAt, slot: (t: Tint) => number) =>
  CRAGS.forEach(({ at: [x, z], r }, i) => {
    const s = spot([x, GROUND, z], UP, 1.5, 33500 + i);
    for (let k = 0; k < 3; k++) {
      const e = 2.09 * k + 1.4 * s.r(k);
      const w = [0.65, 0.5, 0.35][k] + 0.2 * s.r(10 + k);
      const [c, d] = [Math.cos(e) * (r[0] - 0.4 * w), Math.sin(e) * (r[1] - 0.4 * w)];
      const at: Vec3 = [x + c, GROUND - 0.1, z + d];
      crag(s.big, at, w, w * (0.9 + 0.5 * s.r(20 + k)), slot('rock'), 1.5, 0.4 * s.r(30 + k));
    }
  });

/** The gorge's pale rocks (map.data.ts BLOCKS): hewn stones on each and against it. */
const rocks = (spot: SpotAt, slot: (t: Tint) => number) =>
  BLOCKS.forEach(({ at: [x, z], r, top }, i) => {
    if (!outdoors([x, top, z])) {
      return;
    }
    const low = (spanAt(x + r[0] + 0.7, top, z) ?? spanAt(x - r[0] - 0.7, top, z))?.[0] ?? 35;
    const y = Math.min(low, top - 0.8) - 0.2;
    const s = spot([x, y + 0.2, z], UP, 1.5, 33000 + i);
    crag(s.big, [x, y, z], 0.78 * Math.min(...r), 1.15 * (top - y), slot('rock'), 1.5, 0.25);
    for (let k = 0; k < 3; k++) {
      const e = 2.09 * k + 1.2 * s.r(k);
      const w = 0.3 + 0.4 * s.r(10 + k);
      const at: Vec3 = [x + Math.cos(e) * r[0] * 0.85, y + 0.1, z + Math.sin(e) * r[1] * 0.85];
      crag(s.big, at, w, w * (1 + 0.7 * s.r(20 + k)), slot('rock'), 1.5, 0.4 * s.r(30 + k));
    }
  });

/** Ferns and bushes along the cliffs' foot. */
const foot = (spot: SpotAt) => {
  const n = Math.round((3.1416 * (hall.r[0] + hall.r[1])) / FOOT.each);
  BUSHES.length = 0;
  for (let i = 0; i < n; i++) {
    const s0 = spot([0, 0, 0], UP, 1.5, 30000 + i);
    const a = (6.2832 * (i + 0.7 * s0.r(1))) / n;
    const hit = cliff(a, 36);
    const [x, z] = hit ? [hit.p[0] - 0.3 * Math.cos(a), hit.p[2] - 0.3 * Math.sin(a)] : [0, 0];
    const y = hit && spanAt(x, 36, z)?.[0];
    if (y === undefined || y > 35.6) {
      continue;
    }
    const s = { ...spot([x, y, z], UP, 1.5, 30000 + i) };
    if (i % 3) {
      fern({ ...s, out: s.big }, between(FOOT.fern, s.r(2)));
    } else {
      const r = between(FOOT.bush, s.r(2));
      BUSHES.push({ x, z, r });
      clump(s.big, [x, y + 0.45 * r, z], r, CROWNS[i % CROWNS.length], 30000 + i, 56);
    }
  }
};

/** A flower on `p`, `h` high: five petals round a heart. */
export const flower = (out: number[], p: Vec3, h: number, hue: Vec3, turn: number) => {
  const top = add(p, [0.12 * h * Math.cos(turn * 3), h, 0.12 * h * Math.sin(turn * 3)]);
  const put = (q: Vec3, [r, g, b]: Vec3) => out.push(...q, 0, 1, 0, r, g, -2, b);
  const green = CROWNS[0];
  for (const [a, b] of [
    [0.012, 0],
    [0, 0.012],
  ]) {
    for (const s of [1, -1]) {
      put(add(p, [a * s, 0, b * s]), times(green, 0.7));
      put(add(p, [-a * s, 0, -b * s]), times(green, 0.7));
      put(top, green);
    }
  }
  const w = 0.055 + 0.025 * Math.sin(turn * 9);
  for (let i = 0; i < 5; i++) {
    const e = turn + 1.2566 * i;
    const [c, s] = [Math.cos(e), Math.sin(e)];
    const tip = (k: number, up: number, off: number): Vec3 =>
      add(top, [k * w * c - off * w * s, up * w, k * w * s + off * w * c]);
    const q = [add(top, UP, 0.004), tip(1, 0.35, 0.42), tip(1, 0.35, -0.42)];
    for (const k of [0, 1, 2, 0, 2, 1]) {
      put(q[k], times(hue, k ? 1 : 0.6));
    }
  }
};

const flowers = (spot: SpotAt) => {
  const { clumps, each, wide, hues } = FLOWERS;
  const { ship } = CAVES_PLACES;
  for (let i = 0; i < clumps; i++) {
    const rnd = (k: number) => hash(i, k, 53);
    // Even over the oval, more of them at its sides.
    const [e, d] = [2.39996 * i, 0.97 * Math.sqrt((i + 0.5) / clumps) ** 0.8];
    const [x, z] = [
      hall.at[0] + Math.cos(e) * d * hall.r[0],
      hall.at[1] + Math.sin(e) * d * hall.r[1],
    ];
    if (Math.hypot(x - ship.at[0], z - ship.at[2]) < 7.5) {
      continue;
    }
    const n = Math.floor(between(each, rnd(1)));
    for (let k = 0; k < n; k++) {
      const [a, b] = [6.28 * rnd(10 + k), wide * Math.sqrt(rnd(30 + k))];
      const [fx, fz] = [x + Math.cos(a) * b, z + Math.sin(a) * b];
      const y = spanAt(fx, 36, fz)?.[0];
      if (y !== undefined && y < 35.5) {
        const p: Vec3 = [fx, y, fz];
        const hue = hues[(i + (k % 5 ? 0 : 1)) % hues.length];
        flower(spot(p, UP, 1.5, 0).out, p, 0.16 + 0.2 * rnd(50 + k), hue, 6.28 * rnd(70 + k));
      }
    }
  }
};

/** The fallen trunks: their bark in ridges, their broken ends, the stubs of their branches, moss, ferns under them. */
const trunks = (spot: SpotAt) =>
  TRUNKS.forEach(({ at: [x, z], y, way, len, r, up: rise = 0 }, i) => {
    const flat: Vec3 = [Math.cos(way), 0, Math.sin(way)];
    const dir: Vec3 = [flat[0], rise, flat[2]];
    const p = (t: number, up = 0.9): Vec3 => add([x, y + up * r, z], dir, (t - 0.5) * len);
    const s = spot([x, y, z], UP, 1.45, 31000 + i);
    const w = (t: number) => r * (1.12 - 0.22 * t + 0.35 * Math.max(0, 0.12 - t) * 8);
    const N = Math.round(2.2 * len) + 2;
    const rings = Array.from({ length: N + 1 }, (_, k): Ring => [p(k / N), w(k / N)]);
    const mid = (q: Vec3) => y + 0.9 * r + rise * ((q[0] - x) * flat[0] + (q[2] - z) * flat[2]);
    log(s.big, rings, mid, r, 18, i, 0.85);
    // Splinters round a dark heart.
    for (const t of [0, 1]) {
      const out = t ? 1 : -1;
      const ends: Ring[] = [
        [p(t), 0.98 * w(t)],
        [add(p(t), dir, out * 0.14), 0.78 * w(t)],
        [add(p(t), dir, -out * 0.04), 0.5 * w(t)],
        [add(p(t), dir, -out * 0.1), 0],
      ];
      painted(s.big, () =>
        turned(
          s.big,
          ends,
          13,
          along => [
            0.4 * (1 - 0.75 * along),
            0.27 * (1 - 0.75 * along),
            -2,
            0.15 * (1 - 0.8 * along),
          ],
          { rough: 0.2, seed: 2 + i },
        ),
      );
    }
    for (let k = 0; k < 3; k++) {
      const [t, e] = [0.25 + 0.24 * k + 0.1 * s.r(90 + k), 0.9 * (s.r(93 + k) - 0.5)];
      const out: Vec3 = unit([-dir[2] * Math.sin(e) + 0.4 * dir[0], 1, dir[0] * Math.sin(e)]);
      const from = p(t);
      const long = r * (1.5 + 0.8 * s.r(96 + k));
      const stub = [0, 0.5, 1].map((q): Ring => [
        add(from, out, r * 0.7 + (long - r * 0.7) * q),
        r * (0.26 - 0.08 * q),
      ]);
      log(s.big, [...stub, [stub[2][0], 0]], q => mid(q) - 0.9 * r, 2 * r, 8, 5 + k);
    }
    for (let k = 0; k < 15; k++) {
      const t = (k + s.r(k)) / 15;
      const side = (s.r(40 + k) - 0.5) * 1.1;
      const n: Vec3 = [-dir[2] * Math.sin(side), Math.cos(side), dir[0] * Math.sin(side)];
      moss(
        { ...s, out: s.big, p: add(p(t), n, 0.94 * w(t)), n, r: q => hash(k, q, 59 + i) },
        0.2 + 0.2 * s.r(60 + k),
      );
      const by = add([x, y, z], dir, (t - 0.5) * len * 1.05);
      const off = (k % 2 ? 1 : -1) * (r + 0.12);
      const [ax, az] = [by[0] - dir[2] * off, by[2] + dir[0] * off];
      const low = spanAt(ax, by[1] + 0.3, az)?.[0];
      if (low === undefined) {
        continue;
      }
      // Nothing at its foot where it hangs, but creepers off it.
      if (by[1] - low > 0.5) {
        const from = add(p(t), [-flat[2] * off, 0.1, flat[0] * off], 0.9);
        const n: Vec3 = [-flat[2] * Math.sign(off), 0, flat[0] * Math.sign(off)];
        creeper({ ...s, p: from, n, r: q => hash(k, q, 61 + i) }, 0.4 + 0.7 * s.r(70 + k));
        continue;
      }
      const at: Vec3 = [ax, low, az];
      const g = spot(at, UP, 1.5, 31100 + 40 * i + k);
      if (k % 4 === 1) {
        fern({ ...g, out: g.big }, 0.5);
      } else {
        tuft({ ...g, out: g.big }, 0.42);
      }
    }
  });

export function* glade(
  spot: SpotAt,
  slot: (t: Tint) => number,
): Generator<undefined, void, undefined> {
  yield* rim(spot, slot);
  yield;
  rocks(spot, slot);
  fallen(spot, slot);
  foot(spot);
  yield;
  flowers(spot);
  trunks(spot);
  // Creepers down its cliffs, from their edge.
  for (let i = 0; i < 60; i++) {
    const s0 = spot([0, 0, 0], UP, 1.5, 32000 + i);
    const hit = cliff((6.2832 * (i + 0.8 * s0.r(1))) / 60, 42.7);
    if (hit) {
      const n: Vec3 = [hit.n[0], 0, hit.n[2]];
      creeper(spot(hit.p, times(n, 1 / (Math.hypot(...n) || 1)), 1.5, 32000 + i), 2 + 4 * s0.r(2));
    }
  }
}
