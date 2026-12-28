// The ways through the jails (docs/ESCAPE.md, the six steps), with the real physics, for each class: the grate broken
// by hand, the drain, the cell block, the stair; the yard by the ground and by the roofs; the flight by
// the ramparts, over the breach, over the piers and up from the court. And no way round a step or a weapon.
import { beforeEach, describe, expect, it } from 'vitest';
import { Sim, toward } from '../../../test/pilot';
import { fly, go, leap } from '../../../test/routes';
import type { Leg } from '../../../test/routes';
import { PLAYER_R } from '../constants/core';
import { PACK_R } from '../constants/guns';
import { LOW_H } from '../constants/movement';
import { STEP } from '../escape/types';
import type { Zone } from '../escape/types';
import { LANDING_HARD } from '../infiltration/data';
import { KITS, ROLE } from '../kit';
import { KEY } from '../types';
import { batter, setWeak, swingAt } from '../weak';
import { bodyTop, build, near } from '../world';
import type { World } from '../world';
import type { Vec3 } from './data';
import { CELLS } from './level';
import { ESCAPE, PLACES } from './places';

const CLASSES = Object.entries({ marine: ROLE.MARINE, ninja: ROLE.NINJA, hunter: ROLE.HUNTER });
const { steps, finds, exit } = ESCAPE;
const inside = ({ min, max }: Zone, p: { x: number; y: number; z: number }) =>
  p.x >= min[0] &&
  p.x <= max[0] &&
  p.y >= min[1] &&
  p.y <= max[1] &&
  p.z >= min[2] &&
  p.z <= max[2];

const runner = (w: World, role: number, step: number): Sim => {
  const s = Sim.at(w);
  s.kit = KITS[role];
  return s.put(...steps[step].back);
};
/** Walks through the points (x, z), `low` crouched, until in the next step's zone or at the last. */
const walk = (s: Sim, at: [number, number][], low = false) => {
  for (const [x, z] of at) {
    const n = s.until(
      p => Math.hypot(p.x - x, p.z - z) < 0.25,
      KEY.FORWARD | (low ? KEY.CROUCH : 0),
      p => toward(p.x, p.z, x, z),
      900,
    );
    expect(n, `to ${x}, ${z}: stopped at ${s.p.x}, ${s.p.y}, ${s.p.z}`).toBeGreaterThanOrEqual(0);
  }
  s.settle();
};
const flown = (s: Sim, legs: Leg[]) => expect(fly(s, legs).failed).toBeUndefined();
const reaches = (s: Sim, step: number) =>
  expect(inside(steps[step].enter!, s.p), `${s.p.x}, ${s.p.y}, ${s.p.z}`).toBe(true);

let open: World;
beforeEach(() => {
  open = build(CELLS);
  setWeak(open, 0, 0, true);
});

