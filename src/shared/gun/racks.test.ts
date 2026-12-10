import { describe, expect, it } from 'vitest';
import {
  FORWARD,
  JUMP,
  FIRE,
  CROUCH,
  BLADE,
  racked,
  go,
  tap,
  taps,
  armed,
  bladed,
} from '../../../test/gun';
import { loaded } from '../../../test/loaded';
import { EAST, at, yard } from '../../../test/yard';
import { AMMO_MAX, DOWN_TICKS, PICK_H, RACK_R } from '../constants/guns';
import { CUTS } from '../constants/blade';
import { HP_MAX } from '../constants/health';
import { step, within } from '../gun';
import { spawn } from '../physics';
import { onWire } from '../protocol/input';
import { CUT, EV, MODE } from '../types';
import type { PlayerState } from '../types';
import { build } from '../world';

describe('the rack', () => {
  const at5 = (over: Partial<PlayerState> = {}) =>
    Object.assign(at(5, 0, EAST).p, loaded({ ammo: -1, ...over }));

  it("gives the team's rack gun with AMMO_MAX on arrival: once, the gun is full before the step fires", () => {
    const p = at5();
    go(p, 0, EAST, 0, racked);
    expect([p.ammo, p.rack]).toEqual([AMMO_MAX, true]);
    const q = at5({ ammo: 1 });
    tap(q, 0, EAST, 0, racked);
    expect([q.ammo, q.shots]).toEqual([AMMO_MAX - 1, 1]);
  });

  it('gives nothing while he stays and fires, and fills again each time he leaves and comes back', () => {
    const p = at5();
    // 7 taps' shots in 100 steps (one each 16: GUN_COOLDOWN 15, the user 2026-12-10), from the one fill.
    expect(taps(p, 100, 0, racked)).toHaveLength(7);
    expect([p.shots, p.ammo]).toEqual([7, AMMO_MAX - 7]);
    // Out of the circle and back in.
    p.x = 5 + RACK_R + 0.5;
    go(p, 0, EAST, 0, racked);
    expect([p.rack, p.ammo]).toEqual([false, AMMO_MAX - 7]);
    p.x = 5;
    go(p, 0, EAST, 0, racked);
    expect([p.rack, p.ammo]).toEqual([true, AMMO_MAX]);
    // Standing still does nothing more.
    p.ammo = 3;
    go(p, 0, EAST, 0, racked);
    expect(p.ammo).toBe(3);
  });

  it('does not count a spawn far from the rack, or a respawn, as being inside', () => {
    const p = at5();
    go(p, 0, EAST, 0, racked);
    expect(p.rack).toBe(true);
    // Down on the rack, he gets up at the spawn (0, 0, 0), 5 m off: no gun, not inside.
    Object.assign(p, { hp: 0, down: 2, ammo: -1 });
    go(p, 0, EAST, 0, racked);
    go(p, 0, EAST, 0, racked);
    expect([p.x, p.rack, p.ammo]).toEqual([0, false, -1]);
    go(p, 0, EAST, 0, racked);
    expect([p.rack, p.ammo]).toEqual([false, -1]);
    // The kill floor does the same.
    const q = at5();
    go(q, 0, EAST, 0, racked);
    q.y = -60;
    go(q, 0, EAST, 0, racked);
    expect([q.x, q.rack, q.ammo]).toEqual([0, false, -1]);
  });

  it('fills a player who respawns inside the circle on his first step there, as an arrival', () => {
    const w = build({
      ...yard.def,
      teams: [{ ...yard.def.teams[0], spawns: [[5, 0, 0, 0]], rack: [5, 0, 0] }, yard.def.teams[1]],
    });
    const p = Object.assign(spawn(0, w, 0, 0), { ammo: -1 });
    expect(p.rack).toBe(false);
    go(p, 0, EAST, 0, w);
    expect(p.ammo).toBe(AMMO_MAX);
  });

  it('walks over it: a run through the circle is enough', () => {
    const p = at(2, 0, EAST).p;
    p.ammo = -1;
    let got = -1;
    for (let k = 0; k < 40 && got < 0; k++) {
      go(p, FORWARD, EAST, 0, racked);
      got = p.ammo;
    }
    expect(got).toBe(AMMO_MAX);
    expect(p.x).toBeGreaterThan(5 - RACK_R);
    expect(p.x).toBeLessThan(5 + RACK_R);
  });

  it('serves both teams, and is out of reach beyond RACK_R sideways or PICK_H up', () => {
    // Blue takes the gun at red's rack (the user, 2026-11-24: no rack is a team's own)…
    const blue = at5();
    go(blue, 0, EAST, 0, racked, 1);
    expect(blue.ammo).toBe(AMMO_MAX);
    // …and at his own at x = -5.
    const mine = Object.assign(at(-5, 0, EAST).p, { ammo: -1 });
    go(mine, 0, EAST, 0, racked, 1);
    expect(mine.ammo).toBe(AMMO_MAX);
    const far = at(5 + RACK_R + 0.05, 0, EAST).p;
    far.ammo = -1;
    go(far, 0, EAST, 0, racked);
    expect(far.ammo).toBe(-1);
    // A map with no rack gives nothing.
    const none = at5();
    go(none, 0);
    expect(none.ammo).toBe(-1);
  });

  it('is not taken when the match is over', () => {
    const p = at5();
    step(p, onWire({ keys: 0, yaw: EAST, pitch: 0, seq: 0 }), racked, 0, false);
    expect(p.ammo).toBe(-1);
  });

  it('measures a pick-up on the floor plane and in height', () => {
    const p = armed(0, 0);
    expect(within(p, [RACK_R - 0.01, 0, 0], RACK_R)).toBe(true);
    expect(within(p, [RACK_R + 0.01, 0, 0], RACK_R)).toBe(false);
    expect(within(p, [0, 0, -(RACK_R - 0.01)], RACK_R)).toBe(true);
    expect(within(p, [0, PICK_H - 0.01, 0], RACK_R)).toBe(true);
    expect(within(p, [0, PICK_H + 0.01, 0], RACK_R)).toBe(false);
    expect(within(p, [0, -PICK_H - 0.01, 0], RACK_R)).toBe(false);
    // The circle, not the square: its corner is out.
    expect(within(p, [RACK_R * 0.8, 0, RACK_R * 0.8], RACK_R)).toBe(false);
  });
});

