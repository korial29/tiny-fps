// The rock that comes down behind him (docs/CAVES.md "The rockfall"), drawn with the map's own stone: one mesh, made as the level
// loads, its stones where they lie. While it falls each is turned and moved from there; after it they are one draw.
import { GROUND } from '../../../shared/caves/outside.data';
import { rng } from '../../../shared/maths/rng';
import { TEX } from '../../../shared/types';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { WeakDraw } from '../../render/scene';
import { ID, ORIGIN, mesh } from '../../render/store';
import type { Draw, Mesh } from '../../render/store';
import { turn } from '../../rig';
import { ease, span } from '../../shape/ease';
import type { Tint } from '../data';
import { add } from '../dress/shapes';
import { hewn, laid } from './block';
import { rockNow } from './clock';
import { FALLS, LOOK, SMALL, SUNK } from './data';
import { fallsOf, groupsOf, poseAt, stillAt } from './fall';
import { EARTH, heapAt, outAt, stonesOf } from './heap';
import type { Stone } from './heap';

/** It is seen from the clearing alone: from east of this x and over this y. */
const SEEN = { x: 58, y: 32 };

type Slot = (t: Tint) => number;
type Lit = (p: Vec3, n: Vec3) => number;

/** Its vertices a part at a time, the earth's, then each group's: where each part ends, in floats. */
function* cast(
  out: number[],
  stones: readonly Stone[],
  slot: Slot,
  lit: Lit,
): Generator<undefined, number[], undefined> {
  const ends: number[] = [];
  /** Darker the deeper it is in the heap. */
  const deep = ([x, y, z]: Vec3) =>
    1 - 0.55 * Math.max(0, Math.min(1, (heapAt(x, z) + GROUND - y - 0.05) / 0.7));
  const put =
    (l: number, s: number, green = 0) =>
    (p: Vec3, n: Vec3) => {
      out.push(...p, ...n, 0, green, TEX.ROCK, 2 * s + Math.min(1.9, l * deep(p)));
    };
  const { x, z, cell } = EARTH;
  const [nx, nz] = [Math.ceil((x[1] - x[0]) / cell), Math.ceil((z[1] - z[0]) / cell)];
  const point = (i: number, j: number): [Vec3, Vec3] => {
    const [a, b] = [x[0] + i * cell, z[0] + j * cell];
    const high = heapAt(a, b);
    return [[a, GROUND + high - SUNK.earth * Math.max(0, Math.min(1, high)), b], outAt(a, b)];
  };
  for (let i = 0; i < nx; i++) {
    const [p, n] = point(i, nz / 2);
    const earth = put(LOOK.earth * lit(add(p, n, 0.4), n), slot('warm'));
    for (let j = 0; j < nz; j++) {
      const q = [point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j)];
      [0, 1, 2, 0, 2, 3].forEach(k => earth(...q[k]));
    }
  }
  ends.push(out.length);
  yield;
  let count = 0;
  for (const group of groupsOf(stones)) {
    for (const { at, q, half, r, cuts, tint, seed } of group) {
      const n = outAt(at[0], at[2]);
      const own = rng(seed);
      const green = r > SMALL && own() < LOOK.mossy ? LOOK.moss : 0;
      const to = put(LOOK.light * lit(add(at, n, 0.6 * r), n), slot(tint), green);
      const sides = hewn(half, cuts, own);
      laid((p, m) => to(add(at, turn(q, p)), turn(q, m)), sides, r < SMALL ? 0 : 0.03 + 0.035 * r);
      if (++count % 10 === 0) {
        yield;
      }
    }
    ends.push(out.length);
  }
  return ends;
}

/** It, made a part at a time; nothing of it is drawn before it falls (clock.ts). */
export function* createRockfall(
  slot: Slot,
  lit: Lit,
): Generator<undefined, WeakDraw['pieces'], undefined> {
  const stones = stonesOf();
  const all = fallsOf(stones);
  yield;
  const v: number[] = [];
  const ends = yield* cast(v, stones, slot, lit);
  yield;
  const whole = mesh('caves:rockfall', out => {
    for (let i = 0; i < v.length; i += STRIDE) {
      out.push(...v.slice(i, i + STRIDE));
    }
  });
  const part = (k: number): Mesh => {
    const from = (ends[k - 1] ?? 0) / STRIDE;
    return { first: whole.first + from, count: ends[k] / STRIDE - from };
  };
  const lies: Draw = { m: whole, q: ID, t: ORIGIN, k: 1 };
  const earth: Draw = { m: part(0), q: ID, t: [0, 0, 0], k: 1 };
  const each = all.map((_, k): Draw => ({ m: part(k + 1), q: [0, 0, 0, 1], t: [0, 0, 0], k: 1 }));
  const still = Math.max(...all.map(stillAt));
  return (pieces, _, eye) => {
    const t = rockNow();
    if (t === undefined || eye[0] < SEEN.x || eye[1] < SEEN.y) {
      return;
    }
    if (t >= still) {
      pieces.push(lies);
      return;
    }
    // The earth heaps up under them, behind what lands.
    if (t > FALLS.first) {
      earth.t[1] = -7.2 * (1 - ease(span(t, FALLS.first, FALLS.shut + 0.2)));
      pieces.push(earth);
    }
    all.forEach((f, k) => {
      if (poseAt(f, t, each[k].q, each[k].t)) {
        pieces.push(each[k]);
      }
    });
  };
}