describe.each(CLASSES)('the jails: the ways of a %s', (_, role) => {
  it('out of the cell: two blows of his hands on the grate, and not before', () => {
    const w = build(CELLS);
    const s = runner(w, role, STEP.CELL);
    s.run(200, KEY.FORWARD | KEY.CROUCH, -Math.PI / 2);
    expect(s.p.x).toBeLessThan(-24.3);
    Object.assign(s.p, { fists: true, blade: true, cut: 0 });
    for (const last of [false, true]) {
      expect(swingAt(w, s.p, s.kit)).toBe(0);
      expect(batter(w, 0)).toBe(last);
    }
    Object.assign(s.p, { fists: false, blade: false });
    walk(s, [[-20, 38.2]], true);
    reaches(s, STEP.SEWER);
    walk(s, [[-15.2, 38.2]], true);
    // He stands up in the sump, where a death puts him back.
    s.run(30, 0);
    expect(s.p.mode).not.toBe(runner(w, role, 0).step(KEY.CROUCH).mode);
  });

  it('down into the hall without a noise, and through the cell block to the guardroom', () => {
    const s = runner(open, role, STEP.SEWER);
    walk(
      s,
      [
        [-15.2, 36.8],
        [-15.2, 32.8],
      ],
      true,
    );
    expect(s.p.y).toBeCloseTo(-4.2, 3);
    expect(s.hard).toBeLessThan(LANDING_HARD);
    // Behind the first guard, by his door, along the corridor.
    walk(
      s,
      [
        [-12.4, 30],
        [-9, 24.6],
        [-6, 23.5],
        [16, 23.5],
        [19.6, 23.5],
      ],
      true,
    );
    reaches(s, STEP.POST);
  });

  it('past his first weapon, up the stair', () => {
    const s = runner(open, role, STEP.POST);
    walk(s, [[21.8, 23.4]], true);
    const [x, , z] = finds[0].at;
    walk(s, [[x, z]], true);
    walk(s, [
      [27.6, 22],
      [27.6, 12],
    ]);
    reaches(s, STEP.YARD);
  });

  it('over the yard by the ground, crouched from one cover to the next', () => {
    const s = runner(open, role, STEP.YARD);
    walk(
      s,
      [
        [27.4, 9],
        [27.4, 6],
        [21, 3],
        [15.4, 0.2],
        [7.2, 2.9],
        [1.8, 0.7],
        [-4, 2.6],
        [-8.2, 2.6],
        [-13.4, 1.6],
        [-17.4, -1],
        [-18.6, -6.2],
        [-22, -6.2],
      ],
      true,
    );
    reaches(s, STEP.ARMOURY);
  });

  it('over the yard by the roofs, at a run, no landing harder than his own jump’s', () => {
    const s = runner(open, role, STEP.YARD);
    walk(s, [
      [27.4, 9],
      [27, 6.6],
      [24.2, 7],
      [23.8, 11.8],
    ]);
    const o = { sprint: false };
    s.hard = 0;
    flown(s, [
      leap([23.8, 12], [21.8, 12], 1.3, o),
      leap([21.7, 12], [19.6, 12], 3.4, o),
      leap([11.4, 10], [7, 10], 3.4, o),
      leap([-1.6, 10], [-6, 10], 3.4, o),
      go(-14, 9.5, 3.4, false),
      go(-16, 9.5, 1.7, false),
      go(-20.4, 9.5, 0, false),
    ]);
    // The ninja jumps so high that each of his jumps is heard, here as anywhere, unless he rolls out of it.
    expect(s.hard).toBeLessThan(Math.max(LANDING_HARD, s.kit.jump + 0.2));
    walk(s, [
      [-18.4, -6.2],
      [-22, -6.2],
    ]);
    reaches(s, STEP.ARMOURY);
  });

  it('past his second weapon', () => {
    const s = runner(open, role, STEP.ARMOURY);
    const [x, , z] = finds[1].at;
    walk(s, [
      [-24, -14],
      [-24, z],
      [x, z],
      [-27, z],
    ]);
    reaches(s, STEP.FLIGHT);
  });

  /** From the terrace's west side to the ramp. */
  const HOME: Leg[] = [go(17, -42, 1.2), go(24, -40.6, 1.2), go(24, -42.1, 1.55, false)];
  const FLIGHTS: Record<string, Leg[]> = {
    ramparts: [
      go(-28.2, -18.6, 0),
      go(-28.2, -34, 0),
      go(-25.4, -46, 0),
      go(-15, -46, 0),
      go(-9, -46, 1.2, false),
      go(1, -45.6, 1.2),
      go(11, -43, 1.2),
      ...HOME,
    ],
    breach: [
      go(-28.2, -18.6, 0),
      go(-28.2, -34, 0),
      go(-24.6, -47, 0),
      go(-18, -47.2, 0),
      leap([-14.3, -49.4], [-8.6, -49.4], 1.2),
      go(4.6, -49.4, 1.2),
      go(11, -43.6, 1.2),
      ...HOME,
    ],
    piers: [
      go(-28.2, -18.6, 0),
      go(-28.4, -33.4, 0),
      leap([-24.3, -33.6], [-18.4, -33.4], 0.5),
      leap([-14.3, -33], [-8.4, -33], 0.9),
      leap([-4.3, -33], [1.6, -33], 1.2),
      leap([4.1, -33], [9.4, -33], 1.2),
      ...HOME,
    ],
    court: [
      go(-28.2, -18.6, 0),
      go(-22.4, -22, -4),
      go(-0.4, -18.8, -4),
      go(9.6, -18.8, 1.2, false),
      go(9.6, -34, 1.2),
      ...HOME,
    ],
  };
  it.each(Object.entries(FLIGHTS))('to the shuttle by the %s', (name, legs) => {
    const s = runner(open, role, STEP.FLIGHT);
    flown(s, legs);
    expect(inside(exit, s.p), name).toBe(true);
  });
});

