// What the Dreadnought does to the floor (docs/DREADNOUGHT.md): its stomp's reach told and its shock, the ring of its
// fist at the rule's radius, height and speed ("jump"), its charge's lane as wide as it hurts, and the cracks they leave.
import { ACT } from '../../../shared/boss/data';
import { DREAD_BOX, RAM, SLAM, STOMP } from '../../../shared/boss/dread/data';
import { RING_LIFE, ringR } from '../../../shared/boss/dread/ring';
import { TICK_HZ } from '../../../shared/constants/core';
import { hash } from '../../../shared/maths/hash';
import { ray } from '../../../shared/world';
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { drawWave } from '../storm/wave';
import { POINT, circle, point } from '../storm/write';
import { CRACKS, LANE, LIFT, RING, RING_SIDES, STAMP, STEP } from './data';
import type { Motes } from './data';
import { chevron, strip } from '../storm/shapes';
import { target } from './target';
import { locate } from './spots';
import type { Track } from './track';

const ROUND = circle(RING_SIDES);
/** The way of each side's middle. */
const [O, D]: [Vec3, Vec3] = [
  [0, 0, 0],
  [0, 0, 0],
];
/** Numbers of a ring: its floor in two bands, a low wall in two. */
const RING_POINTS = RING_SIDES * 24;

/** The cracks: `add` where a blow lands, `reach` long, `draw` till they are gone. */
export const createCracks = () => {
  const at = new Float64Array(CRACKS.slots * 5).fill(-Infinity);
  let count = 0;
  const rgb = [0, 0, 0];
  return {
    add(x: number, y: number, z: number, reach: number, now: number): void {
      const o = (count++ % CRACKS.slots) * 5;
      [at[o], at[o + 1], at[o + 2], at[o + 3], at[o + 4]] = [now, x, y, z, reach];
    },
    draw(out: Out, now: number): void {
      const a = room(out, CRACKS.slots * CRACKS.n * CRACKS.kinks * 6 * POINT);
      let w = out.length;
      for (let s = 0; s < CRACKS.slots; s++) {
        const o = s * 5;
        const age = now - at[o];
        if (!(age >= 0 && age < CRACKS.life)) {
          continue;
        }
        const [x, y, z, reach] = [
          at[o + 1],
          at[o + 2] + LIFT * 0.6 + s * 0.002,
          at[o + 3],
          at[o + 4],
        ];
        const hot = Math.max(0, 1 - age / CRACKS.cool) ** 2;
        for (let i = 0; i < 3; i++) {
          rgb[i] = CRACKS.cold[i] + (CRACKS.hot[i] - CRACKS.cold[i]) * hot;
        }
        const left = Math.min(1, (CRACKS.life - age) / CRACKS.gone);
        // They run out, then close from their ends.
        const run = Math.min(1, 0.35 + age / 0.12) * left;
        for (let j = 0; j < CRACKS.n; j++) {
          const own = hash(j, s, 91);
          let way = ((j + own) * 2 * Math.PI) / CRACKS.n;
          const step = (reach * run * (0.55 + 0.45 * hash(j, s, 92))) / CRACKS.kinks;
          let [px, pz] = [x + Math.cos(way) * 0.12, z + Math.sin(way) * 0.12];
          for (let k = 0; k < CRACKS.kinks; k++) {
            way += 1.1 * (hash(j * 7 + k, s, 93) - 0.5);
            const [qx, qz] = [px + Math.cos(way) * step, pz + Math.sin(way) * step];
            const [p, q] = [1 - k / CRACKS.kinks, 1 - (k + 1) / CRACKS.kinks];
            const [sx, sz] = [
              -Math.sin(way) * CRACKS.half * left,
              Math.cos(way) * CRACKS.half * left,
            ];
            w = point(a, w, px - sx * p, y, pz - sz * p, rgb);
            w = point(a, w, px + sx * p, y, pz + sz * p, rgb);
            w = point(a, w, qx + sx * q, y, qz + sz * q, rgb);
            w = point(a, w, px - sx * p, y, pz - sz * p, rgb);
            w = point(a, w, qx + sx * q, y, qz + sz * q, rgb);
            w = point(a, w, qx - sx * q, y, qz - sz * q, rgb);
            [px, pz] = [qx, qz];
          }
        }
      }
      out.length = w;
    },
  };
};
export type Cracks = ReturnType<typeof createCracks>;

