// A bot's lift in seat 1 beside a mate at the wheel, through the room (bot/lift/; the buggy plan,
// the user, 2026-12-19). A long flat field, one car, red's camp west and blue's east; the blue bots
// lie down unless a test wakes one, so that nothing but the case at hand happens.
import { describe, expect, it } from 'vitest';
import { Room } from '../../room';
import { board } from '../../rover/seats';
import { FLAG, KEY, MODE, NOBODY, TEAM, TEX } from '../../types';
import type { PlayerState, Rover } from '../../types';
import type { Spawn, WorldDef } from '../../world';
import { ARENA, input, join } from '../../../../test/room';
import { LIFT } from './data';
import type { Lift } from '.';

const EAST = (3 * Math.PI) / 2;
const WEST = Math.PI / 2;
const spawns = (x: number): Spawn[] => [0, 6, 12, 18].map(z => [x, 1, z - 9, EAST] as Spawn);
/** 400 m of slab; the car 90 m east of red's flag, its nose to the east. */
const FIELD: WorldDef = {
  ...ARENA,
  brushes: [{ min: [-200, -5, -40], max: [200, 1, 40], top: TEX.TILE, side: TEX.BRICK }],
  teams: [
    { base: [-150, 1, 0], spawns: spawns(-170) },
    { base: [150, 1, 0], spawns: spawns(170) },
  ],
  rovers: [[-60, 1, 0, EAST]],
};
type P = {
  info: { id: number; team: number };
  state: PlayerState;
  bot?: { view(): { why: string; path: unknown[] } };
};
const flat = (a: { x: number; z: number }, x: number, z: number) => Math.hypot(a.x - x, a.z - z);
const liftOf = (p: P): Lift => (p.bot as unknown as { lift: Lift }).lift;

/** The room with `bots` bots: the person (red), red's bots, blue's bots asleep, the car. */
const field = (bots = 4) => {
  const room = new Room({ bots }, FIELD);
  const c = join(room, 'me');
  const peers = [...room['peers'].values()] as P[];
  const me = peers.find(p => !p.bot)!;
  const mates = peers.filter(p => p.bot && p.info.team === TEAM.RED);
  const foes = peers.filter(p => p.bot && p.info.team === TEAM.BLUE);
  const car: Rover = room['rovers'][0];
  const asleep = new Set(foes);
  let seq = 0;
  /** A tick, the person's keys and look sent first. */
  const tick = (keys = 0, yaw = EAST) => {
    asleep.forEach(f => (f.state.down = 999));
    room.receive(c, input(seq++ & 0xffff, keys, yaw));
    room.tick();
  };
  /** Ticks up to `n` until `done`: the ticks it took, or -1. */
  const until = (done: () => boolean, n: number, keys = 0, yaw = EAST): number => {
    for (let k = 0; k < n; k++) {
      if (done()) {
        return k;
      }
      tick(keys, yaw);
    }
    return done() ? n : -1;
  };
  const put = (p: P, x: number, z: number) =>
    Object.assign(p.state, { x, y: 1, z, vx: 0, vy: 0, vz: 0 });
  /** The person gets in at the wheel. */
  const wheel = () => {
    put(me, car.x, car.z - 2);
    tick(KEY.USE);
    tick();
    expect(car.driver).toBe(me.info.id);
  };
  return { room, me, mates, foes, car, asleep, tick, until, put, wheel };
};

