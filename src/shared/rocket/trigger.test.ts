import { describe, expect, it } from 'vitest';
import { CROSSBOW_MAG } from '../crossbow/constants';
import { AMMO_MAX } from '../constants/guns';
import { KITS, ROLE } from '../kit';
import { STRIKE, step } from '../gun';
import { HIGHLINE, ROOFTOPS } from '../map';
import { MOON } from '../moon';
import { STILL, spawn } from '../physics';
import { onWire } from '../protocol/input';
import { decodeSnapshot } from '../protocol/decode';
import { encodeSnapshot } from '../protocol/encode';
import { SNAP_PLAYER } from '../protocol/constants';
import { BEACH } from '../beach/level';
import { SERAPH } from '../seraph/level';
import { KEY } from '../types';
import type { PlayerState } from '../types';
import { build } from '../world';
import { player } from '../../../test/snapshot';
import { ROCKET_LOAD, ROCKET_MAX, ROCKET_TUBES, VOLLEY } from './constants';

const { FIRE, SPECIAL, RAIL, RIFLE, BLADE } = KEY;
/** The keys that want the rocket launcher in hand. */
const ROCKET = BLADE | RAIL;
const world = build(ROOFTOPS);
const man = (over: Partial<PlayerState> = {}): PlayerState =>
  Object.assign(spawn(1, world, 0, 0), STILL, { x: 14, y: 10, z: 60, rockets: ROCKET_MAX }, over);
/** n steps of `p` holding `keys`; the strikes they returned. */
const hold = (p: PlayerState, n: number, keys: number, armed = true, role: number = ROLE.MARINE) =>
  Array.from({ length: n }, () =>
    step(p, onWire({ seq: 0, keys, yaw: 0, pitch: 0 }), world, 0, armed, [], KITS[role]),
  );

describe('the rocket launcher in hand', () => {
  it('is wanted with BLADE and RAIL, which no other weapon asks for', () => {
    const p = man({ ammo: AMMO_MAX, rail: 9, rifle: 9, flak: 9, blade: true });
    const hands = (keys: number) => {
      hold(p, 1, keys);
      return [p.wield, p.railed, p.rifled, p.flaked, p.rocketed].map(Boolean);
    };
    expect(hands(ROCKET)).toEqual([false, false, false, false, true]);
    expect(hands(BLADE)).toEqual([true, false, false, false, false]);
    expect(hands(RAIL)).toEqual([false, true, false, false, false]);
    expect(hands(RAIL | RIFLE)).toEqual([false, false, false, true, false]);
    expect(hands(BLADE | RAIL | RIFLE)).toEqual([true, false, false, false, false]);
  });

  it('is taken at its rack on every map, by the marine and the astronaut, the ninja’s crossbow too', () => {
    for (const def of [ROOFTOPS, HIGHLINE, MOON, BEACH, SERAPH]) {
      const w = build(def);
      for (const [x, y, z] of def.teams.map(t => t.rocket!)) {
        for (const role of Object.values(ROLE)) {
          const p = Object.assign(spawn(1, w, 0, 0), STILL, { x, y, z });
          step(p, onWire({ seq: 0, keys: ROCKET, yaw: 0, pitch: 0 }), w, 0, true, [], KITS[role]);
          const takes = role === ROLE.MARINE || role === ROLE.ASTRONAUT;
          // The ninja takes his crossbow there, its magazine full (the user, 2026-12-31).
          const rounds = takes ? ROCKET_MAX : role === ROLE.NINJA ? CROSSBOW_MAG : -1;
          expect([p.rockets, p.rocketed, p.inRocket], `${def.name} ${role}`).toEqual([
            rounds,
            rounds >= 0,
            true,
          ]);
        }
      }
    }
  });
});

