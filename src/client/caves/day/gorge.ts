// The jungle gorge from the caves' mouth to the clearing (docs/CAVES.md, The way out): rocks, trees and palms over its cliffs,
// creepers, roots and planted sills down them, ferns and roots at their foot, flowers, lianas across, water in its hollow.
import { hash, spanAt } from '../../../shared/caves/layout';
import { ARCH, CLEFTS, GORGE, TRICKLE } from '../../../shared/caves/outside.data';
import type { Vec3 } from '../../mesh';
import { meet } from '../crystals/build';
import type { Tint } from '../data';
import { crag } from '../dress/crag';
import { add, times } from '../dress/shapes';
import type { Ring } from '../dress/shapes';
import { offAir } from '../dress/spot';
import type { SpotAt } from '../dress/spot';
import type { Pool } from '../rock/pools';
import { outOf } from './data';
import { flower } from './glade';
import { CROWNS, FLOWERS, PALMS, TREES } from './glade.data';
import { BLOOMS, BRIDGE, FEET, LIANAS, SIDES, TOPS, WET } from './gorge.data';
import { creeper, fern, taproot, tuft } from './plants';
import { clump, leaning, log, tree } from './trees';

const UP: Vec3 = [0, 1, 0];
const between = ([least, more]: readonly [number, number], k: number) => least + more * k;

