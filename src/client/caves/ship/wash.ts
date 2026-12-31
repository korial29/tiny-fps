// The wind of the ship that leaves (flight.ts) or lands (arrival.ts) on the clearing's ground: dust and torn grass driven
// out from under it and curling up, less the higher it is. All of it a function of the time. No DOM, no GL.
import { ROLE } from '../../../shared/kit';
import type { CavesDef } from '../../../shared/caves/types';
import { lcg } from '../../../shared/maths/rng';
import { basis, place } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { ease, span } from '../../shape/ease';
import type { Out } from '../../verts';
import { through } from '../cast/track';
import { mannerOf, powerAt } from './flight';
import { BLOWN, CURL, DUST, EARTHS, FROM, GRASS, GREENS, SPENT, WIND } from './wash.data';

const STILL: Vec3 = [0, 0, 0];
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

/** A grain of a veil: its place in the veil's roll, as an angle and a share of its size, and across it; its own numbers. */
type Grain = readonly [turn: number, out: number, across: number, k: number, size: number];

/** The veils' grains, dense in a veil's middle and ever thinner outward: no edge to see. Each veil takes its own run of them. */
const grainsOf = (n: number): Grain[] => {
  const rnd = lcg(31);
  const bell = () => rnd() + rnd() + rnd() - 1.5;
  return Array.from({ length: n }, () => [
    6.283 * rnd(),
    Math.abs(bell()) * 1.1,
    bell() * 1.5,
    rnd(),
    0.6 + 0.8 * rnd(),
  ]);
};
const GRAINS = grainsOf(DUST.grains * 23);

/** One grain: a sliver from `p` back along (x, y, z), `w` wide, its face to the eye. */
export const sliver = (
  out: Out,
  p: Vec3,
  back: Vec3,
  w: number,
  eye: Vec3,
  [r, g, b]: Vec3,
): void => {
  const [ex, ey, ez] = [eye[0] - p[0], eye[1] - p[1], eye[2] - p[2]];
  const [bx, by, bz] = back;
  let [sx, sy, sz] = [by * ez - bz * ey, bz * ex - bx * ez, bx * ey - by * ex];
  const k = w / 2 / Math.max(Math.hypot(sx, sy, sz), 1e-6);
  [sx, sy, sz] = [sx * k, sy * k, sz * k];
  out.push(p[0] + sx, p[1] + sy, p[2] + sz, 0, 1, 0, r, g, -2, b);
  out.push(p[0] + bx, p[1] + by, p[2] + bz, 0, 1, 0, r, g, -2, b);
  out.push(p[0] - sx, p[1] - sy, p[2] - sz, 0, 1, 0, r, g, -2, b);
};

/** One veil of dust, `s` seconds after it left the ground: its grains stream outward, and roll up and back over it. */
const veil = (out: Out, eye: Vec3, ground: number, bit: Bit, s: number, run: number): void => {
  const { lasts, at, way, fast, k } = bit;
  const u = s / lasts;
  const slows = Math.exp(-SPENT * s);
  const far = (fast / SPENT) * (1 - slows);
  const r = DUST.r * (0.7 + 0.6 * k[0]) + DUST.swells * (0.6 + 0.8 * k[1]) * Math.sqrt(u);
  const up = CURL.up * (0.4 + k[2]) * Math.max(0, s - CURL.after) ** 1.5;
  const [c, z] = [Math.cos(way), Math.sin(way)];
  const roll = DUST.rolls * (0.7 + 0.6 * k[3]);
  for (let i = 0; i < DUST.grains; i++) {
    const [turn, wide, across, own, size] = GRAINS[(run * DUST.grains + i) % GRAINS.length];
    // They come in and go out one by one: the veil thins, it does not shrink.
    const shows =
      ease(span(u, 0.15 * own, 0.15 * own + 0.1)) *
      (1 - ease(span(u, 0.35 + 0.5 * own, 0.5 + 0.5 * own)));
    if (shows < 0.05) {
      continue;
    }
    const a = turn + roll * s;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const along = far - ca * wide * r;
    const side = across * r;
    const p: Vec3 = [
      at[0] + c * along - z * side,
      ground + 0.04 + up * (0.3 + 0.7 * wide) + DUST.flat * r * wide * (1 + sa),
      at[1] + z * along + c * side,
    ];
    const d = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]);
    const near = ease(span(d, DUST.clear[0], DUST.clear[1]));
    if (near < 0.05) {
      continue;
    }
    // Drawn out along its way through the air.
    const [vo, vy] = [fast * slows + sa * wide * r * roll, DUST.flat * r * wide * ca * roll];
    const long = DUST.trail * shows * size;
    const back: Vec3 = [-c * vo * long, -vy * long - 0.02, -z * vo * long];
    const w = Math.max(DUST.wide * size, d * DUST.least) * shows * near;
    sliver(out, p, back, w, eye, EARTHS[(run + i) % EARTHS.length]);
  }
};

/** What `b` blows off the ground `stand` is on: worked out at once, then drawn at any `t`. */
export const blownBy = (stand: CavesDef['ship'], b: Blower) => {
  const ground = stand.at[1];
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
    of.dust.forEach((bit, run) => {
      const s = t - bit.t;
      if (s > 0 && s < bit.lasts) {
        veil(out, eye, ground, bit, s, run);
      }
    });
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
