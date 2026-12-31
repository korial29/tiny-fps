import { describe, expect, it } from 'vitest';
import { LOCK_LEAD, LOCK_TICKS } from '../../shared/constants/blade';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { BITES } from '../gladius/motion/data/lock';
import { SHIELD } from '../gladius/data';
import { seatAxes, seatOf } from '../gladius/sword';
import { hunterPose } from '../hunter/animation';
import { ends } from '../katana/sword';
import { add, dot, mix, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { measure } from '../pose/report/angles';
import { HUMAN } from '../pose/report/data';
import { shieldAt } from '../pose/report/gladius';
import { JOINT as J, turn } from '../rig';
import { along } from '../shape/vec';
import { animate } from '../soldier/animate';
import { hunterTrail } from '../soldier/hunter';
import { stance } from '../soldier/stance';
import type { Runner } from '../soldier/types';
import { CLOSE_IN, ahead, crossing, newClinch, struggle } from './clinch';

const DT = 1 / 60;
const pair = (lock: number, pushes = [0, 0], gap = 2.4): PlayerState[] =>
  [0, 1].map(i => ({
    ...STILL,
    ...{ id: i + 1, x: 0, y: 0, z: i ? -gap / 2 : gap / 2, vy: 0, yaw: i ? Math.PI : 0, pitch: 0 },
    ...{ ground: true, blade: true, wield: true, hp: 9 },
    ...(lock ? { lock, foe: 2 - i, pushes: pushes[i] } : {}),
  }));

/** The two in a lock for `ticks`, the first pressing every `rate[0]` ticks, the other every `rate[1]`. */
const play = (roles: number[], ticks: number, rate: number[]) => {
  const book = new Map<number, Runner>();
  const looks = new Map(roles.map((role, i) => [i + 1, { role }]));
  let moved = 0;
  let was: Vec3[][] | undefined;
  for (let t = -5; t <= ticks; t++) {
    const pushes = rate.map(r => Math.max(Math.floor(t / r), 0));
    animate(
      book,
      pair(t < 0 ? 0 : LOCK_TICKS - t, pushes),
      DT,
      undefined,
      undefined,
      [],
      undefined,
      looks,
    );
    const now = [1, 2].map(id => {
      const r = book.get(id)!;
      r.s = stance(r).s;
      return r.s.pos.map(v => [...v] as Vec3);
    });
    if (was && t > 12) {
      now.forEach((s, i) =>
        // The legs step: they are as quick as they have to be.
        s
          .slice(0, J.THIGH_L)
          .forEach((v, j) => (moved = Math.max(moved, Math.hypot(...sub(v, was![i][j]))))),
      );
    }
    was = now;
  }
  return { book, moved };
};

/** Where the foe's blade crosses that of runner `r`. */
const bite = (r: Runner, role: number): Vec3 => {
  const { s, yaw } = stance(r);
  if (role === ROLE.MARINE) {
    return along(seatOf(s.pos[J.HAND_R], s.rot[J.HAND_R]), seatAxes(s.rot[J.HAND_R])[2], BITES);
  }
  if (role !== ROLE.HUNTER) {
    const [a, b] = ends(s.pos[J.HAND_R], s.rot[J.HAND_R]);
    return mix(a, b, 0.27);
  }
  const o = hunterPose(s.pos, s.rot, [r.p.x, r.p.y, r.p.z], yaw)[J.FOREARM_R];
  const [a, b] = hunterTrail.map(v => add(o, turn(s.rot[J.FOREARM_R], v)));
  return mix(a, b, 0.6);
};

describe('a saber lock as drawn', () => {
  it('counts the presses ahead across the wrap at 256', () => {
    expect([ahead(5, 3), ahead(3, 5), ahead(2, 254), ahead(254, 2), ahead()]).toEqual([
      2, -2, 4, -4, 0,
    ]);
  });

  it('crosses the blades at one place for both, further toward the one behind', () => {
    const [a, b] = [newClinch(), newClinch()];
    for (let t = 0; t < 90; t++) {
      const [p, q] = pair(LOCK_TICKS - t, [Math.min(t, LOCK_LEAD), 0]);
      struggle(a, p, q, DT);
      struggle(b, q, p, DT);
    }
    // The second stands CLOSE_IN from the first, the way he faces.
    const [x, y] = [crossing(a).at, add(crossing(b).at, [0, 0, -CLOSE_IN])];
    expect(Math.hypot(...sub(x, y))).toBeLessThan(0.02);
    expect(-x[2]).toBeGreaterThan(CLOSE_IN / 2 + 0.05);
  });

  it.each([
    ['katana and katana', [ROLE.NINJA, ROLE.NINJA]],
    ['sabre and katana', [ROLE.MARINE, ROLE.NINJA]],
    ['sabre and sabre', [ROLE.MARINE, ROLE.MARINE]],
    ['sabre and Hunter', [ROLE.MARINE, ROLE.HUNTER]],
    ['katana and Hunter', [ROLE.NINJA, ROLE.HUNTER]],
    ['Hunter and Hunter', [ROLE.HUNTER, ROLE.HUNTER]],
  ])('puts the blades on each other and moves without a jump: %s', (_, roles) => {
    for (const rate of [
      [12, 12],
      [6, 40],
      [40, 6],
    ]) {
      // The whole lock (2 s since #715; 200 ticks of the 5 s one before).
      const { book, moved } = play(roles, LOCK_TICKS - 1, rate);
      const [a, b] = roles.map((role, i) => bite(book.get(i + 1)!, role));
      expect(Math.hypot(...sub(a, b))).toBeLessThan(0.03);
      expect(moved).toBeLessThan(0.07);
    }
  });

  it('leans the one ahead over the other, who bends backward', () => {
    const { book } = play([ROLE.NINJA, ROLE.MARINE], 200, [8, 40]);
    /** How far the head is ahead of the hips, the way he faces. */
    const lean = (id: number, way: number) => {
      const { s } = stance(book.get(id)!);
      return way * (s.pos[J.HEAD][2] - s.pos[J.PELVIS][2]);
    };
    expect(lean(1, -1)).toBeGreaterThan(0.2);
    expect(lean(2, 1)).toBeLessThan(0.05);
  });

  describe('the marine with his sabre', () => {
    it.each([
      ['even', [12, 12]],
      ['ahead', [6, 40]],
      ['behind', [40, 6]],
    ])(
      'has it in his right hand alone, his shield at the fists behind the blade, %s',
      (_, rate) => {
        const { book } = play([ROLE.MARINE, ROLE.NINJA], 90, rate);
        const [r, foe] = [1, 2].map(id => book.get(id)!);
        expect(r.bout!.shield).toBeGreaterThan(0.95);
        const { s } = stance(r);
        const [at, out] = shieldAt(s);
        const fists = stance(foe).s.pos[J.HAND_R];
        const off = sub(fists, at);
        const ahead = dot(off, out);
        expect(ahead).toBeGreaterThan(0.04);
        expect(ahead).toBeLessThan(0.26);
        expect(Math.sqrt(dot(off, off) - ahead ** 2)).toBeLessThan(SHIELD.r);
        const bad = measure(s).filter(({ joint, dof, deg }) => {
          const [low, high] = HUMAN[joint.split('.')[0]]?.[dof] ?? [-999, 999];
          return /wrist|forearm|elbow|shoulder/.test(joint) && (deg < low - 5 || deg > high + 5);
        });
        expect(bad.map(m => `${m.joint} ${m.dof} ${m.deg.toFixed(0)}`)).toEqual([]);
      },
    );
  });

  it('is over a moment after the lock: the runner is drawn where he is again', () => {
    const { book } = play([ROLE.NINJA, ROLE.MARINE], 60, [12, 12]);
    expect(book.get(1)!.p.z).toBeLessThan(1);
    for (let t = 0; t < 40; t++) {
      animate(book, pair(0), DT);
    }
    expect(book.get(1)!.clinch).toBeUndefined();
    expect(book.get(1)!.p.z).toBe(1.2);
  });
});
