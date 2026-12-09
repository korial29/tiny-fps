// The Hunter's wrist laser: its triggers, its rack, its rounds, its rockets and its lock through the room.
import { describe, expect, it } from 'vitest';
import { duo } from '../../../test/teams';
import { ROCKET_MAX } from '../rocket/constants';
import { HEADSHOT, HUNTER_LASER_LOCK, RIFLE_HITS } from '../constants/guns';
import { STRIKE, step } from '../gun';
import { KITS, ROLE } from '../kit';
import { STILL, spawn } from '../physics';
import { decodeSnapshot } from '../protocol/decode';
import { encodeInput } from '../protocol/input';
import { Room } from '../room';
import { KEY, TEX } from '../types';
import type { Conn, PlayerState } from '../types';
import { build } from '../world';
import type { WorldDef } from '../world';
import {
  REPEATER_COOL,
  REPEATER_HOLD,
  REPEATER_RELOAD,
  REPEATER_REST,
  REPEATER_ROCKETS,
  REPEATER_ROUNDS,
  REPEATER_SALVO,
} from './constants';

const { FIRE, SPECIAL, RELOAD, RAIL, RIFLE, BLADE } = KEY;
/** The keys that ask for it. */
const LASER = RAIL | RIFLE;
const EAST = -Math.PI / 2;
const ARENA: WorldDef = {
  brushes: [{ min: [-100, -5, -100], max: [100, 1, 100], top: TEX.TILE, side: TEX.BRICK }],
  teams: [
    { ...duo([[0, 1, 0, EAST]])[0], base: [-60, 1, 4], rocket: [-20, 1, 52] },
    { ...duo([[40, 1, 0, EAST]])[1], base: [60, 1, 4], rocket: [60, 1, 52], flak: [60, 1, 40] },
  ],
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};
const world = build(ARENA);

/** The strikes of `n` steps of `p` with `keys`, as the class `role`. */
const go = (p: PlayerState, keys: number, n = 1, role: number = ROLE.HUNTER) =>
  Array.from({ length: n }, (_, seq) =>
    step(p, { seq, keys, yaw: EAST, pitch: 0 }, world, 0, true, [], KITS[role]),
  );
const hunter = (over: Partial<PlayerState> = {}): PlayerState =>
  Object.assign(spawn(0, world, 0, 0, KITS[ROLE.HUNTER]), over);

describe('the Hunter’s wrist laser', () => {
  it('is not on him at the spawn; the rocket rack gives it full, again on each arrival only', () => {
    const p = hunter();
    go(p, LASER);
    expect(p).toMatchObject({ flak: -1, flaked: false, wield: true });
    Object.assign(p, { x: -20, z: 52 });
    go(p, LASER);
    expect(p).toMatchObject({
      flak: REPEATER_ROUNDS,
      shells: REPEATER_ROCKETS,
      flaked: true,
      wield: false,
    });
    go(p, LASER | FIRE, REPEATER_COOL + 1);
    expect(p.flak).toBe(REPEATER_ROUNDS - 2);
    p.x = -10;
    go(p, LASER);
    p.x = -20;
    go(p, LASER);
    expect(p.flak).toBe(REPEATER_ROUNDS);
  });

  it('fires salvos while held to its last round, with no reload, recharge or special', () => {
    const p = hunter({ flak: REPEATER_ROUNDS });
    const period = (REPEATER_SALVO - 1) * REPEATER_COOL + REPEATER_REST;
    const strikes = go(p, LASER | FIRE, (period * REPEATER_ROUNDS) / REPEATER_SALVO + 30);
    const at = strikes.flatMap((s, k) => (s === STRIKE.PULSE ? [k] : []));
    expect(at).toEqual(
      Array.from(
        { length: REPEATER_ROUNDS },
        (_, k) => Math.floor(k / REPEATER_SALVO) * period + (k % REPEATER_SALVO) * REPEATER_COOL,
      ),
    );
    expect(new Set(strikes)).toEqual(new Set([STRIKE.PULSE, STRIKE.NONE]));
    expect(p).toMatchObject({ flak: 0, reload: 0, flaked: true });
    go(p, LASER | RELOAD, 200);
    expect(p).toMatchObject({ flak: 0, shells: 0, reload: 0 });
    const q = hunter({ flak: 50 });
    expect(new Set(go(q, LASER | SPECIAL | RELOAD, 100))).toEqual(new Set([STRIKE.NONE]));
    expect(q).toMatchObject({ flak: 50, reload: 0 });
  });

  it('fires a whole salvo on a tap, and drops the rest of it on a switch of weapon', () => {
    const p = hunter({ flak: REPEATER_ROUNDS, side: 20, sideMag: 8 });
    go(p, LASER | FIRE, 1);
    const tap = go(p, LASER, 60).filter(s => s === STRIKE.PULSE);
    expect([tap.length, p.flak]).toEqual([REPEATER_SALVO - 1, REPEATER_ROUNDS - REPEATER_SALVO]);
    go(p, LASER | FIRE, 1);
    const pistol = go(p, KEY.FISTS, 60);
    expect(p.sided).toBe(true);
    expect(new Set(pistol)).toEqual(new Set([STRIKE.NONE]));
  });

  it('leaves the marine his rocket launcher and the ninja nothing at that rack', () => {
    const m = Object.assign(spawn(0, world, 0, 0, KITS[ROLE.MARINE]), { x: -20, z: 52 });
    go(m, LASER, 1, ROLE.MARINE);
    expect(m).toMatchObject({ rockets: ROCKET_MAX, flak: -1, flaked: false });
    const n = Object.assign(spawn(0, world, 0, 0, KITS[ROLE.NINJA]), { x: -20, z: 52 });
    go(n, LASER, 1, ROLE.NINJA);
    expect(n).toMatchObject({ flak: -1, flaked: false });
  });
});

