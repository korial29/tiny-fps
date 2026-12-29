// The wind of the ship that leaves (flight.ts) or lands (arrival.ts) on the clearing's ground: dust and torn grass driven
// out from under it and curling up, less the higher it is. All of it a function of the time. No DOM, no GL.
import { ROLE } from '../../../shared/kit';
import type { CavesDef } from '../../../shared/caves/types';
import { lcg } from '../../../shared/maths/rng';
import { basis, dress, place, smooth } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { ease, span } from '../../shape/ease';
import type { Out } from '../../verts';
import { through } from '../cast/track';
import { mannerOf, powerAt } from './flight';
import { BLOWN, CLEAR, CURL, DUST, FROM, GRASS, GREENS, SPENT, WIND } from './wash.data';

const STILL: Vec3 = [0, 0, 0];
const UPRIGHT: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
/** The rover dust's puff (vehicle/dust.ts): grey smoke, layer -3, its thickness in green. */
const PUFF = dress(
  smooth(
    [
      [0, -1],
      [0.8, -0.55],
      [0.8, 0.55],
      [0, 1],
    ],
    7,
  ),
  [0.4, 0.42, 0.41],
);
for (let i = 8; i < PUFF.length; i += 10) {
  PUFF[i] = -3;
}
/** A blade of grass a metre long, bent in its middle, seen from both sides (the painted layer, -2); `w` its half width. */
const blade = (w: number): number[] => {
  const p: Vec3[] = [
    [-w * 0.6, 0, -0.5],
    [w * 0.6, 0, -0.5],
    [-w, 0.12, 0.05],
    [w, 0.12, 0.05],
    [0, -0.04, 0.5],
  ];
  return [0, 1, 2, 1, 3, 2, 2, 3, 4, 0, 2, 1, 1, 2, 3, 2, 4, 3].flatMap(i => [
    ...p[i],
    ...[0, 1, 0, 1, 1, -2, 1],
  ]);
};
const [BLADE, LEAF] = [blade(0.07), blade(0.26)];

/** One bit: when it leaves the ground, for how long, from where on the map, which way and how fast; its own numbers. */
interface Bit {
  t: number;
  lasts: number;
  at: readonly [x: number, z: number];
  way: number;
  fast: number;
  k: readonly number[];
}

/** A ship over the ground, by seconds: where it is from its berth, its rotors' power, from when till when it blows; how much and how fast. */
export interface Blower {
  at: (t: number) => readonly number[];
  power: (t: number) => number;
  from: number;
  till: number;
  much: number;
  fast: number;
  /** Its dust's thickness and tint, DUST's when absent. */
  dust?: { readonly thick: number; readonly tint: readonly [number, number] };
}

/** All that `b` blows off the ground round `stand`, `a` second at most. */
const bitsOf = (
  stand: CavesDef['ship'],
  b: Blower,
  a: number,
  lasts: readonly [number, number],
  seed: number,
): Bit[] => {
  const rnd = lcg(seed);
  const out: Bit[] = [];
  const step = 1 / (a * b.much);
  for (let t = b.from; t < b.till; t += step) {
    const k = Array.from({ length: 8 }, rnd);
    const [x, y, z] = b.at(t);
    const wind = b.power(t) ** 2 * Math.exp(-y / WIND.high);
    if (k[0] > wind) {
      continue;
    }
    // Not evenly round it: it goes out most between its engines.
    const way = 6.283 * k[1];
    const r = FROM[0] + FROM[1] * k[2];
    out.push({
      t: t + step * (k[3] - 0.5),
      lasts: lasts[0] + lasts[1] * k[4],
      at: [stand.at[0] + x + Math.cos(way) * r, stand.at[2] + z + Math.sin(way) * r],
      way: way + 0.5 * (k[5] - 0.5),
      fast: b.fast * (0.45 + 0.55 * wind) * (0.55 + 0.6 * k[6]) * (1 + 0.3 * Math.cos(2 * way)),
      k: Array.from({ length: 4 }, rnd),
    });
  }
  return out;
};