describe('down', () => {
  it('moves with no keys: he lies where he fell, cannot fire, and the look still follows', () => {
    const p = armed(0, 0, { down: 30, hp: 0 });
    for (let k = 0; k < 10; k++) {
      expect(go(p, FORWARD | FIRE | JUMP | CROUCH, 1.25, 0.4)).toBe(false);
    }
    expect([p.x, p.z, p.y, p.shots]).toEqual([0, 0, 0, 0]);
    expect(p.down).toBe(20);
    expect(p.yaw).toBeCloseTo(1.25, 4);
    expect(p.mode).toBe(MODE.GROUND);
  });

  it('keeps the gravity: one down in the air falls to the floor, and slides on with his speed', () => {
    const p = armed(0, 0, { down: 200, hp: 0, y: 5, mode: MODE.AIR, ground: false, vx: 3 });
    for (let k = 0; k < 120; k++) {
      go(p, FORWARD);
    }
    expect(p.y).toBe(0);
    expect(p.ground).toBe(true);
    // The speed rubbed out on the floor: a little way on, then still.
    expect(p.x).toBeGreaterThan(0.5);
    expect(p.vx).toBe(0);
  });

  it('is back at a spawn of his team when down runs out: full health, no gun, no cooldown', () => {
    const w = build({
      ...yard.def,
      teams: [
        { base: [0, 0, 0], spawns: [[30, 0, 20, 1]] },
        { base: [0, 0, 0], spawns: [[-30, 0, -20, 2]] },
      ],
    });
    for (const team of [0, 1]) {
      const p = Object.assign(spawn(0, w, 0, team), {
        x: 3,
        z: 4,
        ammo: -1,
        hp: 0,
        down: 3,
        cool: 5,
        shots: 17,
        hits: 9,
      });
      go(p, FIRE, EAST, 0.3, w, team);
      go(p, FIRE, EAST, 0.3, w, team);
      expect([p.down, p.hp, p.x]).toEqual([1, 0, 3]);
      go(p, FIRE, EAST, 0.3, w, team);
      const [x, z] = team ? [-30, -20] : [30, 20];
      expect(p).toMatchObject({ x, z, hp: HP_MAX, ammo: -1, cool: 0, down: 0, mode: MODE.GROUND });
      expect(p.ev & EV.RESPAWN).toBe(EV.RESPAWN);
      // The counters go on: the clients draw a shot on each change.
      expect([p.shots, p.hits]).toEqual([17, 9]);
      // Looking where the input says.
      expect(p.pitch).toBeCloseTo(0.3, 4);
      // And he plays again.
      [p.ammo, p.mag] = [5, 5];
      expect(tap(p, 0, EAST, 0, w, team)).toBe(true);
    }
  });

  it('lasts DOWN_TICKS inputs from the one that put him down', () => {
    const p = armed(0, 0, { down: DOWN_TICKS, hp: 0, ammo: -1 });
    for (let k = 1; k < DOWN_TICKS; k++) {
      go(p, 0);
      expect(p.down, `input ${k}`).toBe(DOWN_TICKS - k);
    }
    go(p, 0);
    expect([p.down, p.hp]).toEqual([0, HP_MAX]);
  });

  it('is cut short by the kill floor, which puts him back too, once', () => {
    const p = armed(0, 0, { down: 50, hp: 0, ammo: -1, y: -60, mode: MODE.AIR, ground: false });
    go(p, 0);
    expect([p.down, p.hp, p.y]).toEqual([0, HP_MAX, 0]);
    // Not counted down from zero: nothing is left of the timer.
    go(p, 0);
    expect(p.down).toBe(0);
  });
});

