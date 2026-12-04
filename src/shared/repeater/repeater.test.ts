// The Hunter's wrist laser: its trigger, its rack, its guided shots and its lock through the room.
import { describe, expect, it } from 'vitest';
import { duo } from '../../../test/teams';
import { FLAK_LOAD, FLAK_MAX } from '../flak/constants';
import { HUNTER_LASER_LOCK } from '../constants/guns';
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
import { REPEATER_COOL, REPEATER_HP, REPEATER_ROUNDS } from './constants';

const { FIRE, SPECIAL, RELOAD, RAIL, RIFLE, BLADE } = KEY;
/** The keys that ask for it. */
const LASER = RAIL | RIFLE;
const EAST = -Math.PI / 2;
const ARENA: WorldDef = {
  brushes: [{ min: [-100, -5, -100], max: [100, 1, 100], top: TEX.TILE, side: TEX.BRICK }],
  teams: [
    { ...duo([[0, 1, 0, EAST]])[0], base: [-60, 1, 4], flak: [-20, 1, 52] },
    { ...duo([[40, 1, 0, EAST]])[1], base: [60, 1, 4], flak: [60, 1, 52] },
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
  it('is not on him at the spawn; the flak rack gives it full, again on each arrival only', () => {
    const p = hunter();
    go(p, LASER);
    expect(p).toMatchObject({ flak: -1, flaked: false, wield: true });
    Object.assign(p, { x: -20, z: 52 });
    go(p, LASER);
    expect(p).toMatchObject({ flak: REPEATER_ROUNDS, shells: 0, flaked: true, wield: false });
    go(p, LASER | FIRE, 8);
    expect(p.flak).toBe(REPEATER_ROUNDS - 2);
    p.x = -10;
    go(p, LASER);
    p.x = -20;
    go(p, LASER);
    expect(p.flak).toBe(REPEATER_ROUNDS);
  });

  it('fires once each REPEATER_COOL ticks while held to its last round, with no reload, recharge or special', () => {
    const p = hunter({ flak: REPEATER_ROUNDS });
    const strikes = go(p, LASER | FIRE, REPEATER_COOL * (REPEATER_ROUNDS + 5));
    const at = strikes.flatMap((s, k) => (s === STRIKE.PULSE ? [k] : []));
    expect(at).toEqual(Array.from({ length: REPEATER_ROUNDS }, (_, k) => k * REPEATER_COOL));
    expect(new Set(strikes)).toEqual(new Set([STRIKE.PULSE, STRIKE.NONE]));
    expect(p).toMatchObject({ flak: 0, reload: 0, flaked: true });
    go(p, LASER | RELOAD, 200);
    expect(p).toMatchObject({ flak: 0, shells: 0, reload: 0 });
    const q = hunter({ flak: 50 });
    expect(new Set(go(q, LASER | SPECIAL | RELOAD, 100))).toEqual(new Set([STRIKE.NONE]));
    expect(q).toMatchObject({ flak: 50, reload: 0 });
  });

  it('leaves the marine his shotgun and the ninja nothing at that rack', () => {
    const m = Object.assign(spawn(0, world, 0, 0, KITS[ROLE.MARINE]), { x: -20, z: 52 });
    go(m, LASER, 1, ROLE.MARINE);
    expect(m).toMatchObject({ flak: FLAK_MAX, shells: FLAK_LOAD, flaked: true });
    expect(go(m, LASER | FIRE, 1, ROLE.MARINE)).toEqual([STRIKE.FLAK]);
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

  it('hits down the look, the half points adding up on the foe, and its rounds go on the wire', () => {
    const m = match();
    const hp = m.foe.hp;
    m.hold(1, LASER | FIRE);
    expect([m.foe.hp, m.hunter.hits]).toEqual([hp, 1]);
    m.hold(REPEATER_COOL, LASER | FIRE);
    expect([m.foe.hp, m.hunter.hits]).toEqual([hp - 2 * REPEATER_HP, 2]);
    m.hold(3, LASER);
    const own = decodeSnapshot(m.sent.at(-1)!)!.players.find(p => p.id === m.hunter.id)!;
    expect(own).toMatchObject({ flak: REPEATER_ROUNDS - 2, flaked: true });
  });

  it('misses a foe off the look until the 3 s lock, then its shots go at him', () => {
    const m = match();
    m.foe.z = ASIDE;
    const hp = m.foe.hp;
    m.hold(HUNTER_LASER_LOCK - 2, LASER | FIRE);
    expect(m.foe.hp).toBe(hp);
    m.hold(4 + 2 * REPEATER_COOL, LASER | FIRE);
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
      m.hold(4 * REPEATER_COOL, LASER | FIRE);
      expect(m.foe.hp < hp).toBe(hit);
    }
  });

  it('is lost on going down, and puts him down without tearing him apart', () => {
    const m = match();
    m.foe.hp = 1;
    m.hold(2 * REPEATER_COOL, LASER | FIRE);
    expect(m.foe.down).toBeGreaterThan(0);
    expect(m.foe).toMatchObject({ flak: -1, flaked: false });
    expect(m.foe.shred).toBeFalsy();
  });
});