describe('loading and launching', () => {
  it('launches one on a click: FIRE a rocket, SPECIAL a grenade, the next press ROCKET_LOAD later', () => {
    for (const [key, strike, volley] of [
      [FIRE, STRIKE.ROCKETS, VOLLEY.ROCKETS],
      [SPECIAL, STRIKE.BOUNCERS, VOLLEY.GRENADES],
    ]) {
      const p = man();
      expect(hold(p, 1, ROCKET | key)).toEqual([STRIKE.NONE]);
      expect(p).toMatchObject({ tubes: 1, volley, loading: ROCKET_LOAD, rockets: ROCKET_MAX });
      expect(hold(p, 1, ROCKET)).toEqual([strike]);
      expect(p).toMatchObject({ tubes: 0, volley: 0, power: 1, shots: 1, rockets: ROCKET_MAX - 1 });
      expect(p.loading).toBe(ROCKET_LOAD);
      hold(p, ROCKET_LOAD - 1, ROCKET | key);
      expect(p.volley).toBe(VOLLEY.NONE);
      hold(p, 1, ROCKET | key);
      expect(p.volley).toBe(volley);
    }
  });

  it('loads one more every ROCKET_LOAD ticks, and launches at the sixth without a release', () => {
    const p = man();
    const all = hold(p, 1 + (ROCKET_TUBES - 1) * ROCKET_LOAD, ROCKET | FIRE);
    expect(all.slice(0, -1).every(s => s === STRIKE.NONE)).toBe(true);
    expect(all.at(-1)).toBe(STRIKE.ROCKETS);
    expect(p).toMatchObject({ power: ROCKET_TUBES, shots: ROCKET_TUBES, tubes: 0 });
    expect(p.rockets).toBe(ROCKET_MAX - ROCKET_TUBES);
  });

  it('loads no more than he carries, and launches them on the release', () => {
    const p = man({ rockets: 2 });
    hold(p, 5 * ROCKET_LOAD, ROCKET | FIRE);
    expect(p.tubes).toBe(2);
    expect(hold(p, 1, ROCKET)).toEqual([STRIKE.ROCKETS]);
    expect(p.rockets).toBe(0);
    expect(hold(p, 2 * ROCKET_LOAD, ROCKET | FIRE).every(s => s === STRIKE.NONE)).toBe(true);
  });

  it('bundles the rockets when SPECIAL is pressed while they load, not the grenades when FIRE is', () => {
    const p = man();
    hold(p, ROCKET_LOAD + 1, ROCKET | FIRE);
    hold(p, 1, ROCKET | FIRE | SPECIAL);
    hold(p, 3, ROCKET | FIRE);
    expect(p.tight).toBe(true);
    expect(hold(p, 1, ROCKET)).toEqual([STRIKE.ROCKETS]);
    expect(p.tight).toBe(true);
    hold(p, 1, ROCKET);
    expect(p.tight).toBe(false);
    const q = man();
    hold(q, 1, ROCKET | SPECIAL);
    hold(q, 1, ROCKET | SPECIAL | FIRE);
    expect([q.tight, q.volley]).toEqual([false, VOLLEY.GRENADES]);
  });

  it('drops what is loaded, unspent, on a switch of weapon and when the match is over', () => {
    // A switch to the pistol with FIRE held fires its press (shots 1, 2026-12-12): the rockets
    // are still dropped.
    for (const [keys, armed, shots] of [
      [FIRE, true, 1],
      [ROCKET | FIRE, false, 0],
    ] as const) {
      const p = man({ ammo: AMMO_MAX, mag: 9 });
      hold(p, ROCKET_LOAD + 1, ROCKET | FIRE);
      expect(p.tubes).toBe(2);
      hold(p, 1, keys, armed);
      expect(p).toMatchObject({ rockets: ROCKET_MAX, tubes: 0, volley: 0, loading: 0, shots });
    }
  });

  it('keeps the wait after a launch through a switch of weapon', () => {
    const p = man({ ammo: AMMO_MAX });
    hold(p, 1, ROCKET | FIRE);
    hold(p, 1, ROCKET);
    hold(p, 5, 0);
    expect(p.loading).toBe(ROCKET_LOAD - 5);
  });
});

describe('the wire', () => {
  it('carries the launcher in SNAP_PLAYER bytes a player, every field at its ends', () => {
    expect(SNAP_PLAYER).toBe(81);
    for (const over of [
      { rockets: -1, tubes: 0, volley: 0, tight: false, loading: 0, rocketed: false },
      {
        rockets: ROCKET_MAX,
        tubes: 6,
        volley: 2,
        tight: true,
        loading: ROCKET_LOAD,
        rocketed: true,
      },
      { rockets: 1, tubes: 1, volley: 1, inRocket: true, flak: 3, shells: 2, flaked: true },
    ]) {
      const p = player(3, over);
      const home = { state: 0, by: 0, x: 0, y: 0, z: 0, left: 0 };
      const s = decodeSnapshot(
        encodeSnapshot({
          tick: 1,
          players: [p],
          score: [0, 0],
          clock: 9,
          over: false,
          flags: [home, home],
          packs: 0,
        }),
      )!;
      expect(s.players[0]).toMatchObject(over);
    }
  });
});
