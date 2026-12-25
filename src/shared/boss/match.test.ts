// The Dictator's state machine (boss/match.ts), no room: his bars, his posture and his knee, the
// stun of an empty bar, the execution or the rise alone, who may take him, and his last bar.
import { describe, expect, it } from 'vitest';
import { barOf } from '.';
import {
  BROKEN,
  BROKEN_FIRST,
  BROKEN_LAST,
  FLUNG,
  EXECUTED,
  HOVER,
  KNEEL,
  KNEEL_GAP,
  KNEEL_HURT,
  POSTURE,
  POSTURE_BOT,
  POSTURE_CALM,
  POSTURE_DRAIN,
  RISE,
  RISE_FAR,
  SPARE,
} from './acts';
import { ACT, BARS, PHASE } from './data';
import { Throne } from './match';

/** A fight at the start of `phase`, his bar whole. */
const at = (phase: number): Throne => {
  const t = new Throne(1);
  t.phase = phase;
  t.hp = barOf(phase);
  t.resume();
  return t;
};
const run = (t: Throne, n: number, held = false) => {
  for (let k = 0; k < n; k++) {
    t.tick(held);
  }
};

describe('the Dictator’s posture', () => {
  it('counts a person’s damage whole and a bot’s in part, and breaks into a knee', () => {
    const t = at(PHASE.SABER);
    t.hurt(10, true);
    expect(t.posture).toBe(10);
    t.hurt(10);
    expect(t.posture).toBeCloseTo(10 + 10 * POSTURE_BOT);
    t.hurt(POSTURE, true);
    expect([t.act, t.t, t.kneels]).toEqual([ACT.KNEEL, KNEEL, 1]);
  });

  it('drains only once he has been left alone a while', () => {
    const t = at(PHASE.SABER);
    t.hurt(10, true);
    run(t, POSTURE_CALM);
    expect(t.posture).toBe(10);
    run(t, 4);
    expect(t.posture).toBeCloseTo(10 - 4 * POSTURE_DRAIN);
  });

  it('takes more damage on his knee, then stays up KNEEL_GAP whatever he takes', () => {
    const t = at(PHASE.SABER);
    t.kneel();
    // 1.5 a point: the halves add up.
    t.hurt(1, true);
    t.hurt(1, true);
    expect(t.hp).toBe(BARS[PHASE.SABER] - 2 * KNEEL_HURT);
    run(t, KNEEL);
    expect(t.act).toBe(ACT.FIGHT);
    t.hurt(2 * POSTURE, true);
    expect(t.act).toBe(ACT.FIGHT);
    run(t, KNEEL_GAP);
    t.hurt(POSTURE, true);
    expect(t.act).toBe(ACT.KNEEL);
  });

  it('goes back up to his flight from a knee in the storm', () => {
    const t = at(PHASE.STORM);
    t.kneel();
    t.air = false;
    run(t, KNEEL);
    expect([t.act, t.t, t.air]).toEqual([ACT.HOVER, HOVER, true]);
  });
});

describe('an empty bar', () => {
  it('stuns him, untouchable, his phase kept; executed, he rises in the next at 85 %', () => {
    const t = at(PHASE.SABER);
    t.hurt(9999);
    expect([t.act, t.t, t.hp, t.phase]).toEqual([ACT.BROKEN, BROKEN, 0, PHASE.SABER]);
    t.hurt(50, true);
    expect([t.act, t.hp]).toEqual([ACT.BROKEN, 0]);
    expect(t.execute()).toBe(false);
    expect([t.phase, t.act, t.t]).toEqual([PHASE.STORM, ACT.RISE, RISE]);
    expect(t.hp).toBe(Math.round(BARS[PHASE.STORM] * EXECUTED));
    t.hurt(50, true);
    expect(t.hp).toBe(Math.round(BARS[PHASE.STORM] * EXECUTED));
    run(t, RISE);
    expect(t.act).toBe(ACT.HOVER);
    // One that ends once he is up skips no phase.
    expect(t.execute()).toBe(false);
    expect([t.phase, t.executions]).toEqual([PHASE.STORM, 1]);
  });

  it('left alone, he rises with the next bar whole; an execution stops his clock', () => {
    const t = at(PHASE.STORM);
    t.hurt(9999);
    run(t, BROKEN - 1);
    run(t, 300, true);
    expect(t.act).toBe(ACT.BROKEN);
    run(t, 1);
    expect([t.phase, t.act, t.t]).toEqual([PHASE.BUNKER, ACT.RISE, RISE_FAR]);
    expect(t.hp).toBe(BARS[PHASE.BUNKER]);
    expect(t.executions).toBe(0);
  });

  it('is a person’s first, a bot’s after BROKEN_FIRST or with no person up', () => {
    const t = at(PHASE.SABER);
    expect(t.takeable(false, true)).toBe(false);
    t.hurt(9999);
    expect(t.takeable(false, true)).toBe(true);
    expect(t.takeable(true, true)).toBe(false);
    expect(t.takeable(true, false)).toBe(true);
    run(t, BROKEN_FIRST);
    expect(t.takeable(true, true)).toBe(true);
  });

  it('on the last one is the person’s alone and his death, or he dies of it', () => {
    const t = at(PHASE.BUNKER);
    t.hurt(9999);
    expect(t.t).toBe(BROKEN_LAST + FLUNG);
    // Still flying out of his bunker: nobody takes him, nothing hurts him.
    expect([t.takeable(false, true), t.untouchable()]).toEqual([false, true]);
    run(t, FLUNG);
    run(t, BROKEN_LAST - 1);
    expect(t.takeable(true, false)).toBe(false);
    expect(t.takeable(false, true)).toBe(true);
    expect(t.slain()).toBe(false);
    const other = at(PHASE.BUNKER);
    other.hurt(9999);
    expect(other.execute()).toBe(true);
    expect(other.slain()).toBe(true);
    run(t, 1);
    expect(t.slain()).toBe(true);
  });
});

it.each([PHASE.SABER, PHASE.STORM, PHASE.BUNKER])(
  'lands no two blows on one red within SPARE, phase %i',
  phase => {
    const t = at(phase);
    expect(t.lands(3)).toBe(true);
    run(t, SPARE - 1);
    expect(t.lands(3)).toBe(false);
    expect(t.lands(4)).toBe(true);
    run(t, 1);
    expect(t.lands(3)).toBe(true);
  },
);