describe('the kill floor', () => {
  it('gives back full health and takes the gun away, and keeps the counters', () => {
    const p = armed(0, 0, { hp: 2, ammo: 30, y: -60, shots: 7, hits: 3, cool: 4 });
    go(p, 0);
    expect(p).toMatchObject({ hp: HP_MAX, ammo: -1, cool: 0, shots: 7, hits: 3 });
    expect(p.ev & EV.RESPAWN).toBe(EV.RESPAWN);
  });
});

describe('the katana rack', () => {
  const at53 = (over: Partial<PlayerState> = {}) => Object.assign(at(5, 3, EAST).p, loaded(over));

  it('gives the katana when he steps into its circle, and he keeps it on leaving', () => {
    const p = at53();
    expect(p.blade).toBe(false);
    go(p, 0, EAST, 0, bladed);
    expect(p.blade).toBe(true);
    p.x = 5 + RACK_R + 1;
    go(p, 0, EAST, 0, bladed);
    expect(p.blade).toBe(true);
  });

  it('gives no ammo and takes none: it is not the gun rack', () => {
    const p = at53({ ammo: 7 });
    go(p, 0, EAST, 0, bladed);
    expect([p.blade, p.ammo]).toEqual([true, 7]);
    const q = Object.assign(at(5, 0, EAST).p, { ammo: -1 });
    go(q, 0, EAST, 0, bladed);
    expect([q.blade, q.ammo]).toEqual([false, AMMO_MAX]);
  });

  it('serves both teams, and is out of reach beyond RACK_R sideways or PICK_H up', () => {
    // Blue takes the katana at red's rack (the user, 2026-11-24).
    const blue = at53();
    go(blue, 0, EAST, 0, bladed, 1);
    expect(blue.blade).toBe(true);
    const mine = Object.assign(at(-5, 3, EAST).p, {});
    go(mine, 0, EAST, 0, bladed, 1);
    expect(mine.blade).toBe(true);
    const far = at(5 + RACK_R + 0.05, 3, EAST).p;
    go(far, 0, EAST, 0, bladed);
    expect(far.blade).toBe(false);
    const high = at(5, 3, EAST, PICK_H + 0.2).p;
    high.mode = MODE.AIR;
    go(high, 0, EAST, 0, bladed);
    expect(high.blade).toBe(false);
    // A map with no katana rack gives nothing.
    const none = at(5, 3, EAST).p;
    go(none, 0, EAST, 0, racked);
    expect(none.blade).toBe(false);
  });

  it('is not taken when the match is over', () => {
    const p = at53();
    step(p, onWire({ keys: 0, yaw: EAST, pitch: 0, seq: 0 }), bladed, 0, false);
    expect(p.blade).toBe(false);
  });

  it('is taken by walking through the circle, and a player with the gun takes it too', () => {
    const p = at(5, 8, EAST).p;
    p.ammo = AMMO_MAX;
    let k = 0;
    for (; k < 100 && !p.blade; k++) {
      go(p, FORWARD, 0, 0, bladed);
    }
    expect(p.blade).toBe(true);
    expect(p.ammo).toBe(AMMO_MAX);
    expect(p.z).toBeLessThan(3 + RACK_R);
  });
});

