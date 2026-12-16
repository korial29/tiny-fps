import { describe, expect, it } from 'vitest';
import { FIRE, hit, armed } from '../../../test/gun';
import { EAST, yard } from '../../../test/yard';
import {
  AMMO_MAX,
  NADE_COOL,
  NADE_HOLD,
  NADE_MAX,
  RIFLE_MAX,
  RIFLE_CLIP,
  RIFLE_COOL,
  RIFLE_RELOAD,
} from '../constants/guns';
import { STRIKE, step } from '../gun';
import { ROLE, kitOf } from '../kit';
import { spawn } from '../physics';
import { onWire } from '../protocol/input';
import { KEY, MODE } from '../types';
import type { PlayerState } from '../types';

describe('the grenade launcher', () => {
  const { RIFLE, SPECIAL } = KEY;
  /** G with the rifle in hand. */
  const CLICK = RIFLE | SPECIAL;
  /** A red player with the laser rifle in hand and a full launcher. */
  const rifleman = (over: Partial<PlayerState> = {}) => {
    const p = armed(0, 0, { ammo: -1, rifle: RIFLE_MAX, nades: NADE_MAX, ...over });
    hit(p, RIFLE);
    return p;
  };

  it('launches one grenade on G, not a round, and the rifle holds its fire NADE_HOLD ticks', () => {
    const p = rifleman();
    expect(hit(p, CLICK)).toBe(STRIKE.NADE);
    expect(p).toMatchObject({
      nades: NADE_MAX - 1,
      lob: NADE_COOL,
      cool: NADE_HOLD,
      shots: 1,
      rifle: RIFLE_MAX,
      clip: RIFLE_CLIP,
    });
    // FIRE held on: nothing for NADE_HOLD - 1 more steps, then rounds again.
    const next = Array.from({ length: NADE_HOLD }, () => hit(p, RIFLE | FIRE));
    expect(next.indexOf(STRIKE.LASER)).toBe(NADE_HOLD - 1);
    expect(next.filter(Boolean)).toEqual([STRIKE.LASER]);
  });

  it('waits NADE_COOL ticks between two: G before does nothing, G with FIRE fires a round', () => {
    const p = rifleman();
    hit(p, CLICK);
    for (let k = 1; k < NADE_COOL; k++) {
      expect(hit(p, k % 20 ? RIFLE : k == 20 ? CLICK : CLICK | FIRE), `step ${k}`).not.toBe(
        STRIKE.NADE,
      );
    }
    expect(p.lob).toBe(1);
    expect(p.shots).toBe(2);
    hit(p, RIFLE);
    expect(hit(p, CLICK)).toBe(STRIKE.NADE);
    expect(p.nades).toBe(NADE_MAX - 2);
  });

  it('holds NADE_MAX grenades: once spent, G does nothing and G with FIRE fires the rifle', () => {
    const p = rifleman();
    let lobs = 0;
    for (let k = 0; k < (NADE_MAX + 2) * (NADE_COOL + 1); k++) {
      lobs += +(hit(p, k % (NADE_COOL + 1) ? RIFLE : CLICK) === STRIKE.NADE);
    }
    expect([lobs, p.nades]).toEqual([NADE_MAX, 0]);
    expect(hit(p, CLICK)).toBe(STRIKE.NONE);
    expect(hit(p, CLICK | FIRE)).toBe(STRIKE.LASER);
  });

  it('is the rifle’s: not with another weapon in hand, the hands busy or the match over, and it fires during a swap of the cell', () => {
    const p = rifleman({ ammo: AMMO_MAX });
    // G with the pistol in hand is its burst (the user, 2026-11-23), no grenade.
    expect(hit(p, SPECIAL)).toBe(STRIKE.SHOT);
    expect([p.rifled, p.nades]).toEqual([false, NADE_MAX]);
    expect(step(p, onWire({ keys: CLICK, yaw: EAST, pitch: 0, seq: 0 }), yard, 0, false)).toBe(
      STRIKE.NONE,
    );
    p.mode = MODE.HANG;
    expect(hit(p, CLICK)).toBe(STRIKE.NONE);
    expect(p.nades).toBe(NADE_MAX);
    const q = rifleman({ clip: 0 });
    hit(q, RIFLE);
    expect(q.reload).toBeGreaterThan(0);
    expect(q.reload).toBeLessThanOrEqual(RIFLE_RELOAD);
    expect(hit(q, CLICK)).toBe(STRIKE.NADE);
  });

  it('is loaded with the rifle a rank gives, with the rounds', () => {
    const kit = kitOf(ROLE.MARINE, { helmets: false }, 2);
    const p = Object.assign(spawn(0, yard, 0, 0, kit), { x: 5, z: 0, yaw: EAST });
    step(p, onWire({ keys: RIFLE, yaw: EAST, pitch: 0, seq: 0 }), yard, 0, true, [], kit);
    expect(p).toMatchObject({ rifle: RIFLE_MAX, nades: NADE_MAX, rifled: true });
    expect(
      step(p, onWire({ keys: CLICK, yaw: EAST, pitch: 0, seq: 1 }), yard, 0, true, [], kit),
    ).toBe(STRIKE.NADE);
    expect(p.nades).toBe(NADE_MAX - 1);
    expect(RIFLE_COOL).toBeLessThan(NADE_HOLD);
  });
});
