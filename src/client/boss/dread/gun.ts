// The Dreadnought's rotary gun (docs/DREADNOUGHT.md "Rotary gun"): told by the line on the floor its sweep starts from
// and the arc it takes, its muzzle glowing as the barrels come up; then its burst down the rule's line: "take cover".
import { ACT } from '../../../shared/boss/data';
import { GUN } from '../../../shared/boss/dread/data';
import { hash } from '../../../shared/maths/hash';
import { ray } from '../../../shared/world';
import type { World } from '../../../shared/world';
import { SHOT } from '../../dread/acts/data';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { RIBBON, ribbon } from '../storm/ribbon';
import { POINT } from '../storm/write';
import { chevron } from './beam';
import { AIMS, LIFT, MUZZLE, STEP, TRACERS } from './data';
import type { Motes } from './motes';
import { star, strip } from './shapes';
import { locate } from './spots';
import type { Track } from './track';

const WIND = GUN.wind / 60;
/** Of each tracer: when, where from, the way it goes, the metres it has, its height at the end. */
const KEPT = 8;
const DASHES = Math.ceil(GUN.range / AIMS.step) + 1;
const [O, D]: [Vec3, Vec3] = [
  [0, 0, 0],
  [0, 0, 0],
];

export const createGun = (world: World, motes: Motes) => {
  const shots = new Float64Array(TRACERS.slots * KEPT).fill(-Infinity);
  let count = 0;
  let next = 0;

  /** How far a shot goes along `line` from its axis. */
  const sees = (T: Track, line: number): number => {
    [O[0], O[1], O[2]] = [T.x, T.y + TRACERS.sees, T.z];
    [D[0], D[1], D[2]] = [-Math.sin(line), 0, -Math.cos(line)];
    return ray(world, O, D, GUN.range);
  };

  /** Dashes along `line` on the floor, `k` of the way to where it stops; how far that is. */
  const lane = (out: Out, T: Track, line: number, k: number, eye: Vec3): number => {
    const far = sees(T, line);
    const [fx, fz, to] = [D[0], D[2], AIMS.from + (far - AIMS.from) * k];
    const a = room(out, DASHES * 12 * POINT);
    let w = out.length;
    for (let p: number = AIMS.from; p < to; p += AIMS.step) {
      const q = Math.min(to, p + AIMS.dash);
      const [ax, az, bx, bz] = [T.x + fx * p, T.z + fz * p, T.x + fx * q, T.z + fz * q];
      w = strip(a, w, ax, T.y + LIFT, az, bx, bz, AIMS.dark, AIMS.base, eye);
      w = strip(a, w, ax, T.y + LIFT + STEP, az, bx, bz, AIMS.half, AIMS.rgb, eye);
    }
    out.length = w;
    return far;
  };

  /** The arc it will sweep, on the floor where its mark stands, an arrow at its end. */
  const arc = (out: Out, T: Track, k: number, eye: Vec3): void => {
    const off = T.foe.on ? Math.hypot(T.foe.x - T.x, T.foe.z - T.z) : 10;
    const r = Math.max(4, Math.min(off, sees(T, T.line)));
    const a = room(out, (AIMS.arcs + 2) * 6 * POINT);
    let w = out.length;
    const sweep = T.arc * k;
    const y = T.y + LIFT + 2 * STEP;
    for (let i = 0; i < AIMS.arcs; i++) {
      const [p, q] = [T.line + (sweep * i) / AIMS.arcs, T.line + (sweep * (i + 0.6)) / AIMS.arcs];
      w = strip(
        a,
        w,
        T.x - Math.sin(p) * r,
        y,
        T.z - Math.cos(p) * r,
        T.x - Math.sin(q) * r,
        T.z - Math.cos(q) * r,
        AIMS.half,
        AIMS.rgb,
        eye,
      );
    }
    const [s, c, way] = [Math.sin(T.line + sweep), Math.cos(T.line + sweep), Math.sign(T.arc) || 1];
    w = chevron(
      a,
      w,
      T.x - s * r,
      y,
      T.z - c * r,
      -c * way * 0.8,
      s * way * 0.8,
      -s * 0.7,
      -c * 0.7,
      AIMS.rgb,
    );
    out.length = w;
  };

  const winds = (out: Out, T: Track, eye: Vec3, now: number): void => {
    const t = Math.min(1, (now - T.since) / WIND);
    lane(out, T, T.line, Math.min(1, t / AIMS.runs), eye);
    arc(out, T, Math.min(1, t / AIMS.runs), eye);
    const g = AIMS.glow;
    const [x, y, z] = locate('muzzle', T.x, T.y, T.z, T.yaw);
    const r = g.r[0] + (g.r[1] - g.r[0]) * t * t;
    // Its three arms go round with the barrels, faster and faster.
    star(out, x, y, z, r * 1.5, r * 0.75, g.arms * 2, g.rgb, g.rim, -26 * t * t, eye, 0.1);
  };

  /** A shot leaves: its way is the rule's line then. */
  const fires = (T: Track, now: number): void => {
    const n = count++;
    const o = (n % TRACERS.slots) * KEPT;
    const line = T.way(now) + 0.012 * (hash(n, 1, 89) - 0.5);
    const far = sees(T, line);
    const [x, y, z] = locate('muzzle', T.x, T.y, T.z, T.yaw);
    [shots[o], shots[o + 1], shots[o + 2], shots[o + 3]] = [now, x, y, z];
    [shots[o + 4], shots[o + 5], shots[o + 6]] = [D[0], D[2], far];
    shots[o + 7] = T.y + TRACERS.y[0] + (TRACERS.y[1] - TRACERS.y[0]) * hash(n, 2, 89);
    // Its case, out of its right side.
    motes.add('spark', x, y, z, -D[2] * 2, 2.5, D[0] * 2, T.y, now);
  };

  const flies = (out: Out, T: Track, eye: Vec3, now: number): void => {
    const a = room(out, TRACERS.slots * 4 * RIBBON);
    let w = out.length;
    for (let o = 0; o < shots.length; o += KEPT) {
      const age = now - shots[o];
      const [fx, fz, far] = [shots[o + 4], shots[o + 5], shots[o + 6]];
      if (!(age >= 0) || !Number.isFinite(far)) {
        continue;
      }
      // Metres down the rule's line from its axis: the muzzle is some 1.5 m along it, and beside it.
      const [mx, my, mz, end] = [shots[o + 1], shots[o + 2], shots[o + 3], shots[o + 7]];
      const start = (mx - T.x) * fx + (mz - T.z) * fz;
      const run = start + age * TRACERS.pace;
      if (run - TRACERS.long >= far) {
        // It struck: once.
        shots[o + 6] = NaN;
        if (far < GUN.range - 0.01) {
          const [hx, hz] = [T.x + fx * (far - 0.08), T.z + fz * (far - 0.08)];
          motes.add('dust', hx, end, hz, -fx * 1.6, 0.6, -fz * 1.6, T.y, now);
          motes.burst('spark', 3, hx, end, hz, 3.5, 3, T.y, now, -fx * 4, -fz * 4);
          motes.add('chip', hx, end, hz, -fx * 2.5, 2.4, -fz * 2.5, T.y, now);
        }
        continue;
      }
      // From beside the line on to it, then down it: three lengths.
      const [head, tail] = [Math.min(far, run), Math.max(start, run - TRACERS.long)];
      for (let j = 0; j < 2; j++) {
        const mid = Math.max(tail, Math.min(head, start + TRACERS.joins));
        for (let i = 0; i < 2; i++) {
          const [p, q] = i ? [mid, head] : [tail, mid];
          if (q - p < 1e-3) {
            continue;
          }
          const [u, v] = [
            Math.max(0, 1 - (p - start) / TRACERS.joins),
            Math.max(0, 1 - (q - start) / TRACERS.joins),
          ];
          const [sx, sz] = [mx - T.x - fx * start, mz - T.z - fz * start];
          const at = i ? (head + tail) / 2 : q;
          const off = Math.hypot(T.x + fx * at - eye[0], T.z + fz * at - eye[2]);
          const wide = (j ? TRACERS.half : TRACERS.halo) * Math.min(1, 0.15 + off / TRACERS.near);
          const [ca, cb] = j ? [TRACERS.tail, TRACERS.head] : [TRACERS.tail, TRACERS.tail];
          w = ribbon(
            ...([
              a,
              w,
              T.x + fx * p + sx * u,
              end + (my - end) * u,
              T.z + fz * p + sz * u,
            ] as const),
            ...([T.x + fx * q + sx * v, end + (my - end) * v, T.z + fz * q + sz * v] as const),
            ...([wide * (i ? 1 : 0.6), wide, ca, cb, eye, j * 0.03] as const),
          );
        }
      }
    }
    out.length = w;
  };

  return (out: Out, T: Track, eye: Vec3, now: number): void => {
    if (T.act === ACT.SPIN) {
      winds(out, T, eye, now);
      next = now + SHOT.every;
    } else if (T.act === ACT.SPRAY) {
      // The rule's line, all the time: what stands on it is hit.
      lane(out, T, T.way(now), 1, eye);
      if (now - next > 4 * SHOT.every) {
        next = now;
      }
      while (now >= next) {
        fires(T, now);
        next += SHOT.every;
      }
      const last = ((count - 1 + TRACERS.slots) % TRACERS.slots) * KEPT;
      const age = now - shots[last];
      if (age < MUZZLE.life) {
        const [x, y, z] = locate('muzzle', T.x, T.y, T.z, T.yaw);
        const r = MUZZLE.r[0] + (MUZZLE.r[1] - MUZZLE.r[0]) * hash(count, 3, 89);
        const line = T.way(now);
        const [px, pz] = [x - Math.sin(line) * 0.25, z - Math.cos(line) * 0.25];
        star(
          out,
          px,
          y,
          pz,
          r,
          r * 0.4,
          MUZZLE.points,
          MUZZLE.rgb,
          MUZZLE.rim,
          count * 1.7,
          eye,
          0.1,
        );
        const a = room(out, RIBBON);
        const long = MUZZLE.ahead * (0.6 + 0.6 * hash(count, 4, 89));
        const [qx, qz] = [x - Math.sin(line) * long, z - Math.cos(line) * long];
        out.length = ribbon(
          a,
          out.length,
          x,
          y,
          z,
          qx,
          y,
          qz,
          r * 0.4,
          0,
          MUZZLE.rgb,
          MUZZLE.rim,
          eye,
        );
      }
    }
    flies(out, T, eye, now);
  };
};
