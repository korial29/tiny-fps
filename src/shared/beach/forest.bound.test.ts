// Nobody gets onto Landfall's bounds (the user, 2026-12-07): the forest's solid, as tall as the
// trees now, and the walls in the headlands are `sheer` (world.ts Brush): to a body they rise to the
// sky, give no hold. Every class from every high place near them, every move the physics has, and
// a buggy driven into them: the body never stands over one, nor hangs, runs or clings on one.
import { describe, expect, it } from 'vitest';
import { step } from '../gun';
import { KITS } from '../kit';
import type { Kit } from '../kit';
import { PLAYER_H, PLAYER_R } from '../constants/core';
import { forward, spawn } from '../physics';
import { canStand, gap } from '../physics/collision';
import { ROVER } from '../rover/constants';
import { drive } from '../rover/drive';
import { park } from '../rover/park';
import { KEY, MODE } from '../types';
import type { Input, PlayerState } from '../types';
import { build, near } from '../world';
import type { Brush } from '../world';
import { BEACH } from './level';
import { EDGE } from './frame';
import { walked } from './ground';
import { FOREST_SOLID } from './forest';

const w = build(BEACH);
const { brushes } = BEACH;
const sheer = brushes.filter(b => b.sheer);
const { FORWARD, JUMP, SPRINT, DASH, SPECIAL, RAIL, LEFT, RIGHT, CROUCH } = KEY;
const [MARINE, NINJA, , XENO, HUNTER] = KITS;
const CLASSES: [string, Kit][] = [
  ['marine', MARINE],
  ['ninja', NINJA],
  ['xenomorph', XENO],
  ['hunter', HUNTER],
];

/** Metres from (x, z) to a brush's footprint: 0 over it. */
const off = (b: Brush, x: number, z: number) => Math.hypot(...gap(b, x, z));

/** The bounds within r of (x, z) whose height the body at y meets. */
const bounds = (x: number, z: number, y: number, r: number) =>
  near(w, x, z, r)
    .map(i => brushes[i])
    .filter(b => b.sheer && b.min[1] < y + PLAYER_H && off(b, x, z) < r);

/** Modes in which a body holds on to a wall or a ledge. */
const HELD = new Set<number>([MODE.WALLRUN, MODE.HANG, MODE.CLIMB, MODE.CLING, MODE.DANGLE]);

/** The faults of one step: the body over a bound, or holding on one with nothing else in reach. */
const faults = (p: PlayerState): string[] => {
  const out: string[] = [];
  if (bounds(p.x, p.z, p.y, PLAYER_R - 0.01).length) {
    out.push(`in a bound at ${[p.x, p.y, p.z].map(v => v.toFixed(2))}`);
  }
  if (HELD.has(p.mode) && bounds(p.x, p.z, p.y, PLAYER_R + 0.7).length) {
    const other = near(w, p.x, p.z, PLAYER_R + 0.7)
      .map(i => brushes[i])
      .some(
        b =>
          !b.sheer &&
          off(b, p.x, p.z) < PLAYER_R + 0.7 &&
          b.max[1] > p.y - 0.5 &&
          b.min[1] < p.y + PLAYER_H + 0.5,
      );
    if (!other) {
      out.push(`mode ${p.mode} on a bound at ${[p.x, p.y, p.z].map(v => v.toFixed(2))}`);
    }
  }
  if (p.mode === MODE.TOW && p.biteX !== undefined) {
    const bit = sheer.some(
      b =>
        off(b, p.biteX!, p.biteZ!) < 0.02 &&
        p.biteY! > b.min[1] - 0.02 &&
        p.biteY! < b.max[1] + 0.02,
    );
    if (bit) {
      out.push(`chain on a bound at ${[p.biteX, p.biteY, p.biteZ]}`);
    }
  }
  return out;
};

/** The nearest point of the nearest bound to (x, z): where to go. */
const nearest = (x: number, z: number): [number, number] => {
  let best: [number, number, number] = [Infinity, x, z];
  for (const b of sheer) {
    const [dx, dz] = gap(b, x, z);
    const d = Math.hypot(dx, dz);
    if (d < best[0]) {
      best = [d, x - dx, z - dz];
    }
  }
  return [best[1], best[2]];
};

