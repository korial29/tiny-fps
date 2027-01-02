import { describe, expect, it } from 'vitest';
import * as ride from '../../test/ride';
import { box, land } from '../../test/slope';
import { duo } from '../../test/teams';
import { BOLT_GRAZE } from './constants/guns';
import { ORBIT, TICK_HZ, VEHICLE } from './constants/core';
import { MOON } from './moon';
import { move } from './physics';
import { decodeSnapshot } from './protocol/decode';
import { encodeInput } from './protocol/input';
import { Room } from './room';
import { drive } from './rover/drive';
import { hull, hulls } from './rover/geometry';
import { nearby } from './rover/seats';
import { park } from './rover/park';
import { SHIP } from './ship/constants';
import { altitude, limits, pilot } from './ship/pilot';
import { dock } from './ship/bodies';
import { point } from './ship/axes';
import { reach, struck } from './ship/hits';
import { KEY, MODE, NOBODY } from './types';
import type { Conn, Input, PlayerState, Rover } from './types';
import { build } from './world';
import type { Spawn, World } from './world';

const EAST = (3 * Math.PI) / 2;
/** A flat land (bound 300 m round the origin) with a ship at rest on (0, 0), its nose to the east. */
const field = (brushes = [] as ReturnType<typeof box>[], ships: Spawn[] = [[0, 0, 0, EAST]]) =>
  build({ ...land(undefined, brushes).def, ships });

const keys = (k: number, yaw = EAST, pitch = 0): Input => ({ keys: k, yaw, pitch, seq: 0 });
/** `n` steps of the stick, or with nobody at it. */
const fly = (r: Rover, w: World, n: number, i?: Input) => {
  for (let k = 0; k < n; k++) {
    pilot(r, i, w);
  }
};
const speed = (r: Rover) => Math.hypot(r.vx, r.vy, r.vz);

