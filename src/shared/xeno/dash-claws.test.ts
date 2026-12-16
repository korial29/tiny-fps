import { describe, expect, it } from 'vitest';
import { IDLE } from '../../../test/teams';
import { BLOW, STING, TAILS, TAIL_LEAP, XENO_DASH, XENO_HP, TAIL_FAR } from '../constants/health';
import { DASH_COOLDOWN, DASH_SPEED } from '../constants/movement';
import { HEAVY_MAX, HEAVY_TAP } from '../constants/blade';
import { swingOf } from '../blade';
import { STRIKE, step } from '../gun';
import { ROOFTOPS } from '../map';
import { decodeSnapshot } from '../protocol/decode';
import { encodeSnapshot } from '../protocol/encode';
import { pouncing } from '../tackle';
import { KEY, MODE } from '../types';
import type { PlayerState } from '../types';
import { build } from '../world';
import { MARINE, XENO, at, go, pit } from '../../../test/xeno';

/** One step of the xenomorph's weapons on the open ground. */
const hit = (p: PlayerState, keys: number, yaw = 0) =>
  step(p, { seq: 0, keys, yaw, pitch: 0 }, pit, 0, true, [], XENO);

describe('the dash (the user, 2026-11-16: a man’s, further and three in a row, no charged pounce)', () => {
  /** Metres a dash on the open ground carries the kit, from a stand, until it stops. */
  const reach = (kit = XENO) => {
    const p = at(-20, 0, { z: 50, yaw: 0 });
    go(p, KEY.DASH, 0, 0, kit);
    for (let k = 0; k < DASH_COOLDOWN; k++) {
      go(p, 0, 0, 0, kit);
    }
    return 50 - p.z;
  };

  it('dashes on a press, as a man does, XENO_DASH as fast: further, and nothing charges', () => {
    const p = at(-20, 0, { z: 50, yaw: 0 });
    go(p, KEY.DASH, 0);
    expect([p.mode, p.dash, p.charge ?? 0]).toEqual([MODE.GROUND, DASH_COOLDOWN, 0]);
    expect(-p.vz).toBeCloseTo(DASH_SPEED * XENO_DASH, 3);
    expect(pouncing(p)).toBe(true);
    // Held: no more than the one dash, and no leap when let go.
    for (let k = 0; k < 40; k++) {
      go(p, KEY.DASH, 0);
    }
    go(p, 0, 0);
    expect([p.mode, p.charge ?? 0]).toEqual([MODE.GROUND, 0]);
    expect(reach() - reach(MARINE)).toBeGreaterThan(1);
    // A step of the burst stays under the player's radius: it cannot tunnel through a thin brush.
    expect((DASH_SPEED * XENO_DASH) / 60).toBeLessThan(0.4);
  });

  it('dashes toward the keys held (the double tap of A or D)', () => {
    for (const [keys, side] of [
      [KEY.RIGHT, 1],
      [KEY.LEFT, -1],
    ]) {
      const p = at(-20, 0, { z: 50, yaw: 0 });
      go(p, keys | KEY.DASH, 0);
      expect(p.vx * side).toBeCloseTo(DASH_SPEED * XENO_DASH, 3);
      expect(Math.abs(p.vz)).toBeLessThan(1e-3);
    }
  });

  it('chains three dashes in a row, on the ground and in the air, then waits the cooldown', () => {
    const chain = (y: number) => {
      const p = at(-20, y, { z: 50, yaw: 0, dashes: 3 });
      p.mode = y ? MODE.AIR : MODE.GROUND;
      let dashes = 0;
      for (let k = 0; k < 70; k++) {
        go(p, k % 2 ? 0 : KEY.DASH, 0);
        dashes += +(p.dash === DASH_COOLDOWN);
      }
      return dashes;
    };
    expect(chain(0)).toBe(3);
    expect(chain(20)).toBe(3);
    // The marine dashes once in the air.
    const m = at(-20, 20, { z: 50, yaw: 0, mode: MODE.AIR, ground: false, dashes: 1 });
    let n = 0;
    for (let k = 0; k < 70; k++) {
      go(m, k % 2 ? 0 : KEY.DASH, 0, 0, MARINE);
      n += +(m.dash === DASH_COOLDOWN);
    }
    expect(n).toBe(1);
  });

  it('goes on the wire: the cling and the charge', () => {
    const p = {
      ...at(0.2, 3, { mode: MODE.CLING, wall: 1, charge: 20, hp: XENO_HP }),
      ack: 0,
      by: 0,
    };
    const back = decodeSnapshot(encodeSnapshot({ tick: 1, players: [p], ...IDLE }))!.players[0];
    expect([back.mode, back.wall, back.charge, back.hp]).toEqual([MODE.CLING, 1, 20, XENO_HP]);
    for (const mode of Object.values(MODE)) {
      const q = decodeSnapshot(encodeSnapshot({ tick: 1, players: [{ ...p, mode }], ...IDLE }))!;
      expect(q.players[0].mode).toBe(mode);
    }
  });
});