/** The grid the air is looked through: metres between two places across, and up. */
const [D, UP] = [0.4, 0.25];
/** Whether a crouched body gets through the air, whatever its jumps, from `a` to `b` without going through `barred`. */
const through = (
  w: World,
  a: Vec3,
  b: Vec3,
  barred: (x: number, y: number, z: number) => boolean,
) => {
  const [X, Y, Z] = [-32.2, -4.14, -53];
  const [nx, ny, nz] = [162, 80, 246];
  const free = new Uint8Array(nx * ny * nz);
  for (let i = 0; i < nx; i++) {
    for (let k = 0; k < nz; k++) {
      const [x, z] = [X + i * D, Z + k * D];
      const all = near(w, x, z, PLAYER_R)
        .map(n => w.def.brushes[n])
        .filter(({ min, max }) => {
          const dx = Math.max(min[0] - x, 0, x - max[0]);
          const dz = Math.max(min[2] - z, 0, z - max[2]);
          return Math.hypot(dx, dz) < PLAYER_R - 0.02;
        });
      for (let j = 0; j < ny; j++) {
        const y = Y + j * UP;
        free[(i * nz + k) * ny + j] =
          all.some(q => q.min[1] < y + LOW_H && bodyTop(q) > y) || barred(x, y, z) ? 0 : 1;
      }
    }
  }
  const at = ([x, y, z]: Vec3) =>
    (Math.round((x - X) / D) * nz + Math.round((z - Z) / D)) * ny + Math.round((y - Y) / UP);
  const [from, to] = [at(a), at(b)];
  const stack = [from];
  free[from] = 0;
  while (stack.length) {
    const n = stack.pop()!;
    if (n === to) {
      return true;
    }
    const [i, k, j] = [Math.floor(n / ny / nz), Math.floor(n / ny) % nz, n % ny];
    for (const [m, ok] of [
      [n - 1, j > 0],
      [n + 1, j < ny - 1],
      [n - ny, k > 0],
      [n + ny, k < nz - 1],
      [n - ny * nz, i > 0],
      [n + ny * nz, i < nx - 1],
    ] as const) {
      if (ok && free[m]) {
        free[m] = 0;
        stack.push(m);
      }
    }
  }
  return false;
};

describe('the jails: one way forward', () => {
  const from = PLACES.start.slice(0, 3) as Vec3;
  const to: Vec3 = [24, 2, -41.4];

  it('leads from the cell to the shuttle once the grate is down, and not before', () => {
    expect(through(open, from, to, () => false)).toBe(true);
    expect(through(build(CELLS), from, to, () => false)).toBe(false);
  });

  it.each(finds)('has no way round the $kind weapon', ({ at: [x, , z] }) => {
    expect(through(open, from, to, (a, _, c) => Math.hypot(a - x, c - z) <= PACK_R)).toBe(false);
  });

  it.each([1, 2, 3, 4, 5])('has no way round the step %i', k => {
    const { enter } = steps[k];
    expect(through(open, from, to, (x, y, z) => inside(enter!, { x, y, z }))).toBe(false);
  });
});
