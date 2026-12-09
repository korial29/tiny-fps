import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants/core';
import { XENO_HP } from '../constants/health';
import { ROOFTOPS } from '../map';
import { STILL, heightOf } from '../physics';
import { launch } from '../plasma';
import { Room } from '../room';
import { LIMB, MODE } from '../types';
import type { Conn, PlayerState } from '../types';
import { HUMANS, SURVIVAL_XENO_HP, WAVE_BREAK, XENOS } from '.';
import { HIPS, SHOULDERS, burstOf, headHit } from './limbs';

/** A xenomorph standing at the origin, facing -z: its right is +x. */
const xeno = { ...STILL, x: 0, y: 0, z: 0, yaw: 0, mode: MODE.GROUND } as PlayerState;
const H = heightOf(xeno);

describe('survival: the limb a shot bursts', () => {
  it('is the head over the shoulders, an arm at the chest, a leg under the hips', () => {
    expect(burstOf(xeno, 0, H * SHOULDERS, -0.3)).toBe(LIMB.HEAD);
    expect(burstOf(xeno, 0.2, H * (SHOULDERS - 0.01), -0.3)).toBe(LIMB.ARM_R);
    expect(burstOf(xeno, -0.2, H * HIPS, -0.3)).toBe(LIMB.ARM_L);
    expect(burstOf(xeno, 0.2, H * (HIPS - 0.01), -0.3)).toBe(LIMB.LEG_R);
    expect(burstOf(xeno, -0.2, 0.1, -0.3)).toBe(LIMB.LEG_L);
  });

  it('is the head band of a headshot too: from SHOULDERS up (headHit())', () => {
    expect(headHit(xeno, H * SHOULDERS)).toBe(true);
    expect(headHit(xeno, H * (SHOULDERS - 0.01))).toBe(false);
    expect(headHit(xeno, H)).toBe(true);
    // Relative to his feet: one standing 3 m up.
    expect(headHit({ ...xeno, y: 3 }, 3 + H * (SHOULDERS - 0.01))).toBe(false);
    expect(headHit({ ...xeno, y: 3 }, 3 + H * 0.9)).toBe(true);
  });

  it('takes the sides as the victim’s own, whichever way he faces', () => {
    // Facing +z (yaw pi), his right is -x.
    const back = { ...xeno, yaw: Math.PI };
    expect(burstOf(back, -0.2, 1, 0.3)).toBe(LIMB.ARM_R);
    expect(burstOf(back, 0.2, 0.3, 0.3)).toBe(LIMB.LEG_L);
  });
});

/** A survival room on ROOFTOPS with one human, past the first wave's wait. */
const survival = () => {
  const r = new Room({ mode: 'survival', bots: 8, botSkill: 2 }, ROOFTOPS);
  const c: Conn = { send: () => {} };
  r.connect(c);
  r.receive(c, JSON.stringify({ t: 'join', name: 'p' }));
  for (let k = 0; k < (WAVE_BREAK + 1) * TICK_HZ; k++) {
    r.tick();
  }
  const [h] = r.players().filter(p => p.info.team === HUMANS);
  const xs = r.players().filter(p => p.info.team === XENOS && !p.state.down);
  return { r, h, xs };
};

describe('survival: the xenomorphs', () => {
  it('come in with SURVIVAL_XENO_HP health, under the class’s', () => {
    const { r, xs } = survival();
    expect(SURVIVAL_XENO_HP).toBeLessThan(XENO_HP);
    expect(xs.length).toBeGreaterThan(0);
    for (const x of xs) {
      expect(r.kit(x).hp).toBe(SURVIVAL_XENO_HP);
      expect(x.state.hp).toBeLessThanOrEqual(SURVIVAL_XENO_HP);
    }
  });

  it.each([
    ['head', 0, 1.7, LIMB.HEAD],
    ['right arm', 0.2, 1.1, LIMB.ARM_R],
    ['left leg', -0.2, 0.4, LIMB.LEG_L],
  ])('lose the %s a killing shot hits', (_, dx, y, limb) => {
    const { r, h, xs } = survival();
    const [x] = xs;
    // Every other one out of the way, this one 3 m in front of the human, facing him, at 1 hp.
    xs.slice(1).forEach(o => Object.assign(o.state, { x: o.state.x + 500 }));
    const [hx, hy, hz] = [h.state.x, h.state.y, h.state.z];
    Object.assign(x.state, { x: hx, y: hy, z: hz - 3, yaw: 0, vx: 0, vy: 0, vz: 0 });
    Object.assign(x.state, { mode: MODE.GROUND, hp: 1, armor: 0 });
    const b = { ...launch(h.state, HUMANS), x: hx + dx, y: hy + y, z: hz, dx: 0, dy: 0, dz: -1 };
    r.fly(b, 5);
    expect(x.state.down).toBeGreaterThan(0);
    expect(x.state.lost).toBe(limb);
  });
});