/**
 * Where to start: the beach along the forest's line and in its paths and glade, and the highest
 * tops a body stands on within 8 m of a bound (the wreck's nose, the rocks of the headlands, the
 * bunker's hatch, the trunks), the highest first, spread out.
 */
const STARTS: [number, number, number][] = (() => {
  const ground: [number, number, number][] = [
    ...[12, 40, 70, 100, 125, 150, 180, 210, 238].map((z): [number, number, number] => [
      EDGE.east - 1.5,
      walked(EDGE.east - 1.5, z),
      z,
    ]),
    // In red's path, its glade and blue's path, by their walls.
    [105, walked(105, 187.5), 187.5],
    [119.5, walked(119.5, 175), 175],
    [147.5, walked(147.5, 150), 150],
    [168, walked(168, 140), 140],
    [168, walked(168, 110), 110],
    [105, walked(105, 62.5), 62.5],
  ];
  const tops = brushes
    .filter(
      b =>
        !b.sheer &&
        sheer.some(s => off(s, (b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2) < 8),
    )
    .map((b): [number, number, number] => [
      (b.min[0] + b.max[0]) / 2,
      b.max[1],
      (b.min[2] + b.max[2]) / 2,
    ])
    .filter(([x, y, z]) => y > walked(x, z) + 1.5 && canStand({ x, y, z }, w))
    .sort((a, b) => b[1] - a[1]);
  // The highest first, none within 6 m of one taken.
  const spread: [number, number, number][] = [];
  for (const t of tops) {
    if (spread.every(([x, , z]) => Math.hypot(x - t[0], z - t[2]) > 6)) {
      spread.push(t);
    }
  }
  return [...ground.filter(([x, y, z]) => canStand({ x, y, z }, w)), ...spread];
})();

/** A seeded random number, 0 to 1. */
const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};

/** An approach: the keys, the yaw (from the one toward the bound) and the pitch at tick t. */
type Plan = (t: number, toward: number) => [keys: number, yaw: number, pitch: number];
const PLANS: [string, Plan][] = [
  // Sprinting at it, jumping, jumping again in the air, dashing up.
  [
    'leap',
    (t, y) => [
      FORWARD | SPRINT | (t % 50 === 3 || t % 50 === 15 ? JUMP : 0) | (t % 50 === 20 ? DASH : 0),
      y,
      -0.6,
    ],
  ],
  // Walking into it and jumping for its top: a ledge to catch, a mantle.
  ['mantle', (t, y) => [FORWARD | (t % 30 < 2 ? JUMP : 0), y, -0.3]],
  // Running along it at an angle, jumping onto it, kicking off it.
  [
    'wall run',
    (t, y) => [
      FORWARD | SPRINT | (t % 40 === 5 || t % 40 === 30 ? JUMP : 0) | (t % 80 < 40 ? LEFT : RIGHT),
      y + (t % 80 < 40 ? 0.6 : -0.6),
      0,
    ],
  ],
  // Running into it with the sprint held: the xenomorph's cling, a climb.
  ['cling', (t, y) => [FORWARD | SPRINT | (t % 60 === 10 ? JUMP : 0), y, -0.8]],
  // The ninja's chain thrown up at it, again and again, then pulled up and jumped from.
  [
    'chain',
    (t, y) => [
      RAIL | FORWARD | (t % 45 === 0 ? SPECIAL : 0) | (t % 45 === 30 ? JUMP : 0),
      y,
      -0.2 - 0.6 * ((t / 45) % 2 < 1 ? 1 : 0.4),
    ],
  ],
];

