// What a crawler's burst throws (burst.ts finds when): plate shards and lengths of leg tumbling down,
// a thick splash of ichor that spreads and falls, a splat left on the floor for a few seconds.
// Each place is worked from the burst's age alone, so it looks the same at any frame rate. No DOM.
import { rng } from '../../../shared/maths/rng';
import { ray } from '../../../shared/world';
import type { World } from '../../../shared/world';
import { MOTTLED, basis, place, solid } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { arms } from '../../weapons/kit';
import {
  FINE,
  FLING,
  FLING_UP,
  ICHOR,
  ICHOR_RIM,
  LEGS,
  LEG_MAX,
  LEG_MIN,
  GLOBS,
  GLOB_LIFE,
  GLOB_R,
  GLOB_REACH,
  MARK_DROP,
  MARK_FADE,
  MARK_GROW,
  MARK_LIFE,
  MARK_R,
  MASS_R,
  MASS_REACH,
  MAX_BURSTS,
  PIECE_FADE,
  PIECE_LIFE,
  PULL,
  SHARDS,
  SHARD_MAX,
  SHARD_MIN,
  SPOTS,
  SPREAD,
} from './data';
import { mass } from './mass';
import { LEG_SHAPES, SHARD_SHAPES } from './shapes';
import { wet } from '../crawler/shape';

/** A shard or a length of leg: its shape and size, its speed, its turns, and the second it lands. */
interface Piece {
  src: number[];
  size: number;
  v: Vec3;
  yaw: number;
  spin: number;
  /** Half turns end over end until it lands, flat. */
  flips: number;
  land: number;
}

/** A glob of ichor: its way out (unit), how far, how thick (metres), and how drawn out, 0 to 1. */
interface Glob {
  d: Vec3;
  reach: number;
  r: number;
  thin: number;
}

interface Splash {
  at: Vec3;
  age: number;
  seed: number;
  /** The floor under it, and the second the ichor reaches it: none over a void. */
  floor: number | undefined;
  fall: number;
  pieces: Piece[];
  globs: Glob[];
}

/** The golden angle, which spreads a run of globs evenly round. */
const GOLDEN = 2.39996;

/** A whole ball's radii: with one only, solid() leaves out its equator. */
const BALL = [1, 1];

