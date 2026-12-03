import { describe, expect, it } from 'vitest';
import { BEACH, DECKS, HULL, ZED } from './beach';
import { encodeInput } from './protocol/input';
import { Room } from './room';
import { drive } from './rover/drive';
import { park } from './rover/park';
import { KEY } from './types';
import { Valet, roadOf } from './valet';
import { build } from './world';
import type { Conn, PlayerState, Rover } from './types';

const MID = ZED / 2;
/** Landfall's gallery floor, the middle section's upper deck. */
const GALLERY = HULL.axis[1] + DECKS[1];

/** A tranquility room with a human standing still and `bots` bots, run a tick at a time. */
const match = (n: number) => {
  const room = new Room({ map: 'tranquility', bots: n });
  const c: Conn = { send: () => {} };
  room.connect(c);
  room.receive(c, JSON.stringify({ t: 'join', name: 'me' }));
  const r = room as unknown as {
    peers: Map<Conn, { info: { id: number }; state: PlayerState; bot?: unknown } | null>;
    rovers: Rover[];
    ticks: number;
  };
  let seq = 0;
  const tick = () => {
    room.receive(c, encodeInput({ seq: seq++ & 0xffff, keys: 0, yaw: 0, pitch: 0, view: r.ticks }));
    room.tick();
  };
  const bots = () => [...r.peers.values()].filter(p => p && p.bot);
  return { r, tick, bots };
};

describe('a bot and a rover', () => {
  it('drives one now and then on a long way, but not every bot every time', () => {
    const { r, tick, bots } = match(8);
    const drivers = new Set<number>();
    for (let k = 0; k < 60 * 120; k++) {
      tick();
      for (const v of r.rovers) {
        if (!v.ship && v.driver !== 255) {
          drivers.add(v.driver);
        }
      }
    }
    expect(drivers.size).toBeGreaterThan(0);
    expect(drivers.size).toBeLessThan(bots().length);
  });
});

describe("a bot's ride over Landfall's wreck (the user, 2026-11-30)", () => {
  it("takes the road from its camp's buggy up its wing, through the gallery and down the other to the other base, both teams", () => {
    const world = build(BEACH);
    for (const team of [0, 1]) {
      const cars = park(world);
      const car = cars[team];
      const goal = world.def.teams[1 - team].base;
      const road = roadOf(world, car, goal);
      expect(road, `team ${team}`).toBeDefined();
      const valet = new Valet();
      valet.start(0, road);
      // On the centre line it is in the gallery: on its floor, under the back, inside the tears.
      let across: number[] | undefined;
      let out = -1;
      for (let t = 0; t < 15 * 60; t++) {
        const i = valet.drive(car, [goal], world, t);
        if (i.keys & KEY.USE) {
          out = t;
          break;
        }
        const z = car.z;
        drive(car, { seq: 0, keys: i.keys, yaw: i.yaw, pitch: i.pitch }, world, cars);
        if ((z - MID) * (car.z - MID) <= 0) {
          across = [car.x, car.y];
        }
      }
      expect(out, `team ${team}`).toBeGreaterThan(0);
      expect(Math.hypot(car.x - goal[0], car.z - goal[2])).toBeLessThan(8);
      expect(across, `team ${team}`).toBeDefined();
      const [x, y] = across!;
      expect(x).toBeGreaterThan(64);
      expect(x).toBeLessThan(71);
      expect(y).toBeGreaterThan(GALLERY);
      expect(y).toBeLessThan(GALLERY + 2);
      expect(car.hp).toBe(10);
    }
  });
});