/** A place of its middle: where, its floor, and the way across it. */
interface Mid {
  p: Vec3;
  side: Vec3;
}
const midOf = (at: (typeof CLEFTS)['north'], leg: number, t: number): Mid => {
  const [a, b] = [at[leg], at[leg + 1]];
  const [x, z, y] = [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { p: [x, y, z], side: [-(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l] };
};
/** Places along each side of the gorge and the clefts, `each` metres apart, in the order of the way; `f` is given the cliff's side too. */
const along = (each: number, f: (m: Mid, way: Vec3, i: number) => void) => {
  let i = 0;
  for (const at of [GORGE, CLEFTS.north, CLEFTS.south]) {
    for (const s of [1, -1]) {
      // What the last piece left over.
      let from = 0.4 * each;
      for (let leg = 0; leg + 1 < at.length; leg++) {
        const l = Math.hypot(at[leg + 1][0] - at[leg][0], at[leg + 1][1] - at[leg][1]);
        for (; from < l; from += each * (0.7 + 0.6 * hash(i, 5, 101))) {
          const m = midOf(at, leg, from / l);
          f(m, times(m.side, s), i++);
        }
        from -= l;
      }
    }
  }
};
/** The cliff met from its middle the way `way`, `h` over the floor; none in the clearing or the canyon, nor far down another leg. */
const cliff = ({ p }: Mid, way: Vec3, h: number, turn = 0) => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const d: Vec3 = [way[0] * c - way[2] * s, 0, way[0] * s + way[2] * c];
  const from = add(p, UP, h);
  const hit = meet(from, add(from, d, 4.5));
  if (!hit || hit.p[0] < 20 || outOf(hit.p[0], hit.p[2]) < 1.02) {
    return;
  }
  // A block on the ground is no cliff.
  const [x, y, z] = add(hit.p, d, 0.35);
  return spanAt(x, Math.max(y, p[1] + 2.6), z) ? undefined : { ...hit, d };
};
const flat = ([x, , z]: Vec3): Vec3 => {
  const l = Math.hypot(x, z) || 1;
  return [x / l, 0, z / l];
};

function* tops(spot: SpotAt, slot: (t: Tint) => number): Generator<undefined, void, undefined> {
  const { rock, tree: wood, palm } = TOPS;
  const rnd = (i: number, k: number) => hash(i, k, 103);
  along(rock.each, (m, way, i) => {
    const hit = cliff(m, way, 43.2 - m.p[1]);
    if (hit) {
      const r = rock.size[0] + rock.size[1] * rnd(i, 1) ** 2;
      const at: Vec3 = [hit.p[0] + hit.d[0] * 0.7 * r, 43.1, hit.p[2] + hit.d[2] * 0.7 * r];
      const h = r * rock.tall * (0.7 + 0.7 * rnd(i, 2));
      crag(spot(at, UP, 1.5, 0).big, at, r, h, slot('rock'), 1.5, 0.7 * rnd(i, 3));
    }
  });
  yield;
  const trees: [Vec3, number][] = [];
  along(wood.each, (m, way, i) => {
    const hit = cliff(m, way, 43.2 - m.p[1]);
    const at = hit && add([hit.p[0], TREES.up, hit.p[2]], hit.d, between(wood.off, rnd(i, 11)));
    // Off the air, and off each other where two legs of the gorge are near.
    if (
      at &&
      offAir(at[0], at[2]) > 1.3 &&
      trees.every(([b]) => Math.hypot(b[0] - at[0], b[2] - at[2]) > 3.6)
    ) {
      trees.push([at, i]);
    }
  });
  for (const [n, [at, i]] of trees.entries()) {
    const [h, r] = [between(wood.tall, rnd(i, 12)), between(wood.crown, rnd(i, 13))];
    tree(spot(at, UP, 1.5, 0).big, at, h, r, 1300 + i, wood.leaves);
    if (n % 12 === 11) {
      yield;
    }
  }
  along(palm.each, (m, way, i) => {
    const hit = cliff(m, way, 43.2 - m.p[1]);
    if (hit) {
      const at = add([hit.p[0], PALMS.up, hit.p[2]], hit.d, between(palm.off, rnd(i, 14)));
      leaning(spot(at, UP, 1.5, 0).big, at, times(hit.d, -1), 1500 + i);
    }
  });
}

const sides = (spot: SpotAt) => {
  const { creeper: vine, root, sill } = SIDES;
  along(vine.each, (m, way, i) => {
    const hit = cliff(m, way, 42.6 - m.p[1]);
    if (hit) {
      const s = spot(hit.p, flat(hit.n), 1.5, 40000 + i);
      creeper(s, between(vine.long, s.r(2) ** 1.6));
    }
  });
  along(root.each, (m, way, i) => {
    const hit = cliff(m, way, 42.4 - m.p[1]);
    if (hit) {
      const s = spot(hit.p, flat(hit.n), 1.5, 41000 + i);
      taproot(s, between(root.long, s.r(2)));
    }
  });
  along(sill.each, (m, way, i) => {
    const rnd = (k: number) => hash(i, k, 105);
    const hit = cliff(m, way, sill.from + (sill.to - sill.from) * rnd(1), 0.6 * (rnd(2) - 0.5));
    if (!hit) {
      return;
    }
    // Out of a crack, no rock under them: a lump there read as a ball stuck on the cliff.
    const s = spot(add(hit.p, hit.d, 0.12), UP, 1.5, 42000 + i);
    if (i % 3) {
      fern(s, between(sill.fern, rnd(4)));
    } else {
      clump(s.big, s.p, between(sill.bush, rnd(4)), CROWNS[i % CROWNS.length], 42000 + i, 40);
    }
    // Short: gone with distance, as the ferns.
    creeper({ ...s, big: s.out, p: hit.p, n: flat(hit.n) }, 0.7 + 1.1 * rnd(5));
  });
};

const feet = (spot: SpotAt) => {
  along(FEET.each, (m, way, i) => {
    const s0 = spot(m.p, UP, 1.5, 44000 + i);
    const hit = cliff(m, way, 1.1, 0.5 * (s0.r(1) - 0.5));
    const low = hit && spanAt(hit.p[0], hit.p[1], hit.p[2])?.[0];
    if (!hit || low === undefined || hit.p[1] - low > 1.6) {
      return;
    }
    const at: Vec3 = [hit.p[0] - 0.3 * hit.d[0], low, hit.p[2] - 0.3 * hit.d[2]];
    const s = { ...spot(at, UP, 1.5, 44000 + i) };
    if (i % 3) {
      // Drawn near the eye only: from one bend to the next.
      fern(s, between(FEET.fern, s.r(2)));
    } else {
      const r = between(FEET.bush, s.r(2));
      clump(s.big, add(at, UP, 0.45 * r), r, CROWNS[(i / 3) % CROWNS.length], 44000 + i, 44);
    }
    tuft({ ...s, p: add(at, hit.d, -0.45) }, 0.4);
  });
  const { each, long, r } = FEET.root;
  along(each, (m, way, i) => {
    const rnd = (k: number) => hash(i, k, 107);
    const hit = cliff(m, way, 0.8);
    if (!hit) {
      return;
    }
    // Out of the rock, down on the ground, along it by bends, in and out of it.
    const len = between(long, rnd(1));
    const turn = 1.7 * (rnd(2) - 0.5);
    const [c, q] = [Math.cos(turn), Math.sin(turn)];
    const [dx, dz] = [-hit.d[0] * c + hit.d[2] * q, -hit.d[2] * c - hit.d[0] * q];
    const rings: Ring[] = [];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      const bend = 0.22 * Math.sin(5 * t + 6 * rnd(3)) * t;
      const [x, z] = [
        hit.p[0] + 0.3 * hit.d[0] + dx * len * t - dz * bend,
        hit.p[2] + 0.3 * hit.d[2] + dz * len * t + dx * bend,
      ];
      const low = spanAt(x, m.p[1] + 1, z)?.[0];
      // One that runs back into the rock shows a stump of it: none.
      if (low === undefined && k > 2) {
        return;
      }
      const y = low ?? m.p[1];
      const up = 0.24 * Math.max(0, 1 - 2.6 * t) + 0.03 * Math.sin(9 * t + 6 * rnd(4));
      rings.push([[x, y + up, z], r * (1.5 - 1.2 * t) * (0.8 + 0.5 * rnd(5))]);
    }
    // The ground is drawn smoother than it is cut, in steps.
    let eased = rings;
    for (let n = 0; n < 4; n++) {
      const was = eased;
      eased = was.map(([p, w], k): Ring => {
        const [a, b] = [was[Math.max(0, k - 1)][0][1], was[Math.min(10, k + 1)][0][1]];
        return [[p[0], (a + p[1] + b) / 3, p[2]], w];
      });
    }
    const s = spot(hit.p, UP, 1.5, 0);
    log(s.big, eased, p => (spanAt(p[0], m.p[1] + 1, p[2])?.[0] ?? p[1]) + 0.04, 0.12, 7, i, 0.7);
  });
};

