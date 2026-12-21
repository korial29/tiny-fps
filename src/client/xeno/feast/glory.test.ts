import { plainly } from '../../../../test/plain';
import { describe, expect, it } from 'vitest';
import { ROLE } from '../../../shared/kit';
import { STILL } from '../../../shared/physics';
import { LIMB } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { inv } from '../../body/constants';
import { FEAST } from './constants';
import { KILLCAM } from '../../play/killcam';
import type { Vec3 } from '../../mesh';
import { JOINT as J, mul, turn } from '../../rig';
import type { solve } from '../../rig';
import { animate } from '../../soldier/animate';
import { stance } from '../../soldier/stance';
import type { Runner } from '../../soldier/types';
import { dist } from './testing';

describe('a glory kill drawn', () => {
  const XENO = 1;
  const PREY_ID = 2;
  const looks = new Map([
    [XENO, { role: ROLE.XENO }],
    [PREY_ID, { role: ROLE.MARINE }],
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
  let drops = 0;
  let bursts = 0;
  const thighs: Vec3[] = [];
  const tracer = {
    shock() {},
    spit() {},
    gore(at: Vec3, n: number) {
      // His thighs' (FEAST.GRIP), else his head's.
      if (Math.abs(at[1] - FEAST.GRIP[2]) < 1e-9) {
        thighs.push(at);
        return;
      }
      drops += n;
      bursts += +(n >= FEAST.GORE[1]);
    },
  };
  /**
   * Its runner in its prowl, standing upright held off (Runner.stand, the user 2026-12-08): the
   * kill and the meal are played over the prowl, and come back to it, as before the upright stance.
   */
  const prowled = (r: Runner) => {
    r.stand = [0, r.t];
    return r;
  };
  const frames = (book: Map<number, Runner>, ps: PlayerState[], n: number) => {
    // Over its prowl: coiled (ready/coil.ts) only a while after a lock (AFTER_LOCK).
    plainly(book, ps, looks);
    for (let k = 0; k < n; k++) {
      animate(book, ps, 1 / 60, undefined, tracer, undefined, undefined, looks);
    }
  };

  it('puts the xenomorph up on its prey while locked, then lets go of him over DROP', () => {
    const book = new Map();
    const free = [state(XENO, {}), state(PREY_ID, { z: -1, yaw: Math.PI })];
    frames(book, free, 2);
    const low = stance(prowled(book.get(XENO))).s.pos[J.PELVIS][1];
    // In its guard the hips sit a little behind the feet.
    const back = stance(prowled(book.get(XENO))).s.pos[J.PELVIS][2];
    const locked = [
      state(XENO, { lock: 30, foe: PREY_ID }),
      state(PREY_ID, { z: -1, yaw: Math.PI, lock: 30, foe: XENO }),
    ];
    frames(book, locked, 2);
    // Locked before its strike: no blood from his head yet; from his thighs, where its feet grip
    // them, both of them, on each side of him (at z = -1).
    expect(drops).toBe(0);
    expect(thighs.length).toBeGreaterThan(0);
    frames(book, locked, 60);
    expect(thighs.length).toBeGreaterThan(FEAST.GRIP[0] * 0.9);
    expect(thighs.length).toBeLessThan(FEAST.GRIP[0] * 1.1 + 2);
    expect(new Set(thighs.map(t => Math.sign(t[0])))).toEqual(new Set([-1, 1]));
    thighs.forEach(t => expect([Math.abs(t[0]), t[2]]).toEqual([FEAST.GRIP[1], -1]));
    expect(book.get(XENO).mount).toBe(1);
    expect(book.get(PREY_ID).mount).toBe(1);
    const on = stance(prowled(book.get(XENO))).s;
    // Up on him: its claws over his shoulders, its head over his.
    const [cx, ct, cy] = FEAST.CLAWS;
    expect(dist(on.pos[J.HAND_L], [-cx, cy, -1 + ct])).toBeLessThan(0.02);
    expect(dist(on.pos[J.HAND_R], [cx, cy, -1 + ct])).toBeLessThan(0.02);
    const his = stance(book.get(PREY_ID)).s.pos[J.HEAD];
    expect(on.pos[J.HEAD][1]).toBeGreaterThan(his[1] + 0.2);
    expect(Math.hypot(on.pos[J.HEAD][0] - his[0], on.pos[J.HEAD][2] - his[2])).toBeLessThan(0.4);
    // Its bite: his blood spurts from his head, some FEAST.GORE[0] drops a second.
    const biting = locked.map(q => ({ ...q, lock: 3 }));
    frames(book, biting, 60);
    expect(drops).toBeGreaterThan(FEAST.GORE[0] * 0.9);
    expect(drops).toBeLessThan(FEAST.GORE[0] * 1.1);
    expect(bursts).toBe(0);
    // The kill: both free, he goes down; it is still on him a moment, then off.
    const after = [state(XENO, {}), state(PREY_ID, { z: -1, yaw: Math.PI, down: 100 })];
    frames(book, after, Math.round((FEAST.DROP / 2) * 60));
    // A burst as his head goes.
    expect(bursts).toBe(1);
    expect(book.get(XENO).mount).toBeGreaterThan(0.3);
    expect(book.get(XENO).mount).toBeLessThan(0.7);
    frames(book, after, Math.round((FEAST.DROP / 2) * 60) + 2);
    expect(book.get(XENO).mount).toBe(0);
    expect(stance(prowled(book.get(XENO))).s.pos[J.PELVIS][1]).toBeCloseTo(low, 1);
    expect(stance(prowled(book.get(XENO))).s.pos[J.PELVIS][2]).toBeCloseTo(back, 1);
  });

  it('keeps its head down at his after the kill, chewing, turned to him, and lifts it slowly once the camera is back in the eye', () => {
    // The killer's camera is back in his eye before the head goes up: he does not see it.
    expect(FEAST.FEED[0] - FEAST.FEED[1]).toBeGreaterThanOrEqual(KILLCAM.HOLD + KILLCAM.BLEND);
    const book = new Map<number, Runner>();
    const from = (a: number[], b: number[]) =>
      2 * Math.acos(Math.min(1, Math.abs(a.reduce((d, v, i) => d + v * b[i], 0))));
    const neck = () => {
      const s = stance(prowled(book.get(XENO)!)).s;
      return mul(inv(s.rot[J.CHEST]), s.rot[J.HEAD]);
    };
    frames(book, [state(XENO, {}), state(PREY_ID, { z: -1, yaw: Math.PI })], 2);
    const up = neck();
    frames(
      book,
      [
        state(XENO, { lock: 3, foe: PREY_ID }),
        state(PREY_ID, { z: -1, yaw: Math.PI, lock: 3, foe: XENO }),
      ],
      2,
    );
    // After the kill the player looks away (+x): it stays turned to him (-z) and bent at him.
    const after = [
      state(XENO, { yaw: -Math.PI / 2 }),
      state(PREY_ID, { z: -1, yaw: Math.PI, down: 100 }),
    ];
    const bend: number[] = [];
    const heads: number[][] = [];
    const ahead: number[] = [];
    const hips: number[] = [];
    for (let k = 0; k < Math.round((FEAST.FEED[0] + FEAST.LOW[1]) * 60) + 4; k++) {
      frames(book, after, 1);
      heads.push(neck());
      bend.push(from(heads[k], up));
      const s = stance(prowled(book.get(XENO)!)).s;
      ahead.push(turn(s.rot[J.PELVIS], [0, 0, -1])[2]);
      hips.push(s.pos[J.PELVIS][1]);
    }
    const lift = Math.round((FEAST.FEED[0] - FEAST.FEED[1]) * 60);
    // Down and chewing while the camera is out: bent, and the head moving. Its movement is measured
    // against itself, not as a change of the bend from standing: with the standing head carried
    // low (prowl()), the chewing's turn barely changes that bend.
    const held = bend.slice(10, lift - 2);
    expect(Math.min(...held)).toBeGreaterThan(0.3);
    const chewing = heads.slice(10, lift - 2).map(q => from(q, heads[10]));
    expect(Math.max(...chewing)).toBeGreaterThan(0.1);
    ahead.slice(10, lift).forEach(z => expect(z).toBeLessThan(-0.7));
    // Done eating, its head stays low a while, then comes up the rest slowly, never at once.
    const done = Math.round(FEAST.FEED[0] * 60);
    expect(bend[done + 2]).toBeGreaterThan(0.15);
    for (let k = lift + 6; k < bend.length - 1; k++) {
      // Its chewing turned it 0.2 rad a frame.
      expect(Math.abs(bend[k + 1] - bend[k])).toBeLessThan(0.08);
    }
    expect(bend.at(-1)!).toBeLessThan(0.05);
    // Standing as it eats; low only as its head comes up at the end, then up again.
    expect(hips[30]).toBeCloseTo(hips[lift - 2], 2);
    expect(hips[Math.round(FEAST.FEED[0] * 60)]).toBeLessThan(
      hips[lift - 2] - FEAST.CROUCH[0] * 0.8,
    );
    expect(hips.at(-1)!).toBeCloseTo(hips[lift - 2], 1);
  });

  it('hops back off him on an arc after the kill, and lets him fall on his side from where it held him', () => {
    const book = new Map<number, Runner>();
    const locked = [
      state(XENO, { lock: 3, foe: PREY_ID }),
      state(PREY_ID, { z: -1, yaw: Math.PI, lock: 3, foe: XENO }),
    ];
    frames(book, locked, 2);
    const on = stance(prowled(book.get(XENO)!)).s.pos[J.PELVIS];
    const held = stance(book.get(PREY_ID)!).s;
    const after = [
      state(XENO, {}),
      state(PREY_ID, { z: -1, yaw: Math.PI, down: 100, lost: LIMB.EATEN }),
    ];
    const its: Vec3[] = [];
    const his: ReturnType<typeof solve>[] = [];
    for (let k = 0; k < 60; k++) {
      frames(book, after, 1);
      its.push(stance(prowled(book.get(XENO)!)).s.pos[J.PELVIS]);
      his.push(stance(book.get(PREY_ID)!).s);
    }
    // Its pelvis: up over where it was on him halfway through the hop, and back off him (+z).
    const half = its[Math.round((FEAST.DROP * 60) / 2)];
    expect(half[1]).toBeGreaterThan(on[1] + FEAST.HOP * 0.5);
    expect(its[Math.round(FEAST.DROP * 60) + 2][2]).toBeGreaterThan(on[2] + 0.3);
    // His fall starts where he was held, no jump, and ends on his side (his right, -x as he faces +z).
    his[0].pos.forEach((v, j) => expect(dist(v, held.pos[j])).toBeLessThan(0.08));
    expect(his.at(-1)!.pos[J.CHEST][0]).toBeLessThan(held.pos[J.CHEST][0] - 0.5);
    expect(his.at(-1)!.pos[J.CHEST][1]).toBeLessThan(0.6);
  });

  // The user, 2026-12-12: a glory kill's victim did not see it. In his own eyes he is not one of
  // the others, and the xenomorph found no prey: it stood idle before him.
  it('climbs on its prey when he is the own player, seen from his eyes', () => {
    const book = new Map();
    const me = state(PREY_ID, { z: -1, yaw: Math.PI, lock: 30, foe: XENO });
    for (let k = 0; k < 30; k++) {
      animate(
        book,
        [state(XENO, { lock: 30, foe: PREY_ID })],
        1 / 60,
        undefined,
        tracer,
        undefined,
        undefined,
        looks,
        me,
      );
    }
    expect(book.get(XENO).mount).toBe(1);
    expect(book.get(XENO).with).toEqual([0, 0, -1]);
  });

  it('leaves a lock of two humans (a saber lock) to the katana', () => {
    const book = new Map();
    const man = new Map([
      [XENO, { role: ROLE.MARINE }],
      [PREY_ID, { role: ROLE.MARINE }],
    ]);
    const ps = [
      state(XENO, { lock: 10, foe: PREY_ID }),
      state(PREY_ID, { z: -1, lock: 10, foe: XENO }),
    ];
    for (let k = 0; k < 2; k++) {
      animate(book, ps, 1 / 60, undefined, undefined, undefined, undefined, man);
    }
    expect(book.get(XENO).mount ?? 0).toBe(0);
  });
});