/** Runs a body of `kit` from `at` along `plan` for `ticks`: the faults met, and its highest. */
const run = (kit: Kit, at: [number, number, number], plan: Plan, ticks = 360) => {
  const p: PlayerState = Object.assign(spawn(0, w, 0, 0, kit), { rail: 0, cap: 1 });
  const [x, y, z] = at;
  const [tx, tz] = nearest(x, z);
  Object.assign(p, { x, y, z, vx: 0, vy: 0, vz: 0, mode: MODE.GROUND });
  const errs: string[] = [];
  for (let t = 0; t < ticks && errs.length < 3; t++) {
    const yaw = Math.atan2(-(tx - p.x), -(tz - p.z));
    const [keys, yw, pitch] = plan(t, yaw);
    const i: Input = { seq: 0, keys, yaw: yw, pitch };
    step(p, i, w, 0, true, [], kit);
    errs.push(...faults(p));
  }
  return errs;
};

describe('LANDFALL, its bounds give nobody a hold', () => {
  it('starts from the beach along the trees, the paths, the glade and the high tops by the bounds', () => {
    expect(sheer.length).toBe(FOREST_SOLID.length + 2);
    expect(STARTS.length).toBeGreaterThan(20);
    // The wreck's nose and the headlands' rocks are among the high tops.
    expect(STARTS.some(([x, y, z]) => x > 85 && Math.abs(z - 125) < 4 && y >= 14)).toBe(true);
    expect(STARTS.some(([, y, z]) => (z < 5 || z > 245) && y > 7)).toBe(true);
  });

  for (const [name, kit] of CLASSES) {
    for (const [how, plan] of PLANS) {
      it(`${name}: ${how}`, () => {
        const errs = STARTS.flatMap(at => run(kit, at, plan).map(e => `${at}: ${e}`));
        expect(errs).toEqual([]);
      });
    }
    it(`${name}: anything, at random`, () => {
      const r = rng(kit.xeno ? 7 : kit.ninja ? 11 : kit.hunter ? 13 : 5);
      const keys = [FORWARD, SPRINT, JUMP, DASH, SPECIAL, RAIL, LEFT, RIGHT, CROUCH];
      const errs = STARTS.flatMap(at => {
        let held = FORWARD | SPRINT;
        const plan: Plan = (t, y) => {
          if (t % 6 === 0) {
            held = keys.reduce((k, bit) => (r() < (bit === FORWARD ? 0.85 : 0.3) ? k | bit : k), 0);
          }
          return [held, y + (r() - 0.5) * 1.6, (r() - 0.7) * 1.4];
        };
        return run(kit, at, plan, 600).map(e => `${at}: ${e}`);
      });
      expect(errs).toEqual([]);
    });
  }
});

describe('LANDFALL, its bounds stop a buggy', () => {
  it('never puts one over the forest or the headlands, driven flat out at them', () => {
    const errs: string[] = [];
    for (const [x, z, yaw] of [
      [80, 40, -Math.PI / 2],
      [80, 100, -Math.PI / 2 + 0.5],
      [80, 200, -Math.PI / 2 - 0.5],
      [70, 15, Math.PI / 4],
      [100, 187.5, -Math.PI / 2],
    ]) {
      const [car] = park(w);
      Object.assign(car, {
        x,
        z,
        y: car.y - walked(car.x, car.z) + walked(x, z),
        yaw,
        vx: 0,
        vy: 0,
        vz: 0,
      });
      for (let t = 0; t < 400; t++) {
        // Full throttle and the boost toward the nearest bound, the handbrake now and then.
        const [tx, tz] = nearest(car.x, car.z);
        const i: Input = {
          seq: 0,
          keys: FORWARD | SPRINT | (t % 90 === 60 ? JUMP : 0),
          yaw: Math.atan2(-(tx - car.x), -(tz - car.z)),
          pitch: 0,
        };
        drive(car, i, w);
        for (const a of ROVER.BODY) {
          const [fx, fz] = forward(car.yaw);
          const [cx, cz] = [car.x + fx * a, car.z + fz * a];
          if (bounds(cx, cz, car.y - 2, ROVER.RB - 0.05).length) {
            errs.push(`${[x, z]}: over a bound at ${[cx, car.y, cz].map(v => v.toFixed(2))}`);
          }
        }
      }
    }
    expect(errs.slice(0, 5)).toEqual([]);
  });
});