const blooms = (spot: SpotAt) =>
  along(BLOOMS.each, (m, way, i) => {
    const rnd = (k: number) => hash(i, k, 109);
    const hit = cliff(m, way, 1);
    if (!hit) {
      return;
    }
    const c = add(hit.p, hit.d, -0.9 - 0.8 * rnd(1));
    const n = Math.floor(between(BLOOMS.n, rnd(2)));
    for (let k = 0; k < n; k++) {
      const [a, b] = [6.28 * rnd(10 + k), BLOOMS.wide * Math.sqrt(rnd(30 + k))];
      const [x, z] = [c[0] + Math.cos(a) * b, c[2] + Math.sin(a) * b];
      const y = spanAt(x, m.p[1] + 1, z)?.[0];
      if (y !== undefined) {
        const hue = FLOWERS.hues[(i + (k % 4 ? 0 : 1)) % FLOWERS.hues.length];
        const h = 0.16 + 0.2 * rnd(50 + k);
        flower(spot([x, y, z], UP, 1.5, 0).out, [x, y, z], h, hue, 6.28 * rnd(70 + k));
      }
    }
  });

const lianas = (spot: SpotAt) =>
  LIANAS.forEach(([leg, t, high, sag], i) => {
    const m = midOf(GORGE, leg, t);
    const askew = 0.5 * (hash(i, 1, 111) - 0.5);
    const [a, b] = [cliff(m, m.side, high, askew), cliff(m, times(m.side, -1), high - 0.6, askew)];
    if (!a || !b) {
      return;
    }
    const at = (u: number): Vec3 => {
      const p = add(add(a.p, a.d, 0.2), add(add(b.p, b.d, 0.2), add(a.p, a.d, 0.2), -1), u);
      return [p[0], p[1] - sag * 4 * u * (1 - u) + 0.05 * Math.sin(9 * u + i), p[2]];
    };
    const s = spot(m.p, UP, 1.5, 46000 + i);
    log(
      s.big,
      Array.from({ length: 15 }, (_, k): Ring => [at(k / 14), 0.045 + 0.012 * Math.sin(k * 1.9)]),
      p => p[1],
      1,
      5,
      i,
    );
    for (let k = 1; k < 9; k++) {
      const p = at((k + 0.5 * s.r(k)) / 9);
      creeper(
        { ...s, big: s.out, p, n: m.side, r: q => hash(1000 * i + k, q, 113) },
        0.4 + 1.3 * s.r(20 + k),
      );
    }
  });