describe('the weapon in hand', () => {
  /** wield after one step of a player with/without the blade and the gun, with/without BLADE held. */
  const wield = (blade: boolean, gun: boolean, held: boolean) => {
    const p = armed(0, 0, { blade, ammo: gun ? AMMO_MAX : -1 });
    go(p, held ? BLADE : 0);
    return p.wield;
  };

  it('is the katana with it and BLADE held, or with it and no gun, else the gun', () => {
    expect(wield(true, true, true)).toBe(true);
    expect(wield(true, true, false)).toBe(false);
    expect(wield(true, false, false)).toBe(true);
    expect(wield(true, false, true)).toBe(true);
    // An empty gun is still a gun: the katana waits for BLADE.
    const p = armed(0, 0, { blade: true, ammo: 0 });
    go(p, 0);
    expect(p.wield).toBe(false);
    // Without the katana BLADE is ignored.
    expect(wield(false, true, true)).toBe(false);
    expect(wield(false, true, false)).toBe(false);
    expect(wield(false, false, true)).toBe(false);
  });

  it('is the katana on the step he takes it, when he has no gun', () => {
    const p = Object.assign(at(5, 3, EAST).p, { ammo: -1 });
    go(p, 0, EAST, 0, bladed);
    expect([p.blade, p.wield]).toEqual([true, true]);
    // With a gun, the gun stays in hand until he asks.
    const q = Object.assign(at(5, 3, EAST).p, loaded({ ammo: AMMO_MAX }));
    go(q, 0, EAST, 0, bladed);
    expect([q.blade, q.wield]).toEqual([true, false]);
    go(q, BLADE, EAST, 0, bladed);
    expect(q.wield).toBe(true);
    go(q, 0, EAST, 0, bladed);
    expect(q.wield).toBe(false);
  });

  it('stays in hand through a swing, then follows the keys again', () => {
    const p = armed(0, 0, { blade: true });
    go(p, BLADE | FIRE);
    expect([p.wield, p.swing]).toEqual([true, CUTS[CUT.SLASH].ticks]);
    // BLADE let go in mid swing: the katana is still in hand, and the gun cannot fire.
    for (let k = 1; k < CUTS[CUT.SLASH].ticks; k++) {
      expect(go(p, k == CUTS[CUT.SLASH].hold + 2 ? FIRE : 0)).toBe(false);
      expect([p.wield, p.swing], `step ${k}`).toEqual([true, CUTS[CUT.SLASH].ticks - k]);
    }
    // The swing is over on the next step: the gun is back, and a tap fires it.
    expect(tap(p)).toBe(true);
    expect([p.wield, p.swing]).toEqual([false, 0]);
  });
});
