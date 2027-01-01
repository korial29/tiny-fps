import { describe, expect, it } from 'vitest';
import { EXEC } from '../../../shared/constants/health';
import { ROLE } from '../../../shared/kit';
import { STILL } from '../../../shared/physics';
import { LIMB } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { EXECUTE } from './constants';
import { knelt, topple, toppled } from './prey';
import type { Vec3 } from '../../mesh';
import { JOINT as J, rest, solve } from '../../rig';
import { animate } from '../../soldier/animate';
import type { Runner } from '../../soldier/types';
import { dist } from './testing';

/** A mark no move is played on, as without the chunk of them. */
const BOSS = { shrine: true };

describe('an execution no move plays', () => {
  const at = (e: number) => EXEC.TICKS - e;

  it('bleeds an executed xeno acid, not red blood', () => {
    const [K, V] = [1, 2];
    const looks = new Map([
      [K, { role: ROLE.NINJA }],
      [V, { role: ROLE.XENO }],
    ]);
    const state = (id: number, over: Partial<PlayerState>): PlayerState => ({
      id,
      x: 0,
      y: 0,
      z: 0,
      vy: 0,
      yaw: 0,
      pitch: 0,
      ground: true,
      ...STILL,
      ...over,
    });
    const acids: (boolean | undefined)[] = [];
    const tracer = {
      shock() {},
      spit() {},
      gore: (_p: Vec3, n: number, _s?: number, _d?: Vec3, acid?: boolean) =>
        n > 0 && acids.push(acid),
    };
    const book = new Map<number, Runner>();
    const frame = (lock: number, over: Partial<PlayerState> = {}) =>
      animate(
        book,
        [
          state(K, {
            z: 0.3,
            blade: true,
            wield: true,
            lock,
            foe: V,
            exec: lock ? EXEC.KILLER : 0,
          }),
          state(V, {
            ...BOSS,
            z: -1,
            yaw: Math.PI,
            lock,
            foe: K,
            exec: lock ? EXEC.VICTIM : 0,
            ...over,
          }),
        ],
        1 / 60,
        undefined,
        tracer,
        undefined,
        undefined,
        looks,
      );
    for (let e = 1; e < EXEC.TICKS; e++) {
      frame(at(e));
    }
    for (let k = 0; k < 30; k++) {
      frame(0, { down: 100, lost: LIMB.HEAD });
    }
    expect(acids.length).toBeGreaterThan(10);
    expect(acids.every(a => a === true)).toBe(true);
  });
});

describe('the beheaded victim', () => {
  const down = () => {
    const p = rest([0, 0, -1], Math.PI);
    knelt(p, [0, 0, 1], [-1, 0, 0], 1);
    return p;
  };

  it('tips over from his knee, faster as he goes, a little bounce on the floor, then still', () => {
    const [T, A] = EXECUTE.FALL;
    expect(toppled(0)).toBe(0);
    expect(toppled(T / 2)).toBeCloseTo(A / 4, 6);
    expect(toppled(T)).toBeCloseTo(A, 6);
    expect(Math.max(...[0.05, 0.1, 0.15].map(d => toppled(T + d)))).toBeGreaterThan(A);
    expect(toppled(T + 3)).toBeCloseTo(A, 3);
  });

  it('starts where he knelt, and goes over onto his right side about his right knee', () => {
    const p = down();
    const [a, b] = [solve(p), solve(topple(p, 0))];
    a.pos.forEach((v, j) => expect(dist(v, b.pos[j])).toBeLessThan(1e-9));
    const over = solve(topple(p, 3));
    // His right knee stays where it was on the floor; he faces +z, so his right is -x.
    expect(dist(over.pos[J.SHIN_R], a.pos[J.SHIN_R])).toBeLessThan(1e-6);
    expect(over.pos[J.CHEST][0]).toBeLessThan(a.pos[J.CHEST][0] - 0.4);
    expect(over.pos[J.CHEST][1]).toBeLessThan(0.5);
  });

  it('goes limp: the raised leg stretches out, the arms fall along the body', () => {
    const [a, s] = [solve(down()), solve(topple(down(), 3))];
    const reach = (x: ReturnType<typeof solve>, j: number, k: number) => dist(x.pos[j], x.pos[k]);
    expect(reach(s, J.THIGH_L, J.FOOT_L)).toBeGreaterThan(reach(a, J.THIGH_L, J.FOOT_L) + 0.15);
    for (const [arm, hand] of [
      [J.ARM_L, J.HAND_L],
      [J.ARM_R, J.HAND_R],
    ]) {
      expect(reach(s, arm, hand)).toBeGreaterThan(0.5);
    }
  });
});
