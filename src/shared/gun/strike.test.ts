import { describe, expect, it } from 'vitest';
import { FORWARD, JUMP, FIRE, racked, hit, go, tap, taps, armed } from '../../../test/gun';
import { EAST, at, yard } from '../../../test/yard';
import {
  AMMO_MAX,
  CHARGE_MAX,
  CHARGE_TAP,
  CHARGE_TICKS,
  GUN_COOLDOWN,
  GUN_TAP,
  GUN_MAG,
  GUN_RELOAD,
  HEAT_COOL,
  HEAT_LOCK,
  HEAT_MAX,
  RAIL_CAP,
  RAIL_MAX,
  RAIL_SPEND,
  RAIL_RELOAD,
  PLASMA_HP,
} from '../constants/guns';
import { HP_MAX } from '../constants/health';
import { STRIKE, powerOf, step } from '../gun';
import { onWire } from '../protocol/input';
import { KEY, MODE } from '../types';

it('can punch with weapons in reserve and re-equip the katana afterward', () => {
  const p = Object.assign(at(-10, 0).p, { blade: true, wield: true, ammo: 12, mag: 6 });
  expect(hit(p, KEY.FISTS | FIRE)).toBe(STRIKE.NONE);
  expect(p).toMatchObject({ fists: true, blade: true, wield: false, ammo: 12 });
  let strikes = 0;
  for (let i = 0; i < 20; i++) {
    strikes += +(hit(p, KEY.FISTS) === STRIKE.CUT);
  }
  expect(strikes).toBe(1);
  hit(p, KEY.BLADE);
  expect(p).toMatchObject({ fists: false, wield: true, ammo: 12 });
});

