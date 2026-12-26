import { describe, expect, it } from 'vitest';
import { FIRE, LEFT, sword } from '../../../test/gun';
import { EAST, yard } from '../../../test/yard';
import { CUTS, STEP_IN, STEP_NEAR } from '../constants/blade';
import { PLAYER_H, PLAYER_R } from '../constants/core';
import { step } from '../gun';
import { KITS } from '../kit';
import type { Body } from '../physics';
import { onWire } from '../protocol/input';
import { CUT, KEY } from '../types';

/** How far a cut takes him toward a body `d` metres off, `off` radians from his look (east), from a stand. */
const gone = (d: number, off = 0, over: Partial<Body> = {}, keys = 0, kit = KITS[0]) => {
  const p = sword();
  const [x, z] = [p.x + d * Math.cos(off), p.z + d * Math.sin(off)];
  const at: Body['a'] = [x, p.y, z];
  const bodies: Body[] = [
    { a: at, b: at, r: PLAYER_R, h: PLAYER_H, soft: true, foe: true, ...over },
  ];
  const from = p.x;
  const { strike } = CUTS[CUT.SLASH];
  let reached = 0;
  for (let k = 0; k < 34; k++) {
    step(
      p,
      onWire({ keys: k ? 0 : FIRE | keys, yaw: EAST, pitch: 0, seq: 0 }),
      yard,
      0,
      true,
      bodies,
      kit,
    );
    reached = k === strike ? p.x - from : reached;
  }
  return { all: p.x - from, reached };
};

describe('the step in of a cut (the user, 2026-12-26)', () => {
  it('goes up to a foe just out of reach, STEP_IN at most, and is all but over at the strike', () => {
    const { all, reached } = gone(STEP_NEAR + STEP_IN);
    expect(all).toBeGreaterThan(STEP_IN * 0.8);
    expect(all).toBeLessThan(STEP_IN * 1.1);
    expect(reached).toBeGreaterThan(all * 0.9);
  });

  it('never goes nearer than STEP_NEAR, nor after a foe far off, aside, above or a teammate', () => {
    expect(gone(STEP_NEAR - 0.2).all).toBeCloseTo(0);
    expect(gone(6).all).toBeCloseTo(0);
    expect(gone(2.5, 0.8).all).toBeCloseTo(0);
    expect(gone(2.5, 0, { foe: false }).all).toBeCloseTo(0);
    expect(gone(2.5, 0, { a: [2.5, 3, 0], b: [2.5, 3, 0] }).all).toBeCloseTo(0);
  });

  it('is not the Hunter’s, nor for one who draws back', () => {
    const hunter = KITS.find(k => k.hunter)!;
    expect(gone(2.5, 0, {}, 0, hunter).all).toBeCloseTo(0);
    expect(gone(2.5, 0, {}, KEY.BACK).all).toBeLessThanOrEqual(0);
  });

  it('goes with a cut across too', () => {
    expect(gone(2.5, 0, {}, LEFT).all).toBeGreaterThan(0.4);
  });
});
