// Seraphfall's stairs and its two walked limbs (docs/SERAPH.md), run with the real physics on both
// wings: at a sprint, forward held and nothing else, no step stops a runner.
import { describe, expect, it } from 'vitest';
import { toward } from '../../../test/pilot';
import { fly, leap } from '../../../test/routes';
import { SPRINT_SPEED } from '../constants/movement';
import { STEP_H } from '../constants/core';
import { EV, MODE } from '../types';
import { LEVEL, ZED } from '../seraph';
import { DEEP, STAIR } from './chains';
import { SINEW, SPINE } from './heart';
import { ARM, SPAR } from './limb';
import { RUN, stand, where } from './testing';

const WINGS: [string, (z: number) => number][] = [
  ['red', z => z],
  ['blue', z => ZED - z],
];

/** Runs from `from` (x, y, z) through `pts` (x, z) at a sprint: never off the floor, no jump, no hands. Returns the slowest it went between z `a` and `b`. */
const sprint = (
  at: (z: number) => number,
  [x, y, z]: number[],
  pts: number[][],
  [a, b]: number[] = [0, 0],
) => {
  const s = stand(x, y, at(z));
  let slow = Infinity;
  for (const [tx, tz] of pts) {
    const n = s.until(
      p => {
        const pz = at(p.z);
        slow = pz > a && pz < b ? Math.min(slow, Math.hypot(p.vx, p.vz)) : slow;
        return Math.hypot(tx - p.x, at(tz) - p.z) < 0.5;
      },
      RUN,
      p => toward(p.x, p.z, tx, at(tz)),
      900,
    );
    expect(n, `to ${tx}, ${tz}: ${where(s)}`).toBeGreaterThanOrEqual(0);
  }
  expect([...s.modes], where(s)).toEqual([MODE.GROUND]);
  expect(s.ev & (EV.JUMP | EV.DOUBLE | EV.GRAB | EV.CLIMB | EV.RESPAWN)).toBe(0);
  return { s, slow };
};

describe.each(WINGS)('SERAPHFALL, the stairs on %s’s side', (_, at) => {
  it('has the chains’ run up and down at full speed, perch to anchor', () => {
    expect(STAIR.rise).toBeLessThan(STEP_H);
    const run = [146, 160];
    const up = sprint(at, [28, DEEP, 128], [[28, 180]], run);
    expect(up.s.p.y).toBe(LEVEL.perch);
    expect(up.slow).toBeGreaterThan(SPRINT_SPEED - 0.5);
    const down = sprint(at, [28, LEVEL.perch, 190], [[28, 141]], run);
    expect(down.s.p.y).toBe(DEEP);
    expect(down.slow).toBeGreaterThan(SPRINT_SPEED - 0.5);
  });

  it('has the spine’s and the heart’s run from the guard to the sternum and back', () => {
    expect(Math.max(SPINE.rise, SINEW.rise)).toBeLessThanOrEqual(STEP_H);
    const way = [
      [42, 115.8],
      [45.5, 115.8],
      [45.5, 101],
      [52, 100.5],
      [57.6, 100.8],
      [57.8, 103.7],
      [46.5, 103.2],
    ];
    const up = sprint(at, [42, LEVEL.low, 112], way);
    expect(up.s.p.y).toBe(LEVEL.mid);
    const down = sprint(at, [43, LEVEL.mid, 103], [...way].reverse());
    expect(down.s.p.y).toBe(LEVEL.low);
  });
});

describe.each(WINGS)('SERAPHFALL, the limbs on %s’s side', (_, at) => {
  const xz = (p: number[]) => [p[0], p[2]];
  const ends = (path: number[][]) => {
    const [a, b] = [path[0], path.at(-1)!];
    return [
      [a[0], a[1] + 0.1, a[2] + 0.7],
      [b[0], b[1] + 0.1, b[2] - 0.7],
    ];
  };

  it('has the arm and the spar run along from end to end, both ways, joints included', () => {
    for (const path of [ARM, SPAR]) {
      const [a, b] = ends(path);
      const inner = path.slice(1, -1).map(xz);
      sprint(at, a, [...inner, xz(b)]);
      sprint(at, b, [...inner.reverse(), xz(a)]);
    }
  });

  it('has the arm jumped onto from the perch, and left by a jump back or down to the basin’s rim', () => {
    const go = (from: number[], to: number[], y: number, o = {}) => {
      const s = stand(from[0] + Math.sign(from[0] - to[0]) * 3, from[1], at(from[2]));
      const l = leap([from[0], at(from[2])], [to[0], at(to[1])], y, o);
      expect(fly(s, [l]).ok, where(s)).toBe(true);
    };
    const top = (x: number) => ARM[3][1] + ((x - ARM[3][0]) * 0.8) / 11.5;
    go([61.6, LEVEL.perch, 182], [70, 182], top(70));
    const s = stand(66.8, 12.1, at(190));
    expect(fly(s, [leap([66.1, at(190)], [60, at(190)], LEVEL.perch, { double: 20 })]).ok).toBe(
      true,
    );
    const q = stand(64, 14.95, at(113));
    expect(fly(q, [leap([63, at(111.9)], [58, at(105.5)], 9.2)]).ok, where(q)).toBe(true);
  });

  it('has the spar jumped onto from the stair, and left by a jump to its landing', () => {
    const s = stand(28, 10.8, at(170));
    expect(fly(s, [leap([26.3, at(170)], [21.2, at(170)], 10.7)]).ok, where(s)).toBe(true);
    const q = stand(21.2, 10.5, at(160));
    expect(fly(q, [leap([21.7, at(160)], [28, at(160)], 4)]).ok, where(q)).toBe(true);
  });
});