describe('the trigger', () => {
  it('fires a tap on its press, one ammo, and the next tap at once: a shot for every click', () => {
    const p = armed();
    // Pressed: the shot at once (the user, 2026-12-12), and a charge begins. Let go: nothing more.
    expect(go(p, FIRE)).toBe(true);
    expect([p.ammo, p.shots, p.power, p.charge, p.cool]).toEqual([AMMO_MAX - 1, 1, 1, 1, GUN_TAP]);
    expect(go(p, 0)).toBe(false);
    expect([p.shots, p.charge]).toEqual([1, 0]);
    // A slow click, let go before the charge is worth two shots, is one shot too.
    const slow = armed();
    for (let k = 0; k < 22; k++) {
      go(slow, FIRE);
    }
    expect([powerOf(slow.charge!), go(slow, 0), slow.shots]).toEqual([1, false, 1]);
    // Tapping on, every other step, the fastest there is: every press fires (the user, 2026-12-12).
    const p2 = armed();
    expect(taps(p2, 20)).toEqual([0, 2, 4, 6, 8, 10, 12, 14, 16, 18]);
    expect([p2.ammo, p2.shots]).toEqual([AMMO_MAX - 10, 10]);
  });

  it('cools after a charged shot, not after a plain one', () => {
    const p = armed();
    for (let k = 0; k < CHARGE_TICKS; k++) {
      go(p, FIRE);
    }
    expect(go(p, 0)).toBe(true);
    expect([p.power, p.cool]).toEqual([CHARGE_MAX, GUN_COOLDOWN]);
  });

  it('charges while FIRE is held, holds the charge at the top, and fires it once when let go', () => {
    const p = armed();
    for (let k = 1; k <= CHARGE_TICKS + 30; k++) {
      // The press fires a plain shot, the hold nothing.
      expect(go(p, FIRE), `step ${k}`).toBe(k === 1);
      expect(p.charge).toBe(Math.min(k, CHARGE_TICKS));
    }
    expect([p.ammo, p.shots]).toEqual([AMMO_MAX - 1, 1]);
    // Let go: one ball of the full strength, CHARGE_MAX shots spent.
    expect(go(p, 0)).toBe(true);
    expect([p.power, p.ammo, p.shots, p.charge]).toEqual([
      CHARGE_MAX,
      AMMO_MAX - 1 - CHARGE_MAX,
      2,
      0,
    ]);
    // Since HP_MAX went to 8 (the user, 2026-11-14) a full charge no longer put a fresh foe down;
    // at PLASMA_HP a shot (the user, 2026-12-10) it does again.
    expect(CHARGE_MAX).toBeLessThan(HP_MAX);
    expect(CHARGE_MAX * PLASMA_HP).toBeGreaterThanOrEqual(HP_MAX);
  });

  it('grows the strength with the charge: 1 under CHARGE_TAP, CHARGE_MAX at CHARGE_TICKS, never back', () => {
    expect([0, 1, CHARGE_TAP - 1].map(powerOf)).toEqual([1, 1, 1]);
    expect(powerOf(CHARGE_TICKS)).toBe(CHARGE_MAX);
    const all = Array.from({ length: CHARGE_TICKS + 1 }, (_, k) => powerOf(k));
    all.forEach((v, k) => k && expect(v).toBeGreaterThanOrEqual(all[k - 1]));
    expect(new Set(all)).toEqual(new Set([1, 2, 3, 4, 5]));
    // Held half way: a middling ball.
    const p = armed();
    for (let k = 0; k < 35; k++) {
      go(p, FIRE);
    }
    go(p, 0);
    expect([p.power, p.ammo]).toEqual([powerOf(35), AMMO_MAX - 1 - powerOf(35)]);
    expect(p.power).toBe(3);
  });

  it('spends no more than the shots left: a full charge with 2 left after the press is a ball of 2', () => {
    const p = armed(0, 0, { ammo: 3 });
    for (let k = 0; k < CHARGE_TICKS; k++) {
      go(p, FIRE);
    }
    expect(go(p, 0)).toBe(true);
    expect([p.power, p.ammo]).toEqual([2, 0]);
  });

  it('drops the charge when the katana comes to hand, or the match ends', () => {
    const p = armed(0, 0, { blade: true });
    for (let k = 0; k < 30; k++) {
      go(p, FIRE);
    }
    expect(p.charge).toBe(30);
    go(p, KEY.BLADE);
    expect(p.charge).toBe(0);
    go(p, 0);
    expect(p.shots).toBe(1);
    const q = armed();
    for (let k = 0; k < 30; k++) {
      go(q, FIRE);
    }
    step(q, onWire({ keys: 0, yaw: EAST, pitch: 0, seq: 0 }), yard, 0, false);
    expect([q.charge, q.shots]).toEqual([0, 1]);
  });

  it('does not fire without the key, without the gun, or with an empty one', () => {
    const p = armed();
    for (let k = 0; k < 20; k++) {
      expect(go(p, FORWARD)).toBe(false);
    }
    expect([p.shots, p.ammo]).toEqual([0, AMMO_MAX]);
    for (const ammo of [-1, 0]) {
      const q = armed(0, 0, { ammo });
      for (let k = 0; k < 20; k++) {
        expect(go(q, FIRE)).toBe(false);
      }
      expect([q.shots, q.ammo]).toEqual([0, ammo]);
    }
  });

  it('empties the gun and stops at 0', () => {
    const p = armed(0, 0, { ammo: 3 });
    expect(taps(p, 100)).toHaveLength(3);
    expect([p.ammo, p.shots]).toEqual([0, 3]);
  });

  it('wraps the shot counter at 256', () => {
    const p = armed(0, 0, { shots: 255 });
    tap(p);
    expect(p.shots).toBe(0);
  });

  it('fires on the move: running, in the air, wall-running, sliding and crouching', () => {
    for (const mode of [MODE.GROUND, MODE.AIR, MODE.WALLRUN, MODE.SLIDE, MODE.CROUCH]) {
      const p = armed(0, 0, { mode });
      expect(tap(p, FORWARD), `mode ${mode}`).toBe(true);
    }
    const p = armed();
    hit(p, FORWARD | JUMP | FIRE);
    go(p, FORWARD);
    expect(p.mode).toBe(MODE.AIR);
    expect(p.shots).toBe(1);
  });

  it('does not fire while hanging from a ledge or climbing it, and does before and after', () => {
    const p = armed(8.5, 0);
    go(p, FORWARD | JUMP | FIRE);
    const modes = new Set<number>();
    let busy = 0;
    let last = 0;
    for (let k = 0; k < 90; k++) {
      const before = p.shots;
      // A click every 8 steps: the battery outlasts the climb.
      go(p, FORWARD | (k % 8 ? 0 : FIRE));
      modes.add(p.mode);
      if (p.mode === MODE.HANG || p.mode === MODE.CLIMB) {
        busy++;
        last = p.shots;
        expect(p.shots, `step ${k}`).toBe(before);
      }
    }
    expect(modes.has(MODE.HANG) && modes.has(MODE.CLIMB)).toBe(true);
    expect(busy).toBeGreaterThan(5);
    // Fired in the air before the grab, and again once up.
    expect(last).toBeGreaterThan(0);
    expect(p.shots).toBeGreaterThan(last);
  });

  it('does not fire when the match is over', () => {
    const p = armed();
    expect(step(p, onWire({ keys: FIRE, yaw: EAST, pitch: 0, seq: 0 }), yard, 0, false)).toBe(
      STRIKE.NONE,
    );
    expect(p.shots).toBe(0);
  });
});