/** What `b` blows off the ground `stand` is on: worked out at once, then drawn at any `t`. */
export const blownBy = (stand: CavesDef['ship'], b: Blower) => {
  const ground = stand.at[1];
  const raised = b.dust ?? DUST;
  const of = {
    dust: bitsOf(stand, b, BLOWN.dust, DUST.lasts, 7),
    grass: bitsOf(stand, b, BLOWN.grass, GRASS.lasts, 19),
  };
  // The last of it is down again.
  const over = b.till + GRASS.lasts[0] + GRASS.lasts[1] + 0.1;
  return (out: Out, eye: Vec3, t: number): void => {
    if (t <= b.from - 0.1 || t >= over) {
      return;
    }
    for (const { t: from, lasts, at, way, fast, k } of of.dust) {
      const s = t - from;
      if (s <= 0 || s >= lasts) {
        continue;
      }
      const u = s / lasts;
      const far = (fast / SPENT) * (1 - Math.exp(-SPENT * s));
      const r = DUST.r * (0.7 + 0.6 * k[0]) + DUST.swells * (0.6 + 0.8 * k[1]) * Math.sqrt(u) * u;
      const up = CURL.up * (0.4 + k[2]) * Math.max(0, s - CURL.after) ** 1.5;
      const thick = raised.thick * ease(span(u, 0, 0.14)) * (1 - ease(span(u, 0.3, 1)));
      const p: Vec3 = [
        at[0] + Math.cos(way) * far,
        ground + 0.35 * r + up,
        at[1] + Math.sin(way) * far,
      ];
      const near = ease(span(Math.hypot(...p.map((v, i) => v - eye[i])), CLEAR[0] + r, CLEAR[1]));
      const [grey, blue] = raised.tint;
      const size: Vec3 = [r * 1.25, r * (0.6 + 0.4 * u), r * 1.25];
      place(out, PUFF, p, UPRIGHT, STILL, size, [grey * (0.92 + 0.16 * k[3]), thick * near, blue]);
    }
    for (const { t: from, lasts, at, way, fast, k } of of.grass) {
      const s = t - from;
      if (s <= 0 || s >= lasts) {
        continue;
      }
      const far = (1.15 * fast * (1 - Math.exp(-SPENT * s))) / SPENT;
      // Thrown up, then it sinks as slowly as a leaf does.
      const lift = GRASS.up[0] + GRASS.up[1] * k[0] ** 2;
      const y = Math.max(0.03, (lift / 2.4) * (1 - Math.exp(-2.4 * s)) - 0.75 * s * s);
      const wander = 0.25 * Math.sin(5 * s + 6 * k[1]);
      const p: Vec3 = [
        at[0] + Math.cos(way) * far - Math.sin(way) * wander,
        ground + y,
        at[1] + Math.sin(way) * far + Math.cos(way) * wander,
      ];
      const spin = 6.283 * GRASS.spins * (0.5 + k[2]) * s;
      const leaf = Math.floor(97 * k[3]) % GRASS.leaf === 0;
      const long = GRASS.long[0] + GRASS.long[1] * k[1];
      place(
        out,
        leaf ? LEAF : BLADE,
        p,
        basis(way + 6 * k[1] + 0.4 * spin, spin, 0.7 * spin + 3 * k[0]),
        STILL,
        long * ease(span(s, 0, 0.08)) * (1 - ease(span(s / lasts, 0.8, 1))),
        GREENS[Math.floor(3 * k[2]) % 3],
      );
    }
  };
};

/** The same of the ship of `role` as it leaves `stand` (the scene `leave`). */
export const createWash = (stand: CavesDef['ship']) => {
  let of: { role: number; draw: ReturnType<typeof blownBy> } | undefined;
  return (out: Out, eye: Vec3, t: number, role: number = ROLE.MARINE): void => {
    if (of?.role !== role) {
      const m = mannerOf(role);
      const [at, power] = [(s: number) => through(m.way, s), (s: number) => powerAt(m, s)];
      of = { role, draw: blownBy(stand, { at, power, ...WIND, ...m.wash }) };
    }
    of.draw(out, eye, t);
  };
};
