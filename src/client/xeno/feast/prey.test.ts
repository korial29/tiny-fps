import { describe, expect, it } from 'vitest';
import { CUTS } from '../../../shared/constants/blade';
import { EXEC } from '../../../shared/constants/health';
import { ROLE } from '../../../shared/kit';
import { STILL } from '../../../shared/physics';
import { CUT, LIMB } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { EXECUTE } from './constants';
import { kneel, kneeling, raised, topple, toppled } from './prey';
import { lunge } from './lunge';
import type { Vec3 } from '../../mesh';
import { JOINT as J, rest, solve, turn } from '../../rig';
import { animate } from '../../soldier/animate';
import { stance } from '../../soldier/stance';
import type { Runner } from '../../soldier/types';
import { dist } from './testing';

/** Only a boss is still executed so, by a mark that changes nothing else of him here: a man is run through (glory/skewer/). */
const BOSS = { shrine: true };

describe('the katana’s execution drawn', () => {
  const at = (e: number) => EXEC.TICKS - e;

  it('puts him on his knees on the strike of the thrust, then raises the blade over the head, holds it and cuts down on his neck: no turn on himself', () => {
    expect(EXECUTE.KNEEL[0]).toBe(EXEC.CUTS[0] + CUTS[CUT.THRUST].strike);
    expect(kneeling(at(EXECUTE.KNEEL[0]))).toBe(0);
    expect(kneeling(at(EXECUTE.KNEEL[0] + EXECUTE.KNEEL[1]))).toBe(1);
    expect(kneeling(1)).toBe(1);
    // The cut down strikes on the lock's last tick.
    expect(EXEC.CUTS[1] + CUTS[CUT.SLASH].strike).toBe(EXEC.TICKS - 1);
    const [TOP, T] = [0.28, CUTS[CUT.SLASH].ticks];
    const [from, over] = EXECUTE.RAISE;
    // Through the thrust the blade is his own swing's (-1): the raise waits for it to be over.
    expect(from).toBe(EXEC.CUTS[0] + CUTS[CUT.THRUST].ticks);
    expect(raised(at(EXEC.CUTS[0] + 5), 0.2, TOP)).toBe(-1);
    expect(raised(at(from - 1), 0.96, TOP)).toBe(-1);
    // Then up from the guard, with no jump, and over the head before the cut down starts.
    expect(raised(at(from), -1, TOP)).toBe(0);
    const up = [0, 4, 8, 12, over].map(d => raised(at(from + d), -1, TOP));
    up.slice(1).forEach((v, i) => expect(v).toBeGreaterThan(up[i]));
    expect(from + over).toBeLessThan(EXEC.CUTS[1]);
    expect(raised(at(from + over), -1, TOP)).toBeCloseTo(TOP, 9);
    expect(raised(at(EXEC.CUTS[1] - 1), -1, TOP)).toBeCloseTo(TOP, 9);
    // Held there as the cut down winds up, then down with it.
    expect(raised(at(EXEC.CUTS[1] + 4), 4 / T, TOP)).toBe(TOP);
    expect(raised(1, CUTS[CUT.SLASH].strike / T, TOP)).toBe(CUTS[CUT.SLASH].strike / T);
  });

  it('moves the swordsman on his legs: a lunge onto the right foot behind the thrust, a step in and a sink under the cut down, the left foot where it stands', () => {
    // He looks along -z.
    const p = rest([0, 0, 0], 0);
    const [still, s] = [solve(p), (e: number) => solve(lunge(p, e))];
    const far = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    // Before the thrust and long after the kill: as he stood.
    for (const e of [0, EXEC.CUTS[0] - 4, EXEC.TICKS + 60]) {
      still.pos.forEach((q, j) => expect(far(s(e).pos[j], q)).toBeLessThan(1e-6));
    }
    const [home, top, down] = [
      EXECUTE.KNEEL[0],
      EXECUTE.RAISE[0] + EXECUTE.RAISE[1],
      EXEC.TICKS - 1,
    ];
    for (const [e, ahead, low] of [
      [home, 0.2, 0.1],
      [down, 0.1, 0.1],
    ]) {
      const at = s(e);
      // The hips forward and down, the right foot stepped out ahead on the floor, the left one not moved.
      expect(at.pos[J.PELVIS][2]).toBeLessThan(still.pos[J.PELVIS][2] - ahead);
      expect(at.pos[J.PELVIS][1]).toBeLessThan(still.pos[J.PELVIS][1] - low);
      expect(at.pos[J.FOOT_R][2]).toBeLessThan(still.pos[J.FOOT_R][2] - 0.2);
      expect(at.pos[J.FOOT_R][1]).toBeCloseTo(still.pos[J.FOOT_R][1], 2);
      expect(far(at.pos[J.FOOT_L], still.pos[J.FOOT_L])).toBeLessThan(0.02);
    }
    // The blade over his head, he stands up again, the right foot back under him.
    const up = s(top);
    expect(up.pos[J.PELVIS][1]).toBeGreaterThan(still.pos[J.PELVIS][1] - 0.02);
    expect(far(up.pos[J.FOOT_R], still.pos[J.FOOT_R])).toBeLessThan(0.02);
    // No jump from a tick to the next: the lunge at its fastest goes 10 cm a tick.
    for (let e = 0; e < EXEC.TICKS + 45; e++) {
      const [a, b] = [s(e), s(e + 1)];
      a.pos.forEach((q, j) => expect(far(q, b.pos[j])).toBeLessThan(0.12));
    }
  });

  it('drops him on his right knee, his left foot ahead, bent over with his hands on his belly', () => {
    // He looks away from the swordsman at +z.
    const p = rest([0, 0, -1], 0);
    const stood = solve(p);
    const up = kneel(p, [0, 0, 0], at(EXECUTE.TURN));
    expect(Math.cos(up.yaw)).toBeCloseTo(-1, 6);
    expect(solve(up).pos[J.PELVIS][1]).toBeCloseTo(stood.pos[J.PELVIS][1], 6);
    const s = solve(kneel(p, [0, 0, 0], 1));
    expect(s.pos[J.PELVIS][1]).toBeCloseTo(stood.pos[J.PELVIS][1] - EXECUTE.LOW, 6);
    // Facing +z: the right knee down on the floor ahead of its foot, the left foot planted ahead
    // of its hip and its knee up.
    expect(s.pos[J.SHIN_R][1]).toBeLessThan(0.2);
    expect(s.pos[J.SHIN_R][2]).toBeGreaterThan(s.pos[J.FOOT_R][2] + 0.2);
    expect(s.pos[J.FOOT_L][1]).toBeCloseTo(0.1, 2);
    expect(s.pos[J.FOOT_L][2]).toBeGreaterThan(s.pos[J.THIGH_L][2] + EXECUTE.STEP - 0.05);
    expect(s.pos[J.SHIN_L][1]).toBeGreaterThan(0.4);
    // Bent over: his head ahead of his pelvis; his hands on his belly.
    expect(s.pos[J.HEAD][2]).toBeGreaterThan(s.pos[J.PELVIS][2] + 0.1);
    // Facing +z, his right is -x.
    const [across, fore, up_] = EXECUTE.BELLY;
    const pelvis = s.pos[J.PELVIS];
    expect(
      dist(s.pos[J.HAND_L], [pelvis[0] + across, pelvis[1] + up_, pelvis[2] + fore]),
    ).toBeLessThan(0.03);
    expect(
      dist(s.pos[J.HAND_R], [pelvis[0] - across, pelvis[1] + up_, pelvis[2] + fore]),
    ).toBeLessThan(0.03);
  });

  it('pants, and shakes his head no', () => {
    const p = rest([0, 0, -1], 0);
    const ts = Array.from({ length: 60 }, (_, i) => i / 60);
    const look = (t: number) => turn(solve(kneel(p, [0, 0, 0], 1, t)).rot[J.HEAD], [0, 0, -1])[0];
    const chest = (t: number) => solve(kneel(p, [0, 0, 0], 1, t)).pos[J.NECK][1];
    const [l, c] = [ts.map(look), ts.map(chest)];
    // Side to side, both ways.
    expect(Math.min(...l)).toBeLessThan(-0.2);
    expect(Math.max(...l)).toBeGreaterThan(0.2);
    // The chest heaves: up and down, a few centimetres.
    expect(Math.max(...c) - Math.min(...c)).toBeGreaterThan(0.02);
    expect(Math.max(...c) - Math.min(...c)).toBeLessThan(0.15);
  });

  it('draws the two through animate() and stance(): him kneeling, the blood, his head off from where it was drawn', () => {
    const [K, V] = [1, 2];
    const looks = new Map([
      [K, { role: ROLE.NINJA }],
      [V, { role: ROLE.MARINE }],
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
    const gores: [Vec3, number][] = [];
    let shocks = 0;
    const tracer = {
      shock: () => shocks++,
      spit() {},
      gore: (p: Vec3, n: number) => gores.push([p, n]),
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
    const stood = (frame(at(1)), stance(book.get(V)!).s);
    for (let e = 2; e < EXEC.TICKS; e++) {
      frame(at(e));
    }
    const s = stance(book.get(V)!).s;
    // Down on his knee: the floor (footing()) holds him up a little. The two frames are at other
    // points of his breath, which lifts him 12 mm since the user 2026-11-29 (BREATH).
    expect(s.pos[J.PELVIS][1]).toBeLessThan(stood.pos[J.PELVIS][1] - EXECUTE.LOW + 0.075);
    // The cut down: one spurt and a shock.
    expect(gores).toEqual([[[0, 1.25, -1], EXECUTE.WOUND]]);
    expect(shocks).toBe(1);
    // His weapon hand is not held up: he is busy dying.
    expect(stance(book.get(V)!).s.pos[J.HAND_R][1]).toBeLessThan(1.4);
    // The kill: his head goes from the kneeling head, with a burst, then blood from the neck.
    book.get(V)!.s = s;
    frame(0, { down: 100, lost: LIMB.HEAD });
    expect(gores[1]).toEqual([[0, 1.05, -1], EXECUTE.NECK]);
    // The head leaves from where it was drawn, low on his knees, not from a standing pose.
    const cut = book.get(V)!.cut!;
    expect(cut.c[1]).toBeCloseTo(s.pos[J.HEAD][1] + 0.1, 0);
    expect(cut.c[1]).toBeLessThan(stood.pos[J.HEAD][1] - 0.3);
    for (let k = 0; k < 30; k++) {
      frame(0, { down: 100, lost: LIMB.HEAD });
    }
    expect(gores.length).toBeGreaterThan(10);
    expect(book.get(V)!.bleed).toBeLessThan(EXECUTE.BLEEDING);
  });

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
  const knelt = () => kneel(rest([0, 0, -1], 0), [0, 0, 0], 1);

  it('tips over from his knee, faster as he goes, a little bounce on the floor, then still', () => {
    const [T, A] = EXECUTE.FALL;
    expect(toppled(0)).toBe(0);
    expect(toppled(T / 2)).toBeCloseTo(A / 4, 6);
    expect(toppled(T)).toBeCloseTo(A, 6);
    expect(Math.max(...[0.05, 0.1, 0.15].map(d => toppled(T + d)))).toBeGreaterThan(A);
    expect(toppled(T + 3)).toBeCloseTo(A, 3);
  });

  it('starts where he knelt, and goes over onto his right side about his right knee', () => {
    const p = knelt();
    const [a, b] = [solve(p), solve(topple(p, 0))];
    a.pos.forEach((v, j) => expect(dist(v, b.pos[j])).toBeLessThan(1e-9));
    const down = solve(topple(p, 3));
    // His right knee stays where it was on the floor; he faces +z, so his right is -x.
    expect(dist(down.pos[J.SHIN_R], a.pos[J.SHIN_R])).toBeLessThan(1e-6);
    expect(down.pos[J.CHEST][0]).toBeLessThan(a.pos[J.CHEST][0] - 0.4);
    expect(down.pos[J.CHEST][1]).toBeLessThan(0.5);
  });

  it('goes limp: the raised leg stretches out, the arms fall along the body', () => {
    const [a, s] = [solve(knelt()), solve(topple(knelt(), 3))];
    const reach = (x: ReturnType<typeof solve>, j: number, k: number) => dist(x.pos[j], x.pos[k]);
    expect(reach(s, J.THIGH_L, J.FOOT_L)).toBeGreaterThan(reach(a, J.THIGH_L, J.FOOT_L) + 0.15);
    // The hands off the belly, out at the end of arms nearly straight.
    for (const [arm, hand] of [
      [J.ARM_L, J.HAND_L],
      [J.ARM_R, J.HAND_R],
    ]) {
      expect(reach(s, arm, hand)).toBeGreaterThan(0.5);
      expect(reach(a, arm, hand)).toBeLessThan(0.45);
    }
  });
});