describe('a ship in flight (pilot)', () => {
  it('rests on its skids on the pad with nobody aboard, and is solid to a player on foot', () => {
    const w = field();
    const [r] = park(w);
    expect(r).toMatchObject({ ship: true, hp: VEHICLE.HP, wreck: 0, nades: SHIP.MISSILES });
    expect(r.y).toBeCloseTo(SHIP.DROP, 6);
    fly(r, w, 120);
    expect(r.y).toBeCloseTo(SHIP.DROP, 3);
    expect([r.x, r.z, r.steer]).toEqual([0, 0, -1]);
    // A runner walking into its flank stops at the hull.
    const p = { ...MOON_PLAYER, x: 0, y: 0, z: 6 };
    for (let k = 0; k < 120; k++) {
      move(p, { keys: KEY.FORWARD, yaw: 0, pitch: 0, seq: k }, w, 0, [hull(r)]);
    }
    expect(p.z).toBeGreaterThan(SHIP.R);
  });

  it('takes off on Space, hovers with no key held, and lands on C', () => {
    const w = field();
    const [r] = park(w);
    fly(r, w, 90, keys(KEY.JUMP));
    expect(r.y).toBeGreaterThan(8);
    expect(r.steer).toBe(0);
    fly(r, w, 240, keys(0));
    const y = r.y;
    fly(r, w, 120, keys(0));
    expect(Math.abs(r.y - y)).toBeLessThan(0.01);
    fly(r, w, 600, keys(KEY.CROUCH));
    expect(r.y).toBeCloseTo(SHIP.DROP, 3);
    expect(r.steer).toBe(-1);
  });

  it('flies where the look points: the nose turns to the yaw and pitch, thrust goes along it to the top speed', () => {
    const w = field();
    const [r] = park(w);
    fly(r, w, 60, keys(KEY.JUMP));
    // North (yaw 0 looks to -z), nose up a little.
    fly(r, w, 300, keys(KEY.FORWARD, 0, 0.3));
    expect(Math.min(r.yaw, 2 * Math.PI - r.yaw)).toBeLessThan(0.01);
    expect(r.pitch).toBeCloseTo(0.3, 2);
    expect(r.vz).toBeLessThan(-30);
    expect(r.vy).toBeGreaterThan(10);
    expect(speed(r)).toBeLessThanOrEqual(SHIP.VMAX + 0.01);
    // Shift boosts past it (back south: the edge is 264 m north).
    fly(r, w, 420, keys(KEY.FORWARD | KEY.SPRINT, Math.PI, -0.1));
    expect(speed(r)).toBeGreaterThan(SHIP.VMAX * 1.3);
  });

  it('banks into a turn and levels out of it', () => {
    const w = field();
    const [r] = park(w);
    fly(r, w, 60, keys(KEY.JUMP));
    // A turn to the left: the left side goes down (roll < 0).
    fly(r, w, 20, keys(KEY.FORWARD, EAST + 1.2));
    expect(r.roll).toBeLessThan(-0.2);
    fly(r, w, 240, keys(KEY.FORWARD, EAST + 1.2));
    expect(Math.abs(r.roll)).toBeLessThan(0.01);
  });

  it('never climbs past the ceiling: the climb fades under it, a push brings it back down', () => {
    const w = field();
    const [r] = park(w);
    let top = 0;
    for (let k = 0; k < 60 * TICK_HZ; k++) {
      pilot(r, keys(KEY.JUMP | KEY.FORWARD | KEY.SPRINT, EAST, SHIP.PMAX), w);
      top = Math.max(top, r.y);
    }
    expect(top).toBeLessThanOrEqual(SHIP.CEIL + SHIP.OVER);
    expect(r.y).toBeGreaterThan(SHIP.CEIL - SHIP.WARN);
    expect(r.y).toBeLessThan(SHIP.CEIL + 1);
    expect(limits(r, w)[0]).toBeGreaterThan(0.9);
  });

  it('climbs out of the crater into space, up to the top of ORBIT', () => {
    expect(SHIP.CEIL).toBe(ORBIT.TOP);
    expect(SHIP.CEIL + SHIP.OVER).toBeLessThan(1024);
    expect(SHIP.CEIL).toBeGreaterThan(ORBIT.SEAM + 500);
  });

  it('is drawn and shown at its own height through the whole fade of the ground into the globe, at ORBIT.ALT at the top', () => {
    // The user, 2027-01-02: the globe went faster than the base while both showed.
    for (let y = 0; y <= ORBIT.SEAM + ORBIT.FADE; y += 0.5) {
      expect(altitude(y)).toBe(y);
    }
    expect(altitude(ORBIT.TOP)).toBeCloseTo(ORBIT.ALT, 0);
    expect(altitude(ORBIT.TOP + 12)).toBeCloseTo(ORBIT.ALT, 0);
  });

  it('is drawn ever faster past the fade, with no jump in speed', () => {
    const D = 0.01;
    const speed = (y: number) => (altitude(y + D) - altitude(y)) / D;
    const free = ORBIT.SEAM + ORBIT.FADE;
    expect(speed(free)).toBeCloseTo(1, 1);
    for (let y = free - 5; y < ORBIT.TOP - 1; y += 0.5) {
      // Rising, and from one half metre to the next by a few per cent at most.
      expect(speed(y + 0.5)).toBeGreaterThanOrEqual(speed(y) - 1e-6);
      expect(speed(y + 0.5) / speed(y)).toBeLessThan(1.05);
    }
  });

  it('never leaves the crater: the way out fades near its edge, a push brings it back in', () => {
    const w = field();
    const [r] = park(w);
    fly(r, w, 120, keys(KEY.JUMP));
    let far = 0;
    for (let k = 0; k < 40 * TICK_HZ; k++) {
      pilot(r, keys(KEY.FORWARD | KEY.SPRINT, EAST), w);
      far = Math.max(far, r.x);
    }
    const edge = SHIP.EDGE * 300;
    expect(far).toBeLessThanOrEqual(edge + SHIP.OVER);
    expect(r.x).toBeGreaterThan(edge - SHIP.WARN);
    expect(r.x).toBeLessThan(edge + 2);
    expect(limits(r, w)[1]).toBeGreaterThan(0.9);
    // Inside, no warning.
    expect(limits({ x: 0, y: 30, z: 0 }, w)).toEqual([0, 0]);
  });

  it('stops on a wall and under a roof, as a solid', () => {
    // A wall 30 m east, and a slab 6 m over the ground from 35 m west on.
    const w = field([box([30, 0, -20], [32, 40, 20]), box([-120, 6, -10], [-35, 7, 10])]);
    const [r] = park(w);
    fly(r, w, 30, keys(KEY.JUMP));
    fly(r, w, 300, keys(KEY.FORWARD, EAST));
    expect(r.x).toBeLessThan(30 - SHIP.R + 0.01);
    // Low under the slab, then up into it: its top stays under the slab's bottom.
    const [s] = park(w);
    fly(s, w, 150, keys(KEY.BACK, EAST));
    expect(s.x).toBeLessThan(-40);
    fly(s, w, 120, keys(KEY.JUMP, EAST));
    expect(s.y - SHIP.DROP + SHIP.H).toBeLessThanOrEqual(6.001);
    expect(s.y).toBeGreaterThan(SHIP.DROP + 1);
  });

  it('falls to the ground with nobody at the stick, and drive() flies it as a ship', () => {
    const w = field();
    const [r] = park(w);
    fly(r, w, 120, keys(KEY.JUMP));
    const flown = { ...r };
    fly(r, w, 60 * TICK_HZ);
    expect(r.y).toBeCloseTo(SHIP.DROP, 3);
    drive(flown, undefined, w);
    const again = { ...flown };
    pilot(again, undefined, w);
    drive(flown, undefined, w);
    expect(flown).toEqual(again);
  });

  it('is hit by a shot along the hull, and by none over it or short of it', () => {
    const [r] = dock([[0, 0, 0, EAST]]);
    expect(struck(r, [-30, SHIP.DROP, 0], [1, 0, 0], 100)).toBeCloseTo(30 - 4.5 - SHIP.HIT, 3);
    expect(struck(r, [-30, 20, 0], [1, 0, 0], 100)).toBe(Infinity);
    expect(struck(r, [-30, SHIP.DROP, 0], [1, 0, 0], 20)).toBe(Infinity);
  });

  it('falls to the ground as a wreck, its engines off, where the tick takes it', () => {
    const w = field();
    const [r] = park(w);
    fly(r, w, 120, keys(KEY.JUMP));
    fly(r, w, 60, keys(KEY.FORWARD));
    expect(r.y).toBeGreaterThan(10);
    Object.assign(r, { hp: 0, wreck: VEHICLE.WRECK, driver: NOBODY });
    const [x, y] = [r.x, r.y];
    fly(r, w, 3 * TICK_HZ);
    // It keeps its way and comes down.
    expect(r.x).toBeGreaterThan(x + 1);
    expect(r.y).toBeLessThan(y);
    fly(r, w, 20 * TICK_HZ);
    expect(r.y).toBeCloseTo(SHIP.DROP, 3);
    // Nobody gets in, and it is in the way like any hull.
    expect(nearby(r, { x: r.x, y: 0, z: r.z + 2 })).toBe(false);
    expect(hull(r).h).toBe(SHIP.H);
  });

  it('stands on each pad of Tranquility, nose to the other base', () => {
    // Two a team (the user, 2026-11-20): red's, then blue's.
    const ships = park(build(MOON)).filter(r => r.ship);
    expect(ships.map(r => [r.x, r.z])).toEqual([
      [40, 220],
      [13.5, 220],
      [40, 60],
      [13.5, 60],
    ]);
    for (const [k, r] of ships.entries()) {
      expect(r.yaw).toBeCloseTo(k < 2 ? 0 : Math.PI, 6);
    }
  });
});

