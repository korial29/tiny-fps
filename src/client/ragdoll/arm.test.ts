// A xeno that lives on without the arm a rifle's round burst (the user, 2026-12-29): drawn without it in
// every pose, and still without it once a later shot has put it down.
import { describe, expect, it, vi } from 'vitest';
import { pose } from '../../../test/flesh';
import { EYE, TICK_HZ } from '../../shared/constants/core';
import { BLOW, PUNCHES } from '../../shared/constants/health';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import { LIMB, MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { createBody } from '../body/create';
import type { Tracer } from '../beams';
import { STRIDE } from '../mesh';
import { JOINT as J } from '../rig';
import * as store from '../render/store';
import type { Pieces } from '../render/store';
import { gash, maimed } from '../skin/gash';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Runner } from '../soldier/types';
import { clawSide } from '../gait/fists';

const DT = 1 / 60;
const { NONE, HEAD, ARM_L, ARM_R, LEG_L, LEG_R } = LIMB;
const LODS = [0, 1, 3];
const up = (o: Partial<PlayerState> = {}): PlayerState => ({
  ...STILL,
  ...{ id: 1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, hp: 6 },
  ...o,
});
const looks = new Map([[1, { role: ROLE.XENO }]]);
const spray = () => ({ gore: vi.fn() });
/** `n` frames of the player `p`, its runner in `book`. */
const play = (
  book: Map<number, Runner>,
  p: PlayerState,
  n = 1,
  tracer?: ReturnType<typeof spray>,
) => {
  for (let k = 0; k < n; k++) {
    animate(book, [{ ...p }], DT, undefined, tracer as unknown as Tracer, [], undefined, looks);
  }
  return book.get(1)!;
};
const drawn = (r: Runner, lod: number) => {
  const out: number[] = [];
  soldier(out, r, [1, 0.5, 0.2], lod);
  return out;
};
/** How many vertices are nearer than `d` to the joint `j` of the runner as drawn. */
const near = (v: number[], r: Runner, j: number, d = 0.09) => {
  const at = r.s!.pos[j];
  let n = 0;
  for (let i = 0; i < v.length; i += STRIDE) {
    n += +(Math.hypot(v[i] - at[0], v[i + 1] - at[1], v[i + 2] - at[2]) < d);
  }
  return n;
};

const swipe = { swing: PUNCHES[BLOW.CLAW_L].ticks - 5, cut: BLOW.CLAW_L };
const POSES: [string, Partial<PlayerState>][] = [
  ['standing', {}],
  ['running', { vz: -7 }],
  ['at a sprint on all fours', { vz: -16 }],
  ['on a wall', { mode: MODE.CLING, wall: 1, ground: false, vy: 3 }],
  ['in a leap', { ground: false, vy: 4, vz: -9 }],
  ['swimming', { mode: MODE.SWIM, ground: false, vz: -5 }],
  ['swiping', swipe],
];

describe('a living xeno without an arm', () => {
  it.each(POSES)('is drawn without it %s, at every level, every vertex finite', (how, o) => {
    for (const [lost, hand, elbow] of [
      [ARM_L, J.HAND_L, J.FOREARM_L],
      [ARM_R, J.HAND_R, J.FOREARM_R],
    ]) {
      const book = new Map<number, Runner>();
      const r = play(book, up({ ...o, lost }), 20);
      const other = hand === J.HAND_L ? J.HAND_R : J.HAND_L;
      for (const lod of LODS) {
        const v = drawn(r, lod);
        expect(v.every(Number.isFinite)).toBe(true);
        expect(r.arm!.at.every(Number.isFinite)).toBe(true);
        // Its own whole body, posed the same: how much of it is at that hand and elbow.
        const arm = r.arm;
        r.arm = undefined;
        const whole = drawn(r, lod);
        r.arm = arm;
        expect(v.length).toBeLessThan(whole.length);
        // On all fours or swimming the hand is by the body, which stays.
        expect(near(v, r, hand)).toBeLessThan(near(whole, r, hand));
        if (how === 'standing') {
          expect([near(v, r, hand), near(v, r, elbow, 0.05)], `level ${lod}`).toEqual([0, 0]);
        }
        expect(near(v, r, other)).toBeGreaterThan(0);
      }
    }
  });

  it('bursts once, in acid blood, as the arm goes; a runner first seen so does not', () => {
    const book = new Map<number, Runner>();
    const t = spray();
    play(book, up(), 5, t);
    expect(t.gore).not.toHaveBeenCalled();
    const r = play(book, up({ lost: ARM_L }), 1, t);
    expect(t.gore).toHaveBeenCalledTimes(1);
    expect(t.gore.mock.calls[0][4]).toBe(true);
    // At its left shoulder, not at the feet.
    expect(r.arm!.at[1]).toBeGreaterThan(0.6);
    play(book, up({ lost: ARM_L }), 300, t);
    const drops = t.gore.mock.calls.length;
    expect(drops).toBeGreaterThan(6);
    expect(drops).toBeLessThan(20);
    const fresh = spray();
    play(new Map(), up({ lost: ARM_L }), 60, fresh);
    expect(fresh.gore).not.toHaveBeenCalled();
    // Whole again as it comes back.
    expect(play(book, up()).arm).toBeUndefined();
  });

  it('keeps it off once down, with the limb the killing shot took, or none', () => {
    for (const lod of LODS) {
      for (const kill of [NONE, HEAD, ARM_R, LEG_L, LEG_R, ARM_L]) {
        const book = new Map<number, Runner>();
        play(book, up({ lost: ARM_L }), 5);
        const r = play(book, up({ hp: 0, down: 100, lost: kill }), 3);
        expect([r.arm?.limb, r.cut?.limb ?? NONE]).toEqual([ARM_L, kill]);
        const v = drawn(r, lod);
        expect(v.every(Number.isFinite)).toBe(true);
        expect(near(v, r, J.HAND_L), `level ${lod} limb ${kill}`).toBe(0);
        expect(near(v, r, J.HAND_R) > 0).toBe(kill !== ARM_R);
        // His own eyes giving way to him: a new runner, and the arm still off.
        expect(play(new Map(), up({ hp: 0, down: 90, lost: kill })).arm?.limb).toBe(ARM_L);
      }
    }
  });

  it('is posed by the shader as on the CPU, and its kill sends the GPU nothing new', () => {
    for (const lod of LODS) {
      // Behind the loading screen (render/shots.ts), and the kill's own as before.
      for (const limb of [ARM_L, HEAD]) {
        const at = new Map<number, Runner>();
        const r = play(at, up({ id: 1, lost: limb === ARM_L ? limb : NONE, down: 0 }));
        if (limb === HEAD) {
          Object.assign(r.p, { down: 100, lost: HEAD });
          play(at, r.p);
        }
        soldier([], r, [1, 1, 1], lod, false, false, []);
      }
      const book = new Map<number, Runner>();
      play(book, up({ lost: ARM_L }));
      const r = play(book, up({ hp: 0, down: 100, lost: HEAD }));
      const before = store.used;
      const list: Pieces = [];
      soldier([], r, [1, 1, 1], lod, false, false, list);
      expect(store.used).toBe(before);
      const posed: number[] = [];
      for (const d of list.filter(q => q.f?.kind === 1)) {
        pose(posed, d);
      }
      const cpu = drawn(r, lod);
      const parts = maimed(lod, ARM_L, HEAD);
      const n = parts.reduce((k, s) => k + s.t.length, 0);
      expect(posed.length / STRIDE).toBe(n);
      let most = 0;
      for (let i = 0; i < posed.length; i += STRIDE) {
        for (let k = 0; k < 3; k++) {
          most = Math.max(most, Math.abs(posed[i + k] - cpu[i + k]));
        }
      }
      expect(most).toBeLessThan(1e-3);
      // As many triangles as the body less one, less the other.
      expect(n).toBeLessThan(gash(lod, HEAD)[0].t.length);
    }
  });
});

