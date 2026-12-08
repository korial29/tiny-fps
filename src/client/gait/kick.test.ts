import { describe, expect, it } from 'vitest';
import { MODE } from '../../shared/types';
import { PLAYER_R } from '../../shared/constants/core';
import { DT, sim, state, sub } from '../../../test/gait';
import type { Frame } from '../../../test/gait';
import { JOINT as J, JOINTS } from '../rig';
import { createGait } from './create';
import { pushOf } from './push';
import type { Leap } from './leap';

/** Seconds of the wall-run before the kick. */
const RUN = 0.5;

/**
 * A runner runs along a wall on his `side` (1 the right: SIDE 1, toward +x; -1 the left: SIDE 2)
 * at 8 m/s, 3 m up, kicks off it after RUN and flies off as physics/wall.ts throws him. Returns the
 * jump each frame, the poses and the frame of the kick.
 */
const kick = (side: number, { armed = false } = {}) => {
  const g = createGait(0, undefined, false);
  const p = state({ vz: -8, y: 3, ground: false, mode: MODE.WALLRUN, wall: side > 0 ? 1 : 2 });
  if (armed) {
    Object.assign(p, { ammo: 12, fists: false });
  }
  const leaps: Leap[] = [];
  const frames: Frame[] = [];
  for (let i = 0; i * DT < RUN + 0.4; i++) {
    const t = i * DT;
    frames.push(
      ...sim(g, p, DT, q => {
        if (t >= RUN && q.mode == MODE.WALLRUN) {
          Object.assign(q, { mode: MODE.AIR, vx: -side * 6.5, vy: 7.5, vz: -10 });
        }
        if (q.mode == MODE.AIR) {
          q.vy -= 20 * DT;
          q.x += q.vx * DT;
          q.y += q.vy * DT;
        }
        q.z += q.vz * DT;
      }),
    );
    leaps.push({ ...g.leap, cue: { ...g.leap.cue } });
  }
  return { leaps, frames, at: Math.ceil(RUN / DT - 1e-9) };
};

describe('the wall jump, in third person', () => {
  it.each([1, -1])('starts on the kick, the wall on side %i, and plays the jump out', side => {
    const { leaps, at } = kick(side);
    expect(leaps[at - 1].cue.t).toBe(Infinity);
    expect(leaps[at].cue.t).toBe(0);
    expect(leaps[at].wall).toBe(side);
    expect(leaps[at].side).toBe(side);
    expect(leaps[at].n).toEqual([side, 0]);
    expect(leaps[at].face).toBeCloseTo(PLAYER_R);
    // Flown off the wall, the push has given the arm back.
    expect(pushOf(leaps.at(-1)!)).toBe(0);
  });

  it.each([1, -1])('presses the hand on the wall on side %i flat on it, then lets go', side => {
    const { frames, at } = kick(side);
    const hand = side > 0 ? J.HAND_R : J.HAND_L;
    // On the kick the wrist is at most a hand's thickness off the wall's face (the body has
    // already moved a tick away from it), and never through it.
    const off = (f: Frame) => PLAYER_R - side * f.pos[hand][0];
    expect(off(frames[at])).toBeGreaterThan(0);
    expect(off(frames[at])).toBeLessThan(0.1);
    for (const f of frames.slice(at)) {
      expect(off(f)).toBeGreaterThan(0);
    }
    // A quarter second on, it is well off it: the body flew away and the arm came back to it.
    expect(off(frames[at + 15])).toBeGreaterThan(0.5);
  });

  it.each([1, -1])('pushes off the wall on side %i with no pop in the legs and the trunk', side => {
    const { frames, at } = kick(side);
    // The pushing arm is left out: its hand holds the wall while the body flies off.
    const arm: number[] =
      side > 0 ? [J.ARM_R, J.FOREARM_R, J.HAND_R] : [J.ARM_L, J.FOREARM_L, J.HAND_L];
    const legs: number[] = [J.PELVIS, J.THIGH_L, J.SHIN_L, J.FOOT_L, J.THIGH_R, J.SHIN_R, J.FOOT_R];
    let [worst, low] = [0, 0];
    for (let i = at - 3; i < at + 20; i++) {
      for (let j = 0; j < JOINTS; j++) {
        if (!arm.includes(j)) {
          const [a, b] = [frames[i], frames[i - 1]];
          const d = Math.hypot(...sub(sub(a.pos[j], a.at), sub(b.pos[j], b.at)));
          worst = Math.max(worst, d);
          low = legs.includes(j) ? Math.max(low, d) : low;
        }
      }
    }
    // The legs leave the wall over the push (LET_GO), not in a frame: no faster than the run's
    // own stride moves them (a foot standing on the wall passes the hip at 8 m/s, 13 cm a
    // frame); the free arm swings fast, as a sprint's, but no joint pops (a sprinting foot
    // moves 20 cm in a frame at most).
    expect(low).toBeLessThan(0.16);
    expect(worst).toBeLessThan(0.2);
  });

  it('pushes with the right hand off a wall on the right with a gun too: it is put away', () => {
    const { frames, at } = kick(1, { armed: true });
    const off = PLAYER_R - frames[at].pos[J.HAND_R][0];
    expect(off).toBeGreaterThan(0);
    expect(off).toBeLessThan(0.1);
  });
});