/** A player on foot, standing still: what move() needs. */
const MOON_PLAYER = {
  ...({} as PlayerState),
  id: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  yaw: 0,
  pitch: 0,
  mode: MODE.GROUND,
  ground: true,
  t: 0,
  edge: 0,
  held: 0,
  jumps: 1,
  airDash: 1,
  dash: 0,
  coyote: 0,
  buffer: 0,
  stun: 0,
  ev: 0,
  fall: 0,
} as PlayerState;

describe('Room: the ships', () => {
  /** A flat land with red's spawn by a ship at the origin, blue's 120 m north by another. */
  const W = build({
    ...land().def,
    teams: duo([[4, 0, 0, EAST]], [[4, 0, -120, EAST]]),
    ships: [
      [0, 0, 0, EAST],
      [0, 0, -120, EAST],
    ],
  });
  const peer = () => {
    const c: Conn & { bins: ArrayBuffer[] } = {
      bins: [],
      send: d => typeof d !== 'string' && c.bins.push(d),
    };
    return c;
  };
  const seqs = new Map<Conn, number>();
  const send = (room: Room, c: Conn, k = 0, n = 1, yaw = EAST, pitch = 0) => {
    for (let i = 0; i < n; i++) {
      const seq = seqs.get(c) ?? 0;
      seqs.set(c, seq + 1);
      room.receive(c, encodeInput({ seq, keys: k, yaw, pitch }));
      room.tick();
    }
  };
  const use = (room: Room, c: Conn) => {
    send(room, c, KEY.USE);
    send(room, c);
  };
  const setup = () => {
    const room = new Room({}, W.def);
    const [a, b] = [peer(), peer()];
    for (const c of [a, b]) {
      room.connect(c);
      room.receive(c, JSON.stringify({ t: 'join', name: 'p' }));
    }
    const st = (c: Conn): PlayerState => room['peers'].get(c)!.state;
    const ships = (): Rover[] => room['rovers'];
    return { room, a, b, st, ships };
  };

  it('seats a pilot with E, one seat only, and lets him out beside the cockpit', () => {
    const { room, a, b, st, ships } = setup();
    use(room, a);
    expect(st(a).mode).toBe(MODE.RIDE);
    expect(ships()[0].driver).toBe(0);
    // Nobody rides along.
    Object.assign(st(b), { x: 3, y: 0, z: 2 });
    use(room, b);
    expect(st(b).mode).not.toBe(MODE.RIDE);
    expect(ships()[0].rider).toBe(NOBODY);
    // He takes off, and gets out in flight: he falls from where the cockpit is.
    send(room, a, KEY.JUMP, 60);
    const y = ships()[0].y;
    use(room, a);
    expect(st(a).mode).toBe(MODE.AIR);
    expect(st(a).y).toBeGreaterThan(y - SHIP.DROP - 0.5);
    expect(ships()[0].driver).toBe(NOBODY);
  });

  it('fires the lasers on a click and a missile on G, its missiles loading back', () => {
    const { room, a, ships } = setup();
    use(room, a);
    send(room, a, KEY.JUMP, 30);
    send(room, a, KEY.FIRE, 1);
    const balls = () => decodeSnapshot(a.bins.at(-1)!)!.balls ?? [];
    send(room, a, 0, 1);
    expect(balls().filter(b => b.power === 6).length).toBeGreaterThanOrEqual(2);
    send(room, a, KEY.SPECIAL, 1);
    expect(ships()[0].nades).toBe(SHIP.MISSILES - 1);
    // G held: one more each MISSILE_COOL inputs.
    send(room, a, KEY.SPECIAL, SHIP.MISSILE_COOL);
    expect(ships()[0].nades).toBe(SHIP.MISSILES - 2);
    send(room, a, 0, SHIP.RELOAD);
    expect(ships()[0].nades).toBe(SHIP.MISSILES - 1);
  });

  it("loses health to an enemy pilot's lasers, blows up with its pilot, falls, and is back on its pad", () => {
    const { room, a, b, st, ships } = setup();
    use(room, a);
    use(room, b);
    // Both up 20 m; blue's ship comes over, 40 m north of red's, and fires south at it.
    send(room, a, KEY.JUMP, 70);
    const [red, blue] = ships();
    Object.assign(blue, {
      x: red.x,
      y: red.y,
      z: red.z - 40,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.PI,
      pitch: 0,
    });
    let n = 0;
    while (red.hp! > 0 && n++ < 60 * TICK_HZ) {
      send(room, b, KEY.FIRE, 1, Math.PI);
      Object.assign(blue, { x: red.x, y: red.y, z: red.z - 40, vx: 0, vy: 0, vz: 0 });
    }
    // Every BOLT_GRAZE bolts on the hull took 1: twenty in all, ten salvos.
    expect(n).toBeGreaterThanOrEqual(((VEHICLE.HP * BOLT_GRAZE) / 2 - 1) * SHIP.GUN_COOL);
    expect(n).toBeLessThan(15 * SHIP.GUN_COOL);
    expect(red.hp).toBe(0);
    expect(red.wreck).toBeGreaterThan(VEHICLE.WRECK - 3);
    expect(red.driver).toBe(NOBODY);
    expect(st(a)).toMatchObject({ hp: 0, mode: MODE.AIR });
    expect(st(a).down).toBeGreaterThan(0);
    // The wreck falls where it is, with no seat, and is back whole on its pad 5 s after the blast.
    const y = red.y;
    for (let k = red.wreck! - 1; k > 0; k--) {
      room.tick();
    }
    expect(red.wreck).toBe(1);
    expect(red.y).toBeLessThan(y - 5);
    Object.assign(st(b), { x: red.x + 3, y: red.y - SHIP.DROP, z: red.z, mode: MODE.GROUND });
    blue.driver = NOBODY;
    use(room, b);
    expect(red.driver).toBe(NOBODY);
    expect(red).toMatchObject({ x: 0, z: 0, hp: VEHICLE.HP, wreck: 0, nades: SHIP.MISSILES });
    expect(red.y).toBeCloseTo(SHIP.DROP, 6);
  });

  it('does not let a flag carrier fly', () => {
    const { room, a, ships } = setup();
    room['ctf'].carrying = () => 0;
    use(room, a);
    expect(ships()[0].driver).toBe(NOBODY);
  });
});

