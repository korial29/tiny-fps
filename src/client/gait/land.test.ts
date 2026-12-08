import { describe, expect, it } from 'vitest';
import { HARD_TICKS, ROLL_TICKS } from '../../shared/constants/movement';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { DT, sim, state } from '../../../test/gait';
import type { Frame } from '../../../test/gait';
import { landGun, landHand, unseen } from '../body/land';
import { JOINT as J, turn } from '../rig';
import { createGait } from './create';
import { LANDING } from './land';
import type { Land } from './land';

/** Seconds of the fall before the floor, from 4 m. */
const FALL = Math.sqrt(4 / 10);

/**
 * A runner at 6 m/s falls 4 m and lands in `mode` (MODE.ROLL or MODE.HARD), which lasts `ticks`
 * steps of the simulation, then runs on; frames of `dt`. Returns the landing each frame, the poses
 * and the frame of the touchdown.
 */
const land = (mode: number, ticks: number, { dt = DT, own = false, ammo = -1 } = {}) => {
  const g = createGait(0, undefined, false, own);
  const p = state({ vz: -6, y: 4, ground: false, mode: MODE.AIR, ammo });
  const lands: Land[] = [];
  const frames: Frame[] = [];
  const drive = (q: PlayerState, t: number) => {
    const s = t - FALL;
    const after = s < 0 ? MODE.AIR : s < ticks * DT ? mode : MODE.GROUND;
    Object.assign(q, { mode: after, ground: s >= 0, y: Math.max(4 - 10 * t * t, 0) });
    q.vy = s < 0 ? -20 * t : 0;
    q.z -= 6 * dt;
  };
  for (let i = 0; i * dt < FALL + ticks * DT + 0.5; i++) {
    const t = i * dt;
    frames.push(...sim(g, p, dt, q => drive(q, t), { dt, floor: () => 0 }));
    lands.push({ ...g.land, cue: { ...g.land.cue } });
  }
  return { lands, frames, down: Math.ceil(FALL / dt - 1e-9) };
};

describe('the landing of a big drop, in third person', () => {
  it.each([
    ['roll', MODE.ROLL, ROLL_TICKS, LANDING.ROLL],
    ['hard landing', MODE.HARD, HARD_TICKS, LANDING.HARD],
  ])('starts the %s on the mode change and plays it out', (_, mode, ticks, kind) => {
    const { lands, down } = land(mode, ticks);
    expect(lands[down - 1].kind).toBe(LANDING.NONE);
    expect(lands[down].kind).toBe(kind);
    expect(lands[down].cue.t).toBe(0);
    expect(lands.at(-1)?.kind).toBe(LANDING.NONE);
  });

  it.each([1 / 30, DT, 1 / 144])(
    'keeps the pelvis and the head off the floor, frames of %f s',
    dt => {
      for (const [mode, ticks] of [
        [MODE.ROLL, ROLL_TICKS],
        [MODE.HARD, HARD_TICKS],
      ]) {
        const { frames, down } = land(mode, ticks, { dt });
        for (const f of frames.slice(down)) {
          expect(f.pos[J.PELVIS][1] - f.at[1]).toBeGreaterThan(0.1);
          expect(f.pos[J.HEAD][1] - f.at[1]).toBeGreaterThan(0.1);
        }
      }
    },
  );

  it('turns the body a whole turn over through the roll', () => {
    const { frames, down } = land(MODE.ROLL, ROLL_TICKS);
    // The head under the pelvis at some frame: upside down.
    const under = frames.slice(down).some(f => f.pos[J.HEAD][1] < f.pos[J.PELVIS][1]);
    expect(under).toBe(true);
    const end = frames.at(-1) as Frame;
    expect(end.pos[J.HEAD][1]).toBeGreaterThan(end.pos[J.PELVIS][1] + 0.4);
  });

  it('puts the right hand down on a hard landing, a weapon in it or not (it is put away)', () => {
    expect(land(MODE.HARD, HARD_TICKS).lands.at(-20)?.side).toBe(1);
    const { lands, down } = land(MODE.HARD, HARD_TICKS, { ammo: 5 });
    expect(lands[down].side).toBe(1);
  });

  it('squats on a hard landing, the head up and one hand flat on the floor', () => {
    for (const [ammo, hand] of [
      [-1, J.HAND_R],
      [5, J.HAND_R],
    ]) {
      const { frames, down } = land(MODE.HARD, HARD_TICKS, { ammo });
      // The deepest of it, 0.1 s to 0.25 s in.
      for (const f of frames.slice(down + 6, down + 15)) {
        expect(f.pos[J.HEAD][1] - f.at[1]).toBeGreaterThan(0.7);
        expect(f.pos[J.PELVIS][1] - f.at[1]).toBeLessThan(0.55);
        // The wrist over the floor by the palm's thickness, the fingers along it.
        expect(f.pos[hand][1] - f.at[1]).toBeGreaterThan(0.02);
        expect(f.pos[hand][1] - f.at[1]).toBeLessThan(0.1);
        const fingers = turn(f.rot[hand], [0, -1, 0]);
        expect(Math.abs(fingers[1])).toBeLessThan(0.2);
      }
    }
  });
});

describe('the landing of a big drop, in first person', () => {
  it('folds only the legs of the own body, its head kept up', () => {
    const { frames, down } = land(MODE.ROLL, ROLL_TICKS, { own: true });
    for (const f of frames.slice(down)) {
      expect(f.pos[J.HEAD][1]).toBeGreaterThan(f.pos[J.PELVIS][1]);
    }
  });

  it('hides the body upside down, the hands and the gun at rest out of a landing', () => {
    const { lands, down } = land(MODE.ROLL, ROLL_TICKS, { own: true });
    expect(unseen(lands[down])).toBe(false);
    expect(lands.some(unseen)).toBe(true);
    expect(unseen(lands.at(-1) as Land)).toBe(false);
    const none = lands[down - 1];
    expect(landHand(none, 1, 0)[4]).toBe(0);
    expect(landHand(none, -1, 0)[4]).toBe(0);
    expect(landGun(none, [1, 1, 1])).toEqual([0, 0, 0]);
    // Both hands plant in a roll; the right as the weapon in it is put away, not before.
    const plant = lands[down + 6];
    expect(landHand(plant, 1, 0)[4]).toBeGreaterThan(0.5);
    expect(landHand(plant, -1, 1)[4]).toBeGreaterThan(0.5);
    expect(landHand(plant, 1, 1)[4]).toBe(0);
    expect(landHand(plant, 1, 0.5)[4]).toBeCloseTo(landHand(plant, 1, 0)[4] / 2);
    // Flat on the floor at the plant, not on the way up out of the roll.
    expect(landHand(plant, 1, 0)[5]).toBeGreaterThan(0.5);
    expect(landHand(lands[down + 32], 1, 0)[5]).toBeLessThan(0.1);
  });
});