/** How far the charge told along `line` can take it: past its mark as the rule says, or to what stops its hull. */
export const runs = (world: World, T: Track): number => {
  const d = T.foe.on ? Math.hypot(T.foe.x - T.x, T.foe.z - T.z) : RAM.to;
  let far = Math.min(RAM.to, d) + RAM.past;
  [D[0], D[1], D[2]] = [-Math.sin(T.line), 0, -Math.cos(T.line)];
  for (let s = -1; s <= 1; s++) {
    const off = s * 0.95 * DREAD_BOX[0];
    [O[0], O[1], O[2]] = [T.x - D[2] * off, T.y + 0.7, T.z + D[0] * off];
    far = Math.min(far, ray(world, O, D, far));
  }
  return far;
};

export const createFloor = (world: World, motes: Motes, cracks: Cracks) => {
  /** How far each side of each ring goes before a wall or a cover: read once as it is told. */
  const free = T0.map(() => new Float64Array(RING_SIDES));
  /** Where it last stamped. */
  const spot = { x: 0, y: 0, z: 0 };
  /** The act seen last, the charge's start and length. */
  let act = -1;
  let [x0, z0, long, dusted, stamped] = [0, 0, 0, 0, -Infinity];

  const rings = (out: Out, T: Track, now: number): void => {
    for (let n = 0; n < T.rings.length; n++) {
      const g = T.rings[n];
      const age = (now - g.at) * TICK_HZ;
      if (!(age < RING_LIFE)) {
        continue;
      }
      const wide = free[n];
      if (g.fresh) {
        g.fresh = false;
        [O[0], O[1], O[2]] = [g.x, g.y + SLAM.h / 2, g.z];
        for (let i = 0; i < RING_SIDES; i++) {
          const way = ((i + 0.5) * 2 * Math.PI) / RING_SIDES;
          [D[0], D[1], D[2]] = [Math.cos(way), 0, Math.sin(way)];
          wide[i] = ray(world, O, D, SLAM.range);
        }
        cracks.add(g.x, g.y, g.z, 3.2, now);
        const p = locate('palm', g.x, g.y, g.z, T.yaw);
        motes.burst('dust', 14, p[0], g.y + 0.1, p[2], 5, 3.4, g.y, now);
        motes.burst('chip', 9, p[0], g.y + 0.1, p[2], 4, 6, g.y, now);
      }
      const r = ringR(Math.max(0, age));
      const [r0, r1] = [r - SLAM.half, r + SLAM.half];
      const a = room(out, RING_POINTS * POINT);
      let w = out.length;
      const [y, z] = [g.y + LIFT, g.z];
      // Its last metres it sinks.
      const left = Math.min(1, (RING_LIFE - age) / 12);
      const blow = Math.floor(now * RING.dust);
      for (let i = 0; i < RING_SIDES; i++) {
        if (r > wide[i]) {
          continue;
        }
        const [ax, az, bx, bz] = [
          ROUND[2 * i],
          ROUND[2 * i + 1],
          ROUND[2 * i + 2],
          ROUND[2 * i + 3],
        ];
        // The floor it holds: dark at its edges, hot in its middle.
        w = quad(a, w, g.x, y, z, ax, az, bx, bz, r0, r, 0, 0, RING.edge, RING.floor);
        w = quad(a, w, g.x, y, z, ax, az, bx, bz, r, r1, 0, 0, RING.floor, RING.edge);
        // And how high it stands: the rule's height at its highest.
        const h = SLAM.h * left;
        const [p, q] = [
          1 - RING.jag * hash(i, n, 94),
          1 - RING.jag * hash((i + 1) % RING_SIDES, n, 94),
        ];
        w = wall(a, w, g.x, y, z, ax, az, bx, bz, r, h * p, h * q);
        w = wall(a, w, g.x, y, z, ax, az, bx, bz, r + 0.12, h * p * 0.55, h * q * 0.55);
      }
      out.length = w;
      if (blow !== dusted) {
        dusted = blow;
        const i = Math.floor(RING_SIDES * hash(blow, 1, 95));
        if (r < wide[i]) {
          const [u, v] = [ROUND[2 * i], ROUND[2 * i + 1]];
          motes.add('dust', g.x + u * r, g.y + 0.1, g.z + v * r, u * 3, 1.6, v * 3, g.y, now);
        }
      }
    }
  };

  /** The charge's lane, from `from` metres down it to its end, `k` of its light. */
  const lane = (
    out: Out,
    T: Track,
    from: number,
    to: number,
    k: number,
    eye: Vec3,
    now: number,
  ): void => {
    const [fx, fz] = [-Math.sin(T.line), -Math.cos(T.line)];
    const [sx, sz] = [-fz, fx];
    const a = room(out, (4 * 6 + 6 + LANE.most * 12) * POINT);
    let w = out.length;
    const y = T.y + LIFT;
    const rgb = k < 1 ? DIM : LANE.rgb;
    if (to - from > 0.2) {
      for (let s = -1; s <= 1; s += 2) {
        const off = s * (RAM.r - LANE.rail);
        const [ax, az] = [x0 + fx * from + sx * off, z0 + fz * from + sz * off];
        const [bx, bz] = [x0 + fx * to + sx * off, z0 + fz * to + sz * off];
        w = strip(a, w, ax, y, az, bx, bz, LANE.rail * 1.9, LANE.base, eye);
        w = strip(a, w, ax, y + STEP, az, bx, bz, LANE.rail, rgb, eye);
      }
      // Its end, across.
      const [ex, ez] = [x0 + fx * to, z0 + fz * to];
      w = strip(
        a,
        w,
        ex - sx * RAM.r,
        y + STEP,
        ez - sz * RAM.r,
        ex + sx * RAM.r,
        ez + sz * RAM.r,
        LANE.rail,
        rgb,
        eye,
      );
      const run = (now * LANE.pace) % LANE.gap;
      for (let i = 0; i < LANE.most; i++) {
        const d = LANE.from + run + i * LANE.gap;
        if (d > to - 0.4) {
          break;
        }
        if (d > from) {
          const c = LANE.chevron;
          const wide = RAM.r * 0.62;
          w = chevron(
            a,
            w,
            x0 + fx * d,
            y + STEP,
            z0 + fz * d,
            fx * 2 * c,
            fz * 2 * c,
            sx * wide,
            sz * wide,
            rgb,
          );
        }
      }
    }
    out.length = w;
  };

  return (out: Out, T: Track, eye: Vec3, now: number): void => {
    const was = act;
    act = T.act;
    if (act === ACT.STOMP_WIND) {
      const wind = STOMP.wind / TICK_HZ;
      const t = Math.min(1, (now - T.since) / wind);
      target(out, T.x, T.y, T.z, STOMP.from, t, wind * (1 - t), false, eye);
    }
    if (act === ACT.STOMP && was === ACT.STOMP_WIND) {
      stamped = now;
      [spot.x, spot.y, spot.z] = [T.x, T.y, T.z];
      const p = locate('footR', T.x, T.y, T.z, T.yaw);
      cracks.add(p[0], T.y, p[2], 2.2, now);
      motes.burst('dust', 20, p[0], T.y + 0.1, p[2], 7.5, 2.4, T.y, now);
      motes.burst('chip', 8, p[0], T.y + 0.1, p[2], 4, 6, T.y, now);
    }
    drawWave(out, spot.x, spot.y, spot.z, now - stamped, STAMP, STOMP.from);
    rings(out, T, now);
    if (act === ACT.RAM_WIND) {
      [x0, z0, long] = [T.x, T.z, runs(world, T)];
      const k = Math.min(1, (now - T.since) / LANE.runs);
      lane(out, T, LANE.from, LANE.from + (long - LANE.from) * k, 1, eye, now);
    } else if (act === ACT.RAM) {
      const gone = Math.hypot(T.x - x0, T.z - z0) + (now - T.told) * RAM.pace;
      lane(out, T, Math.max(LANE.from, gone + 1), long, LANE.dim, eye, now);
    }
    cracks.draw(out, now);
  };
};
const DIM = LANE.rgb.map(c => c * LANE.dim);
const T0 = Array.from({ length: RING.slots }, (_, i) => i);