describe('the ship, predicted against the room', () => {
  /** A flat land with the player's spawn at the origin and a ship 2.5 m east of it, its nose to the east. */
  const lot = build({
    ...land(undefined, [box([60, 0, -40], [64, 30, 40])]).def,
    teams: duo([[0, 0, 0, 0]], [[0, 0, 60, 0]]),
    ships: [[2.5, 0, 0, EAST]],
  });
  /** He gets in, takes off, flies about, into the wall, climbs, sinks and lands. */
  const flight = (): ride.Keys[] => {
    const out: ride.Keys[] = [];
    const add = (n: number, keys: number, yaw = EAST, pitch = 0) => {
      for (let k = 0; k < n; k++) {
        out.push({
          keys,
          yaw: yaw + Math.sin(out.length / 30) * 0.4,
          pitch: pitch + Math.sin(out.length / 17) * 0.2,
        });
      }
    };
    add(5, 0);
    add(3, KEY.USE);
    add(60, KEY.JUMP);
    add(240, KEY.FORWARD | KEY.SPRINT);
    add(60, KEY.LEFT | KEY.FORWARD, EAST + 0.8, 0.4);
    add(120, KEY.BACK | KEY.RIGHT, EAST - 0.5);
    add(300, KEY.CROUCH);
    return out;
  };

  it('replays the pilot and his ship to the bit, whatever the lag', () => {
    for (const [name, lag] of ride.LAGS) {
      const r = ride.drive(lot, flight(), lag);
      expect(r.differing, name).toEqual([]);
      expect(r.final, name).toEqual([]);
      expect(r.checked, name).toBeGreaterThan(50);
      expect(r.pred.riding(), name).toEqual({ rover: 0, seat: 0 });
    }
  });
  it('stops predicting the ship when the host blows it up in flight: the pilot falls as the host has him, the wreck is the host’s', () => {
    for (const [name, lag] of ride.LAGS) {
      let room: Room;
      const flying: boolean[] = [];
      const r = ride.drive(lot, flight(), lag, {
        setup: host => (room = host),
        each: (pred, _, k) => {
          if (k === 200) {
            // Its last hp goes in the host's next tick.
            const dock = room.dock.bind(room);
            room.dock = (r, i) => {
              room.dock = dock;
              room.hurt(r, VEHICLE.HP, 1, 1);
              dock(r, i);
            };
          }
          flying.push(!!pred.riding());
        },
      });
      expect(r.differing, name).toEqual([]);
      expect(r.final, name).toEqual([]);
      expect(r.checked, name).toBeGreaterThan(50);
      expect(flying[199], name).toBe(true);
      // Off the stick within his lag both ways, and never back on it.
      const out = flying.indexOf(false, 199);
      expect(out - 200, name).toBeLessThanOrEqual(20);
      expect(flying.slice(out).some(Boolean), name).toBe(false);
      expect(r.pred.riding(), name).toBeUndefined();
      // Five seconds on it is back on its pad, whole: the host's.
      const { x, y, z, hp, wreck, nades } = r.car;
      expect(r.pred.rovers(1e9, 1)[0], name).toMatchObject({ x, y, z, hp, wreck, nades });
      expect(r.car, name).toMatchObject({ hp: VEHICLE.HP, wreck: 0, driver: NOBODY, x: 2.5 });
    }
  });
});