describe('Room: a bot rides beside a mate at the wheel', () => {
  it("walks to a person's car going its way, takes seat 1, and gets out near its goal", () => {
    const { mates, car, until, put, wheel } = field();
    const [b] = mates;
    wheel();
    // 8 m off the car's side, 210 m from blue's flag, which it goes for: the car faces it.
    put(b, car.x, car.z + 8);
    expect(until(() => car.rider === b.info.id, 300)).toBeGreaterThanOrEqual(0);
    expect(b.state.mode).toBe(MODE.RIDE);
    expect(car.driver).not.toBe(b.info.id);
    // Driven east to blue's flag: it rides, and gets out within LIFT.END of it.
    expect(until(() => car.x > 0, 600, KEY.FORWARD)).toBeGreaterThan(0);
    expect(car.rider).toBe(b.info.id);
    expect(until(() => car.rider !== b.info.id, 900, KEY.FORWARD)).toBeGreaterThan(0);
    expect(flat(car, 150, 0)).toBeLessThan(LIFT.END + 2);
    expect(b.state.mode).not.toBe(MODE.RIDE);
    until(() => false, 1);
    expect(liftOf(b).seated).toBe(false);
  });

  it("takes seat 1 of a bot's car too: the bot drives, it rides", () => {
    const { car, mates, tick, until, put } = field(6);
    const [a, b] = mates;
    put(a, car.x, car.z - 2);
    board(a.state, car, 0);
    put(b, car.x + 1, car.z + 2.5);
    expect(until(() => car.rider === b.info.id, 120)).toBeGreaterThanOrEqual(0);
    expect(car.driver).toBe(a.info.id);
    tick();
    expect(b.state.mode).toBe(MODE.RIDE);
  });

  it('fires its own gun at a foe in sight from the seat, and never takes the wheel', () => {
    const { car, mates, foes, asleep, until, put, wheel } = field();
    const [b] = mates;
    wheel();
    put(b, car.x, car.z + 4);
    expect(until(() => car.rider === b.info.id, 300)).toBeGreaterThanOrEqual(0);
    // Its pistol loaded (the field has no rack), a blue bot wakes 25 m ahead.
    b.state.ammo = 30;
    const [f] = foes;
    asleep.delete(f);
    f.state.down = 0;
    put(f, car.x + 25, car.z + 5);
    const shots = b.state.shots;
    expect(until(() => b.state.shots !== shots, 200)).toBeGreaterThan(0);
    expect(b.state.mode).toBe(MODE.RIDE);
    expect(car.rider).toBe(b.info.id);
  });

  it('carries the flag home in seat 1 and captures it on foot', () => {
    const { room, car, mates, until, put, wheel } = field();
    const [b] = mates;
    // The car 100 m east of red's flag, its nose to it; red's bot holds blue's flag beside it.
    Object.assign(car, { x: -50, yaw: WEST });
    wheel();
    put(b, car.x + 1, car.z + 6);
    room['ctf'].flags[TEAM.BLUE] = {
      ...room['ctf'].flags[TEAM.BLUE],
      state: FLAG.CARRIED,
      by: b.info.id,
    };
    expect(until(() => car.rider === b.info.id, 300, 0, WEST)).toBeGreaterThanOrEqual(0);
    expect(until(() => car.rider !== b.info.id, 900, KEY.FORWARD, WEST)).toBeGreaterThan(0);
    expect(flat(car, -150, 0)).toBeLessThan(LIFT.END + 2);
    expect(until(() => room['ctf'].score[TEAM.RED] === 1, 600, 0, WEST)).toBeGreaterThan(0);
  });

  it('is down with the wreck, then goes its way on foot again', () => {
    const { room, car, mates, foes, until, put, wheel } = field();
    const [b] = mates;
    wheel();
    put(b, car.x, car.z + 4);
    expect(until(() => car.rider === b.info.id, 300)).toBeGreaterThanOrEqual(0);
    room['wreck'](car, foes[0].info.id, TEAM.BLUE);
    until(() => false, 2);
    expect(car.rider).toBe(NOBODY);
    expect(b.state.mode).not.toBe(MODE.RIDE);
    expect(until(() => !b.state.down, 900)).toBeGreaterThanOrEqual(0);
    until(() => false, 30);
    expect(liftOf(b).seated).toBe(false);
    expect(b.bot!.view().why).not.toBe('lift');
    expect(b.bot!.view().path.length).toBeGreaterThan(0);
  });

  it("boards no foe's car, nor a ship", () => {
    const { room, car, mates, foes, until, put } = field();
    const [b] = mates;
    const [f] = foes;
    put(f, car.x, car.z - 2);
    board(f.state, car, 0);
    put(b, car.x + 1, car.z + 2.5);
    expect(until(() => car.rider !== NOBODY, 300)).toBe(-1);
    expect(b.state.mode).not.toBe(MODE.RIDE);
    // The room offers no ship to ride in, a mate at its controls or not.
    const [m] = mates;
    Object.assign(car, { ship: true, driver: NOBODY });
    put(m, car.x, car.z + 2);
    expect(room.liftOf(m as never)).toBeUndefined();
  });
});
