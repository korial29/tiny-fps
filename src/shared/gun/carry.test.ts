import { describe, expect, it } from 'vitest';
import { FORWARD, JUMP, FIRE, CROUCH, BLADE, go, tap, armed } from '../../../test/gun';
import { EAST, yard } from '../../../test/yard';
import { AMMO_MAX, DOWN_TICKS } from '../constants/guns';
import { CUTS } from '../constants/blade';
import { HP_MAX } from '../constants/health';
import { step } from '../gun';
import { ROLE, kitOf } from '../kit';
import { spawn } from '../physics';
import { onWire } from '../protocol/input';
import { CUT, EV, MODE } from '../types';
import { build } from '../world';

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

describe('a respawn', () => {
  it("gives back every weapon of the rank, full, and the rank's health", () => {
    const kit = kitOf(ROLE.MARINE, { helmets: false }, 7);
    const p = Object.assign(spawn(0, yard, 0, 0, kit), {
      ammo: 2,
      rifle: -1,
      flak: 0,
      rail: -1,
      rockets: 1,
      hp: 0,
      down: 1,
    });
    step(p, onWire({ keys: 0, yaw: EAST, pitch: 0, seq: 0 }), yard, 0, true, [], kit);
    expect(p.ev & EV.RESPAWN).toBe(EV.RESPAWN);
    expect(p).toMatchObject({
      hp: HP_MAX + 2,
      ammo: AMMO_MAX,
      rifle: kit.rifle,
      flak: kit.flak,
      rail: kit.rail,
      rockets: kit.rocket,
      blade: true,
    });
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