// The user, 2026-11-12: the wings went through everything, and a crash did nothing.
describe('the wings and the crashes', () => {
  // Nose to the east (+x): the right wing is toward +z, a few metres behind the centre.
  it('takes the shots on its wings, out past the hull, and none beyond the tips or ahead of them', () => {
    const [r] = dock([[0, 0, 0, EAST]]);
    // Straight down onto each wing, 5 m out and 5 m back: on its top, a little under the centre.
    for (const z of [5, -5]) {
      const t = struck(r, [-5, 20, z], [0, -1, 0], 100);
      expect(t).toBeGreaterThan(20 - SHIP.DROP - 0.1);
      expect(t).toBeLessThan(20 - SHIP.DROP + 1);
      expect(reach(r, [-5, SHIP.DROP - 0.3, z])).toBe(0);
    }
    // Past the tip, ahead of the leading edge, short of the wing.
    expect(struck(r, [-5, 20, 7.6], [0, -1, 0], 100)).toBe(Infinity);
    expect(struck(r, [-1, 20, 5], [0, -1, 0], 100)).toBe(Infinity);
    expect(struck(r, [-5, 20, 5], [0, -1, 0], 10)).toBe(Infinity);
    // A shot along the span from the side meets the tip first.
    expect(struck(r, [-5.5, SHIP.DROP - 0.75, 30], [0, 0, -1], 100)).toBeCloseTo(30 - 6.4 - 0.1, 1);
  });

  it('stops a runner at a wing, which he can stand on', () => {
    const w = field();
    const [r] = park(w);
    fly(r, w, 60);
    // Walking east under the right wing, 4 m out: he stops at its trailing edge.
    const p = { ...MOON_PLAYER, x: -14, y: 0, z: 4 };
    for (let k = 0; k < 240; k++) {
      move(p, { keys: KEY.FORWARD, yaw: EAST, pitch: 0, seq: k }, w, 0, hulls(r));
    }
    expect(p.x).toBeLessThan(-5.4);
    expect(p.x).toBeGreaterThan(-8);
    // Dropped on the wing, he stands on it.
    const q = { ...MOON_PLAYER, x: -5, y: 3, z: 4, mode: MODE.AIR, ground: false };
    for (let k = 0; k < 120; k++) {
      move(q, { keys: 0, yaw: EAST, pitch: 0, seq: k }, w, 0, hulls(r));
    }
    expect(q.y).toBeGreaterThan(SHIP.DROP - 0.5);
  });

  it('stops its wing tip on a wall, not only its hull', () => {
    // A wall 8 m to the ship's right.
    const w = field([box([-30, 0, 8], [30, 40, 10])]);
    const [r] = park(w);
    fly(r, w, 30, keys(KEY.JUMP));
    fly(r, w, 300, keys(KEY.RIGHT));
    expect(r.z).toBeLessThan(8 - 5.6);
    expect(r.z).toBeGreaterThan(8 - 5.6 - 1.5);
  });

  it('keeps its wing tips out of the ground when it banks low over it', () => {
    const w = field();
    const [r] = park(w);
    fly(r, w, 20, keys(KEY.JUMP));
    fly(r, w, 240, keys(0));
    // Banked hard a metre over its hover height: the low tip would be far under the ground.
    for (const roll of [0.8, -0.8]) {
      Object.assign(r, { y: SHIP.DROP + 1, vy: 0, roll, wr: 0 });
      pilot(r, keys(0), w);
      for (const s of [-1, 1]) {
        for (const a of [-4.9, -6.1]) {
          expect(point(r, s * 6.4, -0.78, a)[1]).toBeGreaterThan(-0.01);
        }
      }
    }
    // It is not landed: it flies on.
    expect(r.steer).toBe(0);
  });

  it('stops on another vehicle, wings and all, and feels the jolt', () => {
    const w = field();
    const [r, o] = park({
      ...w,
      def: {
        ...w.def,
        ships: [
          [0, 0, 0, EAST],
          [40, 0, 0, EAST],
        ],
      },
    });
    fly(r, w, 30, keys(KEY.JUMP));
    fly(r, w, 240, keys(0));
    Object.assign(o, { y: r.y });
    const jolts: number[] = [];
    for (let k = 0; k < 300; k++) {
      pilot(r, keys(KEY.FORWARD), w, hulls(o), j => jolts.push(j));
    }
    // It stops behind the other ship's hull, and the stop at speed is a crash.
    expect(r.x).toBeLessThan(40 - 4.8);
    expect(Math.max(...jolts)).toBeGreaterThan(SHIP.CRASH);
  });

  it('crashes into a wall at speed, not when it lands on C or brushes a wall slowly', () => {
    const w = field([box([60, 0, -20], [62, 40, 20])]);
    const [r] = park(w);
    const jolts: number[] = [];
    const go = (n: number, i: Input) => {
      for (let k = 0; k < n; k++) {
        pilot(r, i, w, [], j => jolts.push(j));
      }
    };
    go(90, keys(KEY.JUMP));
    go(600, keys(KEY.CROUCH));
    expect(r.steer).toBe(-1);
    expect(jolts).toEqual([]);
    go(30, keys(KEY.JUMP));
    go(600, keys(KEY.FORWARD | KEY.SPRINT));
    expect(jolts.length).toBe(1);
    expect(jolts[0]).toBeGreaterThan(SHIP.VMAX);
  });
});