describe('the wrist laser through the room', () => {
  const match = () => {
    const room = new Room({}, ARENA);
    const sent: ArrayBuffer[] = [];
    const join = (name: string, role: number): Conn => {
      const c: Conn = { send: d => typeof d !== 'string' && sent.push(d) };
      room.connect(c);
      room.receive(c, JSON.stringify({ t: 'join', name, role }));
      return c;
    };
    const [a, b] = [join('hunter', ROLE.HUNTER), join('foe', ROLE.MARINE)];
    const state = (c: Conn): PlayerState => room['peers'].get(c)!.state;
    let seq = 0;
    const hold = (n: number, keys: number) => {
      for (let k = 0; k < n; k++) {
        const input = { seq: seq++, keys, yaw: EAST, pitch: 0, view: room['ticks'] };
        room.receive(a, encodeInput(input));
        room.tick();
      }
    };
    Object.assign(state(a), STILL, { flak: REPEATER_ROUNDS, rail: 0, cap: 15 });
    Object.assign(state(a), { x: 0, y: 1, z: 0, yaw: EAST, ground: true });
    Object.assign(state(b), STILL, { x: 12, y: 1, z: 0, yaw: -EAST, ground: true });
    return { hold, sent, hunter: state(a), foe: state(b) };
  };
  /** 4° to the side at 12 m: in the lock's cone, out of the straight shot's line. */
  const ASIDE = 12 * Math.tan((4 * Math.PI) / 180);

  it('throws the laser rifle’s balls down the look: every RIFLE_HITS of them take 1 hp', () => {
    const m = match();
    const hp = m.foe.hp;
    m.hold(1, LASER | FIRE);
    m.hold(1 + REPEATER_COOL * (RIFLE_HITS - 1) + 2, LASER);
    // Level from the eye, each meets his head and counts HEADSHOT toward RIFLE_HITS: HEADSHOT hp.
    expect([m.foe.hp, m.hunter.hits]).toEqual([hp - HEADSHOT, RIFLE_HITS]);
    const own = decodeSnapshot(m.sent.at(-1)!)!.players.find(p => p.id === m.hunter.id)!;
    expect(own).toMatchObject({ flak: REPEATER_ROUNDS - 2, flaked: true });
  });

  it('launches a rocket on SPECIAL that bursts on the foe, one each REPEATER_RELOAD ticks', () => {
    const m = match();
    const hp = m.foe.hp;
    m.hunter.shells = REPEATER_ROCKETS;
    m.hold(REPEATER_RELOAD, LASER | SPECIAL);
    expect(m.hunter.shells).toBe(REPEATER_ROCKETS - 1);
    expect(m.foe.hp).toBeLessThanOrEqual(hp - 4);
    m.hold(1, LASER | SPECIAL);
    expect(m.hunter.shells).toBe(REPEATER_ROCKETS - 2);
    // No round leaves until REPEATER_HOLD ticks after it.
    m.hold(REPEATER_HOLD - 1, LASER | FIRE);
    expect(m.hunter.flak).toBe(REPEATER_ROUNDS);
    m.hold(2, LASER | FIRE);
    expect(m.hunter.flak).toBe(REPEATER_ROUNDS - 1);
  });

  it('misses a foe off the look until the 3 s lock, then its shots go at him', () => {
    const m = match();
    m.foe.z = ASIDE;
    const hp = m.foe.hp;
    m.hold(HUNTER_LASER_LOCK - 2, LASER | FIRE);
    expect(m.foe.hp).toBe(hp);
    m.hold(40, LASER | FIRE);
    expect(m.foe.hp).toBeLessThan(hp);
  });

  it('keeps the lock through a switch from the shoulder cannon, and loses it with the blades', () => {
    for (const [keys, hit] of [
      [RAIL, true],
      [BLADE, false],
    ] as const) {
      const m = match();
      m.foe.z = ASIDE;
      const hp = m.foe.hp;
      m.hold(HUNTER_LASER_LOCK, keys);
      m.hold(20, LASER | FIRE);
      expect(m.foe.hp < hp).toBe(hit);
    }
  });

  it('is lost on going down, and puts him down without tearing him apart', () => {
    const m = match();
    m.foe.hp = 1;
    m.hold(12, LASER | FIRE);
    expect(m.foe.down).toBeGreaterThan(0);
    expect(m.foe).toMatchObject({ flak: -1, flaked: false });
    expect(m.foe.shred).toBeFalsy();
  });
});
