import { describe, expect, it } from 'vitest';
import {
  BUMP_COOLDOWN,
  BUMP_SPEED,
  DASH_COOLDOWN,
  DASH_TICKS,
  STUMBLE_KNOCK,
  STUMBLE_TICKS,
} from './constants/movement';
import { SNAP_EVERY } from './constants/core';
import { STILL } from './physics';
import { bumpable, ramming } from './tackle';
import { FLAG, KEY, MODE, TEAM } from './types';
import type { PlayerState } from './types';
import { match, until } from '../../test/tackle';
import type { Peer } from '../../test/tackle';

const { FORWARD, DASH, CROUCH, FIRE, BLADE, RELOAD } = KEY;

/** Bob (blue) armed: a gun with 30 shots, 5 in the battery, and the katana carried. */
const ARMED: Partial<PlayerState> = { ammo: 30, mag: 5, blade: true };

/** Cy (red) dashes into Bob, 2 m east of him, until Bob stumbles; returns the match. */
const bumped = (keys = FORWARD | DASH, cy: Partial<PlayerState> = {}) => {
  const m = match();
  m.put(m.cy, 0, 0, cy);
  m.put(m.bob, cy.mode === MODE.SLIDE ? 1.8 : 2, 0, ARMED);
  m.ticks(SNAP_EVERY);
  expect(
    until(
      () => m.state(m.bob).stun > 0,
      () => m.send(m.cy, keys),
    ),
  ).toBe(true);
  return m;
};

/** `n` inputs of `c` with `keys`, a tick after each. */
const hold = (m: ReturnType<typeof match>, c: Peer, keys: number, n: number) => {
  for (let k = 0; k < n; k++) {
    m.send(c, keys);
    m.ticks(1);
  }
};