describe('the claws of a xeno without an arm', () => {
  it('swing with the arm it has, whichever blow the host counts', () => {
    const { CLAW_L, CLAW_R } = BLOW;
    const sides = (lost: number) => [CLAW_L, CLAW_R, 5].map(cut => clawSide({ cut, lost }));
    expect(sides(NONE).slice(0, 2)).toEqual([-1, 1]);
    expect(sides(ARM_L).slice(0, 2)).toEqual([1, 1]);
    expect(sides(ARM_R).slice(0, 2)).toEqual([-1, -1]);
  });

  it('move that arm through a whole string of blows with no jump, standing', () => {
    const book = new Map<number, Runner>();
    const ticks = PUNCHES[BLOW.CLAW_L].ticks;
    let last: number[] | undefined;
    let [most, reach, low] = [0, 0, 0];
    for (let k = 0; k < 240; k++) {
      const t = Math.floor(k / (60 / TICK_HZ));
      const cut = Math.floor(t / ticks) % 2 ? BLOW.CLAW_R : BLOW.CLAW_L;
      const r = play(book, up({ lost: ARM_L, swing: ticks - (t % ticks), cut }));
      drawn(r, 0);
      expect(r.swipe!.side).toBe(1);
      const hand = r.s!.pos[J.HAND_R];
      if (last && k > 2) {
        most = Math.max(most, Math.hypot(...hand.map((x, i) => x - last![i])));
      }
      last = [...hand];
      [reach, low] = [Math.max(reach, hand[1]), Math.min(low || 9, hand[1])];
    }
    // It rises and strikes; no frame moves it more than a whole xeno's slash does (0.86 m at its fastest).
    expect(reach - low).toBeGreaterThan(0.3);
    expect(most).toBeLessThan(0.95);
  });
});

describe('its own view', () => {
  it('has no left hand once the left arm is off, at rest and through a blow', () => {
    const see = (lost: number, o: Partial<PlayerState> = {}) => {
      const body = createBody();
      body.wear(0, undefined, false, true);
      const p = up({ lost, ...o });
      for (let k = 0; k < 10; k++) {
        body.update(p, DT);
      }
      const out: number[] = [];
      body.draw(out, [0, EYE, 0], 0, 0, 0, [1, 0, 0]);
      expect(out.every(Number.isFinite)).toBe(true);
      // Ahead of the eye (-z), on its left (-x) and on its right.
      let [l, r] = [0, 0];
      for (let i = 0; i < out.length; i += STRIDE) {
        if (out[i + 2] < -0.25 && out[i + 1] > EYE - 0.6) {
          l += +(out[i] < -0.12);
          r += +(out[i] > 0.12);
        }
      }
      return [l, r];
    };
    const [whole, none, right] = [see(NONE), see(ARM_L), see(ARM_R)];
    expect(whole[0]).toBeGreaterThan(500);
    expect([none[0], right[1]]).toEqual([0, 0]);
    expect(none[1]).toBeGreaterThan(500);
    expect(see(ARM_L, swipe)[1]).toBeGreaterThan(300);
  });
});