export const createSplashes = () => {
  const next = rng(1);
  const within = ([a, b]: readonly number[]) => a + (b - a) * next();
  let all: Splash[] = [];

  return {
    /** A burst at `at` in `world`. */
    burst(at: Vec3, world: World): void {
      const down = ray(world, at, [0, -1, 0], MARK_DROP);
      const floor = down < MARK_DROP ? at[1] - down : undefined;
      const pieces = Array.from({ length: SHARDS + LEGS }, (_, i): Piece => {
        const a = next() * 2 * Math.PI;
        const [out, rise] = [within(FLING), within(FLING_UP)];
        const shard = i < SHARDS;
        return {
          src: shard ? SHARD_SHAPES[i % SHARD_SHAPES.length] : LEG_SHAPES[i % LEG_SHAPES.length],
          size: shard
            ? SHARD_MIN + (SHARD_MAX - SHARD_MIN) * next() ** 1.5
            : within([LEG_MIN, LEG_MAX]),
          v: [Math.cos(a) * out, rise, Math.sin(a) * out],
          yaw: next() * 2 * Math.PI,
          spin: (next() - 0.5) * 12,
          flips: 1 + Math.floor(next() * 3),
          land:
            floor === undefined
              ? PIECE_LIFE
              : (rise + Math.sqrt(rise * rise + 2 * PULL * (at[1] - floor))) / PULL,
        };
      });
      const globs = Array.from({ length: GLOBS }, (_, i): Glob => {
        // Evenly round, each nudged, more up than down: thick ones in the middle, thin ones far out.
        const thin = ((i * 7) % GLOBS) / (GLOBS - 1);
        const a = (i + next()) * GOLDEN;
        const up = -0.3 + 1.2 * next();
        const flat = Math.sqrt(1 - up * up);
        return {
          d: [Math.cos(a) * flat, up, Math.sin(a) * flat],
          reach: (GLOB_REACH[0] + (GLOB_REACH[1] - GLOB_REACH[0]) * thin) * (0.75 + 0.5 * next()),
          r: (GLOB_R[1] + (GLOB_R[0] - GLOB_R[1]) * Math.sqrt(thin)) * (0.8 + 0.4 * next()),
          thin,
        };
      });
      const fall = SPREAD / 2 + Math.sqrt((2 * Math.min(down, MARK_DROP)) / PULL);
      all.push({ at, age: 0, seed: next() * 100, floor, fall, pieces, globs });
      all = all.slice(-MAX_BURSTS);
    },

    /** Moves the bursts on by `dt` seconds, and drops the ones all gone. */
    update(dt: number): void {
      if (!all.length) {
        return;
      }
      for (const s of all) {
        s.age += dt;
      }
      all = all.filter(
        s =>
          s.age < (s.floor === undefined ? PIECE_LIFE : Math.max(PIECE_LIFE, s.fall + MARK_LIFE)),
      );
    },

    /** Appends the pieces: lit, and casting their shadows. */
    solids(out: Out): void {
      for (const { at, age, pieces, floor } of all) {
        if (age >= PIECE_LIFE) {
          continue;
        }
        const left = Math.min((PIECE_LIFE - age) / PIECE_FADE, 1);
        for (const p of pieces) {
          const t = Math.min(age, p.land);
          const y = at[1] + p.v[1] * t - (PULL * t * t) / 2;
          const to: Vec3 = [
            at[0] + p.v[0] * t,
            floor === undefined ? y : Math.max(y, floor) + 0.02,
            at[2] + p.v[2] * t,
          ];
          const axes = basis(p.yaw + p.spin * t, (p.flips * Math.PI * 2 * t) / p.land);
          place(out, p.src, to, axes, [0, 0, 0], p.size * left);
        }
      }
    },

    /** Appends the ichor, in the air and on the floor: lit and wet, casting no shadow. */
    ichor(out: Out, eye: Vec3): void {
      for (const { at, age, seed, floor, fall, globs } of all) {
        if (age < GLOB_LIFE) {
          const from = out.length;
          const lod = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]) < FINE ? 1 : 0;
          const t = Math.min(age / SPREAD, 1);
          // Fast at first, then held by its own thickness; it falls from there.
          const spread = 1 - (1 - t) ** 3;
          const drop = Math.max(age - SPREAD / 2, 0);
          const sunk = (PULL * drop * drop) / 2;
          const left = 1 - Math.max((age - SPREAD) / (GLOB_LIFE - SPREAD), 0);
          // The thick of it, sagging as it falls; on the floor, its mark takes over from it.
          const mid: Vec3 = [at[0], at[1] - sunk, at[2]];
          const sag = floor === undefined ? left : Math.min(left, 1 - (age - fall) / MARK_GROW);
          if (sag > 0) {
            const core = MASS_R * (0.6 + 0.4 * spread) * sag;
            mass(
              out,
              Math.floor(seed),
              mid,
              seed,
              core,
              MASS_REACH * spread * sag,
              0.5 + 0.5 * left * left,
              floor,
            );
          }
          for (const { d, reach, r, thin } of globs) {
            const far = reach * spread;
            const y = at[1] + d[1] * far - sunk;
            if (floor !== undefined && y < floor) {
              continue;
            }
            // Drawn out along its way, the thin ones into strings, then along its fall.
            const pace = (3 * reach * (1 - t) ** 2) / SPREAD;
            const [vx, vy, vz] = [d[0] * pace, d[1] * pace - PULL * drop, d[2] * pace];
            const axes = basis(Math.atan2(-vx, -vz), Math.atan2(vy, Math.hypot(vx, vz)));
            const long = 1 + Math.min(Math.hypot(vx, vy, vz) / 6, 1) * (0.3 + 2.2 * thin);
            // Swelling out of the middle, then thinning as it falls.
            const k = r * Math.min(0.5 + 2 * t, 1) * (0.4 + 0.6 * left);
            const to: Vec3 = [at[0] + d[0] * far, y, at[2] + d[2] * far];
            place(out, solid(lod, 0, BALL), to, axes, [0, 0, 0], [k, k, k * long], ICHOR);
          }
          wet(out, from);
        }
        const on = age - fall;
        if (floor === undefined || on <= 0 || on >= MARK_LIFE) {
          continue;
        }
        const grown = 1 - (1 - Math.min(on / MARK_GROW, 1)) ** 3;
        const k = grown * Math.sqrt(Math.min((MARK_LIFE - on) / MARK_FADE, 1));
        // Long fingers out of a round middle, where the globs fell.
        const reach = (a: number) =>
          0.5 +
          0.1 * Math.sin(3 * a + seed) +
          (0.24 + 0.16 * Math.sin(2 * a + 2 * seed)) *
            Math.sqrt(Math.max(0, Math.sin(7 * a + 1.5 * Math.sin(2 * a + seed))));
        arms.blob(out, [at[0], floor, at[2]], MARK_R * k, 72, reach, ICHOR, ICHOR_RIM, MOTTLED);
        for (let i = 0; i < SPOTS; i++) {
          const a = seed + i * 2.4;
          const r = MARK_R * (0.95 + 0.4 * Math.abs(Math.sin(seed * 3 + i * 5)));
          const spot: Vec3 = [at[0] + Math.cos(a) * r, floor, at[2] + Math.sin(a) * r];
          const size = k * (0.025 + 0.045 * Math.abs(Math.sin(seed + i * 7)));
          arms.blob(out, spot, size, 7, () => 1, ICHOR, ICHOR_RIM, MOTTLED);
        }
      }
    },
  };
};