describe('the magazines', () => {
  const { RELOAD, RAIL } = KEY;

  it('fires a battery of GUN_MAG shots, swaps it by itself, then fires again once it is in', () => {
    const p = armed();
    expect(p.mag).toBe(GUN_MAG);
    let fired = 0;
    for (let k = 0; k < 4 * GUN_MAG * GUN_COOLDOWN && p.mag; k++) {
      fired += +tap(p);
    }
    expect(fired).toBe(GUN_MAG);
    expect([p.mag, p.ammo]).toEqual([0, AMMO_MAX - GUN_MAG]);
    // Empty: the next step starts the swap, and no shot goes through its GUN_RELOAD ticks.
    let dry = 0;
    while (!go(p, dry % 2 ? 0 : FIRE)) {
      dry++;
    }
    expect(dry).toBeGreaterThanOrEqual(GUN_RELOAD);
    expect(dry).toBeLessThanOrEqual(GUN_RELOAD + 2);
    expect([p.mag, p.ammo]).toEqual([GUN_MAG - 1, AMMO_MAX - GUN_MAG - 1]);
    expect(p.reload).toBe(0);
  });

  it('takes GUN_RELOAD ticks, and loads what is left when it is less than a battery', () => {
    const p = armed(0, 0, { ammo: 4, mag: 0 });
    go(p, 0);
    expect(p.reload).toBe(GUN_RELOAD);
    for (let k = 1; k < GUN_RELOAD; k++) {
      go(p, 0);
    }
    expect([p.reload, p.mag]).toEqual([1, 0]);
    go(p, 0);
    expect([p.reload, p.mag, p.ammo]).toEqual([0, 4, 4]);
  });

  it('swaps on KEY.RELOAD with room in the battery, not when it is full or nothing more is carried', () => {
    const p = armed();
    go(p, RELOAD);
    expect(p.reload).toBe(0);
    tap(p);
    go(p, RELOAD);
    expect(p.reload).toBe(GUN_RELOAD);
    const q = armed(0, 0, { ammo: 5, mag: 5 });
    go(q, RELOAD);
    expect(q.reload).toBe(0);
  });

  it('drops the charge for a swap, and a switch of weapon drops the swap', () => {
    const p = armed(0, 0, { blade: true });
    tap(p);
    for (let k = 0; k < 20; k++) {
      go(p, FIRE);
    }
    expect(p.charge).toBeGreaterThan(0);
    go(p, FIRE | RELOAD);
    expect([p.charge, p.reload]).toEqual([0, GUN_RELOAD]);
    const left = p.mag;
    expect(go(p, 0)).toBe(false);
    go(p, KEY.BLADE);
    expect([p.wield, p.reload, p.mag]).toEqual([true, 0, left]);
  });

  it('throws the bolt from a capsule of RAIL_CAP ticks, then swaps it in RAIL_RELOAD with the bolt out', () => {
    const p = Object.assign(at(0, 0, EAST).p, { rail: RAIL_MAX, cap: RAIL_CAP });
    let zaps = 0;
    // A tick spent on the first of each RAIL_SPEND steps of the bolt: the last one has a step.
    for (let k = 0; k < RAIL_CAP * RAIL_SPEND; k++) {
      // Kept cool: the capsule, not the heat, is under test.
      p.heat = 0;
      zaps += +(hit(p, RAIL | FIRE) === STRIKE.RAIL);
      expect(p.cap).toBe(RAIL_CAP - Math.ceil((k + 1) / RAIL_SPEND));
    }
    for (let k = 0; k < 10; k++) {
      zaps += +(hit(p, RAIL | FIRE) === STRIKE.RAIL);
    }
    expect(zaps).toBe((RAIL_CAP - 1) * RAIL_SPEND + 1);
    expect([p.cap, p.rail]).toEqual([0, RAIL_MAX - RAIL_CAP]);
    // The swap began on the step after the last tick: RAIL_RELOAD steps without the bolt in all.
    expect(p.reload).toBe(RAIL_RELOAD - 10);
    while (p.reload! > 1) {
      expect(hit(p, RAIL | FIRE)).toBe(STRIKE.NONE);
    }
    expect(hit(p, RAIL | FIRE)).toBe(STRIKE.RAIL);
    // The new capsule takes what is left of the load when that is less than a full one.
    expect([p.reload, p.cap]).toEqual([0, Math.min(RAIL_CAP, RAIL_MAX - RAIL_CAP) - 1]);
  });

  it('overheats after HEAT_MAX steps of fire, cannot fire for 2 s, and cools when let go', () => {
    const p = Object.assign(at(0, 0, EAST).p, { rail: RAIL_MAX, cap: RAIL_CAP });
    for (let k = 0; k < HEAT_MAX; k++) {
      expect(hit(p, RAIL | FIRE)).toBe(STRIKE.RAIL);
    }
    expect([p.heat, p.hot]).toEqual([HEAT_MAX, true]);
    // Hot: no bolt while FIRE is held, the heat falling 1 a step until HEAT_LOCK.
    let locked = 0;
    while (hit(p, RAIL | FIRE) !== STRIKE.RAIL) {
      locked++;
    }
    expect(locked).toBe(HEAT_MAX - HEAT_LOCK);
    // Fired a little and let go, it cools HEAT_COOL a step.
    p.heat = 40;
    hit(p, RAIL);
    hit(p, RAIL);
    expect(p.heat).toBe(40 - HEAT_COOL);
    expect(p.hot).toBe(false);
  });

  it('fills the battery at the rack', () => {
    const p = Object.assign(at(5, 0, EAST).p, { ammo: -1 });
    go(p, 0, EAST, 0, racked);
    expect([p.ammo, p.mag]).toEqual([AMMO_MAX, GUN_MAG]);
  });
});
