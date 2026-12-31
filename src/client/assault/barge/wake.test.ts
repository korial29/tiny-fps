// The landing barges heard from the round's clock (the user, 2026-12-22): engines placed at the
// stacks, full on board and fading over the water, spun down as each grounds; one ramp crash a
// wave at each bow, none on joining late, none twice as the clock steps back.
import { describe, expect, it } from 'vitest';
import { RUN, WAVE } from '../../../shared/assault/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { BEACHHEAD } from '../../../shared/beachhead/level';
import type { Vec3 } from '../../mesh';
import { SOUND } from '../../sfx/sounds';
import { HEARD, THROTTLE } from '../../sfx/barge/data';
import { barges } from './motion';
import { createBargeSound, heardAt, throttle } from './wake';

describe('the barges heard', () => {
  it('run the engine full, spin it down and silent on the sand, and rev it again to back off', () => {
    expect(throttle(-3)).toEqual([1, 1]);
    const [v, r] = throttle(THROTTLE.spin / 2);
    expect(v).toBeGreaterThan(0);
    expect(v).toBeLessThan(0.5);
    expect(r).toBeLessThan(1);
    expect(throttle(THROTTLE.spin + 0.1)[0]).toBe(0);
    expect(throttle(THROTTLE.start + THROTTLE.rev / 2)[0]).toBeCloseTo(0.5);
    expect(throttle(THROTTLE.start + THROTTLE.rev + 1)).toEqual([1, 1]);
  });

  it('is full on board, 6 dB less a doubling past it, and gone past HEARD.far', () => {
    expect(heardAt(3)).toBe(1);
    expect(heardAt(2 * HEARD.near)).toBeCloseTo(0.5);
    expect(heardAt(HEARD.far + 1)).toBe(0);
  });

  const def = BEACHHEAD;
  const lanes = def.assault!.barges;
  const run = () => {
    const plays: [number, Vec3 | undefined][] = [];
    const sets: [number, number, Vec3 | undefined][][] = [];
    const sound = createBargeSound(def, {
      bank: () => {},
      play: (id, at) => void plays.push([id, at]),
      loop: () => {
        const mine: [number, number, Vec3 | undefined][] = [];
        sets.push(mine);
        return { set: (v, r, at) => mine.push([v, r, at]) };
      },
    });
    return { plays, sets, sound };
  };

  it('takes every engine down by what the leader’s words ask, and the pitch and the place of none', () => {
    const [full, low] = [run(), run()];
    const eye: Vec3 = [0, 2, 60];
    for (let t = 0; t < 300; t += 5) {
      full.sound.frame(t, eye);
      low.sound.frame(t, eye, undefined, 0.4);
    }
    full.sets.flat().forEach(([v, r, at], i) => {
      const [v1, r1, at1] = low.sets.flat()[i];
      expect(v1).toBeCloseTo(0.4 * v, 9);
      expect([r1, at1]).toEqual([r, at]);
    });
    expect(Math.max(...full.sets.flat().map(([v]) => v))).toBeGreaterThan(0);
  });

  it('crashes each lane’s ramp once a wave at its bow, as it grounds', () => {
    const { plays, sets, sound } = run();
    const eye: Vec3 = [0, 2, 60];
    for (let t = 0; t < (WAVE + RUN + 1) * TICK_HZ; t += 2) {
      sound.frame(t, eye);
      // The clock stepping back a little at the grounding, as a rider's hands over.
      if (t == RUN * TICK_HZ + 4) {
        sound.frame(t - 6, eye);
      }
    }
    const ramps = plays.filter(([id]) => id == SOUND.BARGE_RAMP);
    expect(ramps).toHaveLength(2 * lanes.length);
    const grounded = barges(lanes, RUN * TICK_HZ + 1);
    for (const [, at] of ramps.slice(0, lanes.length)) {
      const near = Math.min(...grounded.map(p => Math.hypot(at![0] - p.at[0], at![2] - p.at[2])));
      expect(near).toBeGreaterThan(3);
      expect(near).toBeLessThan(5);
    }
    // Every engine placed from its first set on: none starts centred.
    expect(sets).toHaveLength(3 * lanes.length);
    expect(sets.every(l => l.every(([, , at]) => at))).toBe(true);
  });

  it('hears no ramp when joining after the grounding, and hushes the engines out of the landing', () => {
    const { plays, sets, sound } = run();
    sound.frame((RUN + 0.3) * TICK_HZ, [0, 2, 60]);
    sound.frame((RUN + 0.4) * TICK_HZ, [0, 2, 60]);
    expect(plays).toHaveLength(0);
    sound.frame(undefined, [0, 2, 60]);
    expect(sets.every(l => l.at(-1)![0] == 0)).toBe(true);
  });

  it('runs a rider’s engine loud and a far beach’s faint', () => {
    const { sets, sound } = run();
    const t = 2 * TICK_HZ;
    const p = barges(lanes, t)[0];
    sound.frame(t, [p.at[0], p.at[1] + 1.6, p.at[2]]);
    expect(sets[0].at(-1)![0]).toBeGreaterThan(0.9);
    sound.frame(t, [p.at[0] + 90, p.at[1] + 1.6, p.at[2]]);
    expect(sets[0].at(-1)![0]).toBeLessThan(0.15);
  });
});