type Rgb = readonly number[];
type Store = Parameters<typeof point>[0];
/** Writes a side of a ring lying on the floor, from the radius `r0` to `r1`. */
const quad = (
  a: Store,
  w: number,
  x: number,
  y: number,
  z: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  r0: number,
  r1: number,
  h0: number,
  h1: number,
  c0: Rgb,
  c1: Rgb,
): number => {
  w = point(a, w, x + ax * r0, y + h0, z + az * r0, c0);
  w = point(a, w, x + ax * r1, y + h1, z + az * r1, c1);
  w = point(a, w, x + bx * r1, y + h1, z + bz * r1, c1);
  w = point(a, w, x + ax * r0, y + h0, z + az * r0, c0);
  w = point(a, w, x + bx * r1, y + h1, z + bz * r1, c1);
  w = point(a, w, x + bx * r0, y + h0, z + bz * r0, c0);
  return w;
};
/** Writes a side of it standing, `h` high at one end, `g` at the other. */
const wall = (
  a: Store,
  w: number,
  x: number,
  y: number,
  z: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  r: number,
  h: number,
  g: number,
): number => {
  const [px, pz, qx, qz] = [x + ax * r, z + az * r, x + bx * r, z + bz * r];
  w = point(a, w, px, y, pz, RING.foot);
  w = point(a, w, qx, y, qz, RING.foot);
  w = point(a, w, qx, y + g, qz, RING.top);
  w = point(a, w, px, y, pz, RING.foot);
  w = point(a, w, qx, y + g, qz, RING.top);
  w = point(a, w, px, y + h, pz, RING.top);
  return w;
};