/** Creepers off both edges of the bridge of rock, ferns over them. */
const bridge = (spot: SpotAt) => {
  const [c, q] = [Math.cos(ARCH.way), Math.sin(ARCH.way)];
  for (const e of [-1, 1]) {
    for (let i = 0; i < BRIDGE.n; i++) {
      const rnd = (k: number) => hash(i, k, 115 + e);
      const off = ((i + 0.2 + 0.6 * rnd(1)) / BRIDGE.n - 0.5) * 1.9 * ARCH.wide;
      // From the open air before it back to its face, just over its underside.
      const y = ARCH.under - ARCH.drop * (off / ARCH.wide) ** 2 + 0.25 + 1.4 * rnd(2) ** 2;
      const from: Vec3 = [ARCH.at[0] + e * 4 * c - off * q, y, ARCH.at[1] + e * 4 * q + off * c];
      const hit = spanAt(...from) && meet(from, add(from, [-e * c, 0, -e * q], 2));
      if (hit) {
        const s = spot(hit.p, flat(hit.n), 1.5, 47000 + 50 * e + i);
        creeper(s, between(BRIDGE.long, rnd(3) ** 1.5));
        if (i % 2) {
          fern({ ...s, out: s.big }, 0.4 + 0.3 * rnd(4));
        }
      }
    }
  }
};

/** The water of its hollow, as the rock's own pools (rock/pools.ts). */
export const trickle = (): Pool[] =>
  TRICKLE.flatMap(([x, z, r, long], i) => {
    const y = spanAt(x, 35.5, z)?.[0];
    return y === undefined
      ? []
      : [{ p: [x, y, z], r, long, a: 6 * hash(i, 1, 117), b: 6 * hash(i, 2, 117) }];
  });

/** Its stones, in it and at its edge. */
const wet = (spot: SpotAt, slot: (t: Tint) => number) =>
  TRICKLE.forEach(([x, z, r], i) => {
    for (let k = 0; k < WET.n; k++) {
      const rnd = (n: number) => hash(10 * i + k, n, 119);
      const [e, d] = [6.28 * rnd(1), r * (0.75 + 0.6 * rnd(2))];
      const [a, b] = [x + Math.cos(e) * d, z + Math.sin(e) * d];
      const y = spanAt(a, 35.5, b)?.[0];
      if (y !== undefined) {
        const w = between(WET.size, rnd(3) ** 2);
        const at: Vec3 = [a, y - 0.3 * w, b];
        crag(spot(at, UP, 1.5, 0).big, at, w, 1.1 * w, slot('rock'), 1.4, 0.5 * rnd(4));
      }
    }
  });

export function* gorge(
  spot: SpotAt,
  slot: (t: Tint) => number,
): Generator<undefined, void, undefined> {
  yield* tops(spot, slot);
  yield;
  sides(spot);
  yield;
  feet(spot);
  yield;
  blooms(spot);
  lianas(spot);
  bridge(spot);
  wet(spot, slot);
}
