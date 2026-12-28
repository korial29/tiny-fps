// The brood of the caves under a ceiling as the page draws it (fours.ts), against the body its hits meet
// (survival/crawler/body.ts, headshot/line.ts).
import { beforeAll, describe, expect, it } from 'vitest';
import { CEILING } from '../../shared/constants/health';
import { headOn } from '../../shared/headshot/line';
import { KITS, ROLE } from '../../shared/kit';
import { move, spawn } from '../../shared/physics';
import { HANG } from '../../shared/physics/ceiling';
import { cylinder } from '../../shared/plasma';
import { girthOf, tallOf } from '../../shared/survival/crawler/body';
import { KEY, MODE, SIDE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { ceiling as world } from '../../../test/ceiling';
import { loadCavesKit } from '../caves/kit';
import type { Vec3 } from '../mesh';
import { JOINT as J, rest, solve, turn } from '../rig';
import { createFours } from './fours';

beforeAll(loadCavesKit);

const DT = 1 / 60;
/** The rock over it, at y = 4.6. */
const TOP = 4.6;
const hung = (over: Partial<PlayerState> = {}): PlayerState => ({
  ...spawn(1, world, 0, 0),
  x: -1.5,
  y: TOP - CEILING.H,
  z: 0,
  mode: MODE.CLING,
  wall: SIDE.CEILING,
  ...over,
});
type Solved = ReturnType<typeof solve>;
const drawn = (f: ReturnType<typeof createFours>, p: PlayerState, dt = DT): Solved => {
  f.update(p, dt);
  return solve(f.apply(rest([p.x, p.y, p.z], p.yaw)));
};
const dist = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const settled = (over: Partial<PlayerState>): { p: PlayerState; s: Solved } => {
  const p = hung(over);
  const f = createFours();
  for (let k = 0; k < 60; k++) {
    drawn(f, p);
  }
  return { p, s: drawn(f, p) };
};

describe('under a ceiling, drawn', () => {
  it('has its paws on the rock and its back to the floor, whatever way it looks', () => {
    for (const yaw of [0, 0.6, 2, 3.7, 5.5]) {
      const { s } = settled({ yaw });
      for (const j of [J.HAND_L, J.HAND_R, J.TOE_L, J.TOE_R]) {
        expect(TOP - s.pos[j][1]).toBeLessThan(0.12);
        expect(TOP - s.pos[j][1]).toBeGreaterThan(0);
      }
      // Its left on the right of who looks its way: it is turned over, not mirrored.
      const [l, r] = [s.pos[J.ARM_L], s.pos[J.ARM_R]];
      expect((l[0] - r[0]) * Math.cos(yaw) - (l[2] - r[2]) * Math.sin(yaw)).toBeGreaterThan(0.3);
    }
  });

  it('is in the body its hits meet, its head in the head’s', () => {
    for (const yaw of [0, 0.6, 2, 3.7, 5.5]) {
      for (const pitch of [-1.4, -0.7, 0]) {
        const { p, s } = settled({ yaw, pitch });
        for (const j of [J.PELVIS, J.SPINE, J.CHEST, J.NECK, J.HEAD, J.THIGH_L, J.ARM_R]) {
          const [x, y, z] = s.pos[j];
          expect(Math.hypot(x - p.x, z - p.z)).toBeLessThan(girthOf(p));
          expect(y).toBeGreaterThan(p.y);
          expect(y).toBeLessThan(p.y + tallOf(p));
        }
        const crown = turn(s.rot[J.HEAD], [0, 0.1, 0]);
        const [x, y, z] = s.pos[J.HEAD].map((v, i) => v + crown[i]);
        // A shot from the floor through the middle of the head drawn.
        const o: Vec3 = [p.x + 3, 1.6, p.z + 2];
        const n = dist([x, y, z], o);
        const d: Vec3 = [(x - o[0]) / n, (y - o[1]) / n, (z - o[2]) / n];
        expect(headOn(p, o, d, girthOf(p))).toBe(true);
        expect(cylinder(o, d, p, girthOf(p), tallOf(p))).toBeLessThan(n);
      }
    }
  });

  it('turns smoothly from the wall to the ceiling, over its steps and off it', () => {
    const kit = { ...KITS[ROLE.XENO], ceiling: HANG };
    const p: PlayerState = { ...spawn(1, world, 0, 0, kit), x: 0.8, y: 0, z: 0 };
    const f = createFours();
    const { FORWARD, SPRINT, JUMP } = KEY;
    const ways: [ticks: number, keys: number, yaw: number][] = [
      [50, FORWARD | SPRINT, -Math.PI / 2],
      [70, FORWARD, Math.PI / 2],
      [30, FORWARD, Math.PI / 2],
      [30, 0, Math.PI / 2],
      [1, JUMP, Math.PI / 2],
      [90, 0, Math.PI / 2],
    ];
    let was: Solved | undefined;
    const sides = new Set<number>();
    for (const [ticks, keys, yaw] of ways) {
      for (let k = 0; k < ticks; k++) {
        move(p, { seq: 0, keys, yaw, pitch: keys === JUMP ? -1.2 : -0.5 }, world, 0, [], kit);
        const s = drawn(f, p);
        sides.add(p.mode === MODE.CLING ? p.wall : 0);
        if (was) {
          const go = Math.hypot(p.vx, p.vy, p.vz) * DT;
          for (const j of [J.PELVIS, J.CHEST]) {
            expect(dist(s.pos[j], was.pos[j]) - go).toBeLessThan(0.36);
            const [a, b] = [s.rot[j], was.rot[j]];
            const dot = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]);
            expect(2 * Math.acos(Math.min(1, dot))).toBeLessThan(0.75);
          }
        }
        was = s;
      }
    }
    expect([...sides]).toEqual([0, SIDE.EAST, SIDE.CEILING]);
    expect(p.ground).toBe(true);
  });
});