describe('Room: a ship that crashes', () => {
  it('loses health with the speed it hits a wall at, and blows up at full boost', () => {
    const W = build({
      ...land(undefined, [box([60, 0, -20], [62, 40, 20])]).def,
      teams: duo([[4, 0, 0, EAST]], [[4, 0, -120, EAST]]),
      ships: [[0, 0, 0, EAST]],
    });
    const room = new Room({}, W.def);
    const c: Conn = { send: () => {} };
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name: 'p' }));
    let seq = 0;
    const send = (k: number, n: number) => {
      for (let i = 0; i < n; i++) {
        room.receive(c, encodeInput({ seq: seq++, keys: k, yaw: EAST, pitch: 0 }));
        room.tick();
      }
    };
    const ship: Rover = room['rovers'][0];
    send(KEY.USE, 1);
    send(0, 1);
    expect(ship.driver).toBe(0);
    // From 30 m off the wall, plain thrust into it: some of its health.
    send(KEY.JUMP, 30);
    send(0, 240);
    Object.assign(ship, { x: 30, vx: 0, vz: 0 });
    send(KEY.FORWARD, 120);
    expect(ship.x).toBeGreaterThan(50);
    expect(ship.hp).toBeGreaterThan(3);
    expect(ship.hp).toBeLessThan(VEHICLE.HP);
    // From 120 m off it at full boost: a wreck, and its pilot down.
    Object.assign(ship, { x: -60, vx: 0, vz: 0 });
    send(KEY.FORWARD | KEY.SPRINT, 180);
    expect(ship.wreck).toBeGreaterThan(0);
    expect(room['peers'].get(c)!.state.down).toBeGreaterThan(0);
  });
});