describe('the claws and the tail', () => {
  it('swipes left then right while FIRE goes on', () => {
    const p = at(-20, 0, { z: 50, yaw: 0 });
    const cuts: number[] = [];
    let strikes = 0;
    for (let k = 0; k < 60; k++) {
      strikes += +(hit(p, KEY.FIRE) === STRIKE.CUT);
      if (cuts.at(-1) !== p.cut) {
        cuts.push(p.cut!);
      }
    }
    expect(cuts.slice(0, 3)).toEqual([BLOW.CLAW_L, BLOW.CLAW_R, BLOW.CLAW_L]);
    expect(strikes).toBeGreaterThanOrEqual(3);
  });

  it('strikes with the tail on the right button as the keys say: a stab, a sweep, a lash', () => {
    for (const [keys, cut] of [
      [KEY.FORWARD, STING.STAB],
      [KEY.LEFT, STING.SWEEP_L],
      [KEY.RIGHT, STING.SWEEP_R],
      [0, STING.LASH],
      [KEY.BACK, STING.LASH],
    ]) {
      const p = at(-20, 0, { z: 50, yaw: 0 });
      hit(p, KEY.BLADE | keys);
      expect([p.cut, p.swing, p.charge]).toEqual([cut, TAILS[cut].ticks - TAILS[cut].hold, 1]);
      // A tap: one quick blow on from its poise, not the wind-up over again (the user, 2026-11-23).
      let n = 1;
      while (hit(p, 0) !== STRIKE.CUT) {
        n++;
      }
      expect(n).toBe(TAILS[cut].strike - TAILS[cut].hold);
      // It strikes once: no second blow before the swing ends.
      while (p.swing) {
        expect(hit(p, 0)).not.toBe(STRIKE.CUT);
      }
    }
  });

  it('lets a charged tail go fast and far: quicker than its tap, TAIL_FAR further', () => {
    const p = at(-20, 0, { z: 50, yaw: 0 });
    const { hold, strike, reach } = TAILS[STING.STAB];
    for (let k = 0; k < HEAVY_TAP + 5; k++) {
      hit(p, KEY.BLADE | KEY.FORWARD);
    }
    hit(p, 0);
    expect(p.heavy).toBe(true);
    expect(swingOf(p, TAILS).strike).toBeLessThan(strike - hold);
    expect(swingOf(p, TAILS).reach).toBe(reach + TAIL_FAR);
  });

  it('never strikes with the tail while it is held, however long: only at the release', () => {
    const p = at(-20, 0, { z: 50, yaw: 0 });
    const { hold, ticks } = TAILS[STING.LASH];
    for (let k = 0; k < 5 * HEAVY_MAX; k++) {
      expect(hit(p, KEY.BLADE)).not.toBe(STRIKE.CUT);
    }
    expect([p.swing, p.charge, p.heavy]).toEqual([ticks - hold, HEAVY_MAX, false]);
    hit(p, 0);
    let n = 1;
    while (hit(p, 0) !== STRIKE.CUT) {
      n++;
    }
    expect(n).toBe(swingOf(p, TAILS).strike);
  });

  it('charges the tail from the start of its coiled pose while the right button is held', () => {
    const p = at(-20, 0, { z: 50, yaw: 0 });
    const { hold, ticks } = TAILS[STING.STAB];
    for (let k = 0; k < hold + 40; k++) {
      hit(p, KEY.BLADE | KEY.FORWARD);
    }
    expect(p.swing).toBe(ticks - hold);
    expect(p.charge).toBe(hold + 40);
    // Let go: the heavy release, its own timer, the charge kept for its strength; no pounce from it.
    hit(p, 0);
    expect([p.heavy, p.charge, p.mode, p.dash]).toEqual([true, hold + 40, MODE.GROUND, 0]);
    expect(p.swing).toBe(swingOf(p, TAILS).ticks);
    expect(swingOf(p, TAILS).reach).toBeGreaterThan(TAILS[STING.STAB].reach);
    let n = 1;
    while (hit(p, 0) !== STRIKE.CUT) {
      n++;
    }
    expect(n).toBe(swingOf(p, TAILS).strike);
    expect(p.charge).toBe(hold + 40);
    // Over, the charge is gone and the next strike starts.
    while (p.swing) {
      hit(p, 0);
    }
    expect([p.heavy, p.charge]).toEqual([false, 0]);
    hit(p, KEY.BLADE);
    expect([p.cut, p.swing, p.charge]).toEqual([
      STING.LASH,
      TAILS[STING.LASH].ticks - TAILS[STING.LASH].hold,
      1,
    ]);
    // DASH charges nothing: the tail strikes out of a dash.
    const q = at(-20, 0, { z: 50, yaw: 0 });
    hit(q, KEY.DASH);
    hit(q, KEY.DASH | KEY.BLADE);
    expect([q.swing, q.charge ?? 0]).toEqual([TAILS[STING.LASH].ticks, 0]);
  });

  it('turns a double click into its special: the spin for a sweep, the leap for a stab or a lash', () => {
    const p = at(-20, 0, { z: 50, yaw: 0 });
    hit(p, KEY.BLADE | KEY.SPECIAL | KEY.LEFT);
    expect(p.cut).toBe(STING.SPIN);
    const q = at(-20, 0, { z: 50, yaw: 0 });
    hit(q, KEY.BLADE | KEY.FORWARD);
    hit(q, KEY.BLADE | KEY.SPECIAL | KEY.FORWARD);
    expect([q.cut, q.swing, q.vy]).toEqual([
      STING.LEAP,
      TAILS[STING.LEAP].ticks - TAILS[STING.LEAP].hold,
      0,
    ]);
    for (const state of [p, q]) {
      for (let k = 0; k < 180; k++) {
        expect(hit(state, KEY.BLADE)).toBe(STRIKE.NONE);
      }
      expect(state.charge).toBe(HEAVY_MAX);
      expect(state.vy).toBe(0);
      hit(state, 0);
      expect(state.heavy).toBe(true);
      expect(state.vy).toBe(state.cut === STING.LEAP ? TAIL_LEAP : 0);
      let strikes = 0;
      for (let k = 0; k < 100; k++) {
        strikes += +(hit(state, 0) === STRIKE.CUT);
      }
      expect(strikes).toBe(1);
    }
  });

  it('takes nothing from the racks', () => {
    const { rack, blade, rifle } = ROOFTOPS.teams[0];
    const w = build(ROOFTOPS);
    for (const r of [rack!, blade!, rifle!]) {
      const p = at(r[0], r[1], { z: r[2] });
      step(p, { seq: 0, keys: 0, yaw: 0, pitch: 0 }, w, 0, true, [], XENO);
      expect([p.ammo, p.blade, p.rifle]).toEqual([-1, false, -1]);
    }
    const m = at(rack![0], rack![1], { z: rack![2] });
    step(m, { seq: 0, keys: 0, yaw: 0, pitch: 0 }, w, 0, true, [], MARINE);
    expect(m.ammo).toBeGreaterThan(0);
  });
});