describe('the bump (2026-12-11, the user)', () => {
  it('staggers an enemy with no flag hit by a dash, thrown the way of the dash, and brakes the charger', () => {
    const m = bumped();
    const [bob, cy] = [m.state(m.bob), m.state(m.cy)];
    expect(bob).toMatchObject({ stun: STUMBLE_TICKS, bump: true, vx: Math.fround(STUMBLE_KNOCK) });
    expect(bob.vz).toBeCloseTo(0, 5);
    expect(m.flag(TEAM.RED).state).toBe(FLAG.HOME);
    // The charger: his burst is over, his speed down to BUMP_SPEED, his next bump BUMP_COOLDOWN away.
    expect(cy.dash).toBeLessThanOrEqual(DASH_COOLDOWN - DASH_TICKS);
    expect(Math.hypot(cy.vx, cy.vz)).toBeLessThanOrEqual(BUMP_SPEED + 1e-5);
    expect(Math.hypot(cy.vx, cy.vz)).toBeGreaterThan(BUMP_SPEED - 1e-3);
    expect(cy.ram).toBe(BUMP_COOLDOWN);
    // The snapshot tells it: the stumble, the bump and who bumped him, Bob's speed his way.
    m.ticks(SNAP_EVERY);
    expect(m.snap(m.cy).players.find(p => p.id === 1)).toMatchObject({
      bump: true,
      by: 2,
    });
    expect(m.snap(m.cy).players.find(p => p.id === 1)!.stun).toBeGreaterThan(0);
  });

  it('staggers him from a slide too', () => {
    const m = bumped(FORWARD | CROUCH, { mode: MODE.SLIDE, t: 5, vx: 8 });
    expect(m.state(m.bob).bump).toBe(true);
    // Braked under SLIDE_END_SPEED: the slide is over.
    m.send(m.cy, FORWARD | CROUCH);
    expect(m.state(m.cy).mode).not.toBe(MODE.SLIDE);
  });

  it('stops his hands while it runs, and gives them back after', () => {
    const m = bumped();
    const bob = m.state(m.bob);
    const shots = bob.shots;
    // FIRE held: no charge, no shot. The katana's key: no switch. RELOAD: no swap.
    hold(m, m.bob, FIRE, 10);
    expect([bob.charge, bob.shots]).toEqual([0, shots]);
    hold(m, m.bob, BLADE | FIRE, 5);
    expect([bob.wield, bob.swing]).toEqual([false, 0]);
    hold(m, m.bob, RELOAD, 5);
    expect(bob.reload).toBe(0);
    // To the end of the stumble, the hands still stopped.
    hold(m, m.bob, FIRE, STUMBLE_TICKS);
    expect(bob).toMatchObject({ stun: 0, bump: false });
    // Then FIRE held fires at once and charges, and let go it sends the charged shot (a second
    // one); the katana comes to hand and swings, a reload starts.
    expect(bob.shots).toBe((shots + 1) & 255);
    hold(m, m.bob, FIRE, 3);
    expect(bob.charge).toBeGreaterThan(0);
    hold(m, m.bob, 0, 1);
    expect(bob.shots).toBe((shots + 2) & 255);
    hold(m, m.bob, BLADE | FIRE, 2);
    expect(bob.wield).toBe(true);
    expect(bob.swing).toBeGreaterThan(0);
  });

  it('drops a charge under way', () => {
    const m = match();
    m.put(m.cy, 0);
    m.put(m.bob, 2, 0, ARMED);
    m.ticks(SNAP_EVERY);
    hold(m, m.bob, FIRE, 5);
    expect(m.state(m.bob).charge).toBeGreaterThan(0);
    // The press fired its shot; the charge under way is what the bump drops.
    const shots = m.state(m.bob).shots;
    expect(
      until(
        () => m.state(m.bob).stun > 0,
        () => {
          m.send(m.bob, FIRE);
          m.send(m.cy, FORWARD | DASH);
        },
      ),
    ).toBe(true);
    m.send(m.bob, 0);
    // Let go while it runs: the charge is gone, nothing more fires.
    expect(m.state(m.bob).charge).toBe(0);
    expect(m.state(m.bob).shots).toBe(shots);
  });

  it('leaves a carrier to the tackle, and a teammate alone', () => {
    const m = match();
    m.put(m.cy, 0);
    m.put(m.ann, 2);
    m.ticks(SNAP_EVERY);
    for (let k = 0; k < 10; k++) {
      m.send(m.cy, FORWARD | DASH);
    }
    expect(m.state(m.ann)).toMatchObject({ stun: 0 });
    expect(m.state(m.cy).ram).toBeFalsy();
    // A carrier: the tackle, as before (tackle.test.ts), no bump.
    const n = match();
    n.put(n.cy, 0);
    n.put(n.bob, 2);
    n.carry(n.bob);
    n.ticks(SNAP_EVERY);
    expect(
      until(
        () => n.flag(TEAM.RED).state === FLAG.DROPPED,
        () => n.send(n.cy, FORWARD | DASH),
      ),
    ).toBe(true);
    expect(n.state(n.bob).bump).toBeFalsy();
    expect(n.state(n.cy).ram).toBeFalsy();
  });

  it('does not bump again before BUMP_COOLDOWN', () => {
    const m = bumped();
    // A slide straight into Dee, while the count runs: nothing.
    m.put(m.cy, 10, 0, { mode: MODE.SLIDE, t: 5, vx: 8, ram: BUMP_COOLDOWN - 20 });
    m.put(m.dee, 11.8);
    // Inputs bank up again (INPUT_BURST), and the history has Dee where he stands.
    m.ticks(10);
    for (let k = 0; k < 10; k++) {
      m.send(m.cy, FORWARD | CROUCH);
    }
    // Into him (soft collision), the count still running: no bump.
    expect(m.state(m.cy).x).toBeGreaterThan(11);
    expect(m.state(m.cy).ram).toBeGreaterThan(0);
    expect(m.state(m.dee).stun).toBe(0);
    // With the count run out, the same slide bumps him.
    m.put(m.cy, 10, 0, { mode: MODE.SLIDE, t: 5, vx: 8, ram: 0 });
    m.put(m.dee, 11.8);
    // Inputs bank up again (INPUT_BURST), and the history has Dee where he stands.
    m.ticks(10);
    expect(
      until(
        () => m.state(m.dee).stun > 0,
        () => m.send(m.cy, FORWARD | CROUCH),
      ),
    ).toBe(true);
    expect(m.state(m.dee).bump).toBe(true);
  });

  it('counts the cooldown down once a step', () => {
    const m = bumped();
    hold(m, m.cy, 0, 10);
    expect(m.state(m.cy).ram).toBe(BUMP_COOLDOWN - 10);
  });

  it('spares a player down, locked, seated or already stumbling, and a charger in any of these', () => {
    const p = { ...STILL, id: 0, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0 } as PlayerState;
    expect(bumpable(p)).toBe(true);
    expect(bumpable({ ...p, down: 5 })).toBe(false);
    expect(bumpable({ ...p, lock: 5 })).toBe(false);
    expect(bumpable({ ...p, mode: MODE.RIDE })).toBe(false);
    expect(bumpable({ ...p, stun: 3 })).toBe(false);
    expect(bumpable({ ...p, laden: true })).toBe(false);
    const dashing = { ...p, dash: DASH_COOLDOWN };
    expect(ramming(dashing)).toBe(true);
    expect(ramming({ ...dashing, ram: 1 })).toBe(false);
    expect(ramming({ ...dashing, down: 5 })).toBe(false);
    expect(ramming({ ...dashing, lock: 5 })).toBe(false);
    expect(ramming({ ...dashing, mode: MODE.RIDE })).toBe(false);
  });
});
