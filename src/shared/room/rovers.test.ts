import { describe, expect, it } from 'vitest';
import { HP_MAX } from '../constants/health';
import { TICK_HZ } from '../constants/core';
import { BOLT, BOLT_HP, BOLT_SPEED } from '../constants/guns';
import { respawn, stumble } from '../physics';
import { encodeInput } from '../protocol/input';
import { Room } from '../room';
import { ROVER } from '../rover/constants';
import { seat } from '../rover/seats';
import { solid } from '../rover/geometry';
import { KEY, MODE, NOBODY } from '../types';
import type { PlayerState, Rover } from '../types';
import { build } from '../world';
import type { WorldDef } from '../world';
import { ARENA, input, join, roster, snap, ticks } from '../../../test/room';
import { loaded } from '../../../test/loaded';
import type { Peer } from '../../../test/room';

describe('Room: the rovers', () => {
  const EAST = (3 * Math.PI) / 2;
  /** ARENA with a rover 2 m east of each team's first spawn, its nose to the east. */
  const LOT: WorldDef = {
    ...ARENA,
    rovers: [
      [6, 1, 4, EAST],
      [66, 1, 4, EAST],
    ],
  };
  const lot = build(LOT);
  const who = (room: Room, c: Peer) => room['peers'].get(c)!;
  const st = (room: Room, c: Peer): PlayerState => who(room, c).state;
  const cars = (room: Room): Rover[] => room['rovers'];
  /** Per peer, the next seq. */
  const seqs = new Map<Peer, number>();
  /** `n` inputs of a peer, a tick after each. */
  const send = (room: Room, c: Peer, keys = 0, n = 1, yaw = EAST): void => {
    for (let k = 0; k < n; k++) {
      const seq = seqs.get(c) ?? 0;
      seqs.set(c, seq + 1);
      room.receive(c, input(seq, keys, yaw));
      room.tick();
    }
  };
  /** A press of USE, and its release. */
  const use = (room: Room, c: Peer): void => {
    send(room, c, KEY.USE);
    send(room, c);
  };
  /** Stands a player `dx` m east of rover 0's parking place. */
  const stand = (room: Room, c: Peer, dx = -2, dz = 0): void => {
    Object.assign(st(room, c), { x: 6 + dx, y: 1, z: 4 + dz, vx: 0, vz: 0 });
  };
  /** Ann (red, id 0) at the wheel of rover 0. */
  const driven = (def = LOT) => {
    const room = new Room({}, def);
    const a = join(room, 'Ann');
    use(room, a);
    return { room, a, r: cars(room)[0] };
  };

  it('boards the nearest rover on a press of USE, once however long it is held', () => {
    const room = new Room({}, LOT);
    const a = join(room, 'Ann');
    send(room, a, 0, 3);
    expect(st(room, a).mode).toBe(MODE.GROUND);
    send(room, a, KEY.USE);
    expect(st(room, a).mode).toBe(MODE.RIDE);
    expect(cars(room).map(r => r.driver)).toEqual([0, NOBODY]);
    // Held on: he stays in.
    send(room, a, KEY.USE, 30);
    expect(st(room, a).mode).toBe(MODE.RIDE);
    expect(cars(room)[0].driver).toBe(0);
    // Let go and pressed again: out, beside it.
    send(room, a);
    send(room, a, KEY.USE);
    expect(st(room, a).mode).not.toBe(MODE.RIDE);
    expect(cars(room)[0].driver).toBe(NOBODY);
    expect(Math.abs(st(room, a).z - cars(room)[0].z)).toBeGreaterThan(ROVER.RB);
    // Too far from any rover, a press does nothing.
    send(room, a);
    Object.assign(st(room, a), { x: 6, z: 4 + ROVER.ENTER_R + 0.5 });
    use(room, a);
    expect(st(room, a).mode).not.toBe(MODE.RIDE);
  });

  it('updates cached vehicle solids when a ship moves or turns', () => {
    const room = new Room({ map: 'tranquility' });
    const a = join(room, 'Ann');
    const state = st(room, a);
    const fleet = room['rovers'];
    const ship = fleet.find(r => r.ship)!;
    for (const change of [
      () => {},
      () => {
        ship.x += 3;
      },
      () => {
        ship.y += 2;
      },
      () => {
        ship.z -= 1;
      },
      () => {
        ship.yaw += 0.3;
      },
      () => {
        ship.pitch += 0.2;
      },
      () => {
        ship.roll -= 0.1;
      },
      () => {
        ship.wreck = 1;
        state.down = 1;
      },
    ]) {
      change();
      expect(room['solids'](state)).toEqual(solid(fleet, state));
    }
  });

  it("takes the rider's seat when the wheel is taken, and nothing when both are", () => {
    const { room } = driven();
    const [b, c] = [join(room, 'Bob'), join(room, 'Cid')];
    stand(room, b);
    use(room, b);
    expect(cars(room)[0]).toMatchObject({ driver: 0, rider: 1 });
    expect(st(room, b).mode).toBe(MODE.RIDE);
    stand(room, c);
    use(room, c);
    expect(cars(room)[0]).toMatchObject({ driver: 0, rider: 1 });
    expect(st(room, c).mode).toBe(MODE.GROUND);
    // The rider gets out on his own press; the driver stays.
    use(room, b);
    expect(cars(room)[0]).toMatchObject({ driver: 0, rider: NOBODY });
    expect(st(room, b).mode).not.toBe(MODE.RIDE);
  });

  it("drives it with the driver's inputs and leaves a driverless one to the tick", () => {
    const { room, a, r } = driven();
    const far = cars(room)[1];
    ticks(room, 30);
    const still = { ...r };
    // No input, no step: the driven rover waits for its driver whatever the ticks.
    ticks(room, 60);
    expect(r).toEqual(still);
    // His inputs alone move it, with no tick between them.
    for (let k = 0; k < 5; k++) {
      room.receive(a, input(100 + k, KEY.FORWARD, EAST));
    }
    expect(r.x).toBeGreaterThan(still.x);
    expect(r.vx).toBeGreaterThan(0.5);
    send(room, a, KEY.FORWARD, 60);
    expect(r.x).toBeGreaterThan(still.x + 3);
    // The other one, pushed with nobody in it, rolls on the ticks and brakes to a stop.
    far.vx = 5;
    ticks(room, 10);
    expect(far.x).toBeGreaterThan(66.3);
    ticks(room, 120);
    expect(Math.abs(far.vx)).toBeLessThan(0.01);
  });

  it('carries the rider with the rover, and lets him shoot', () => {
    const { room, a, r } = driven();
    const b = join(room, 'Bob');
    stand(room, b);
    use(room, b);
    Object.assign(st(room, b), loaded({ ammo: 10 }));
    send(room, a, KEY.FORWARD, 90);
    expect(r.x).toBeGreaterThan(12);
    const sat = { ...st(room, b) };
    seat(sat, r, 1);
    expect(st(room, b)).toMatchObject({ x: sat.x, y: sat.y, z: sat.z, mode: MODE.RIDE });
    // His own inputs turn his look and work his gun, and leave his body on the seat. They carry
    // the tick he saw (no lag): a view-less shot is flown on PLASMA_LAG ticks at once, which
    // spends a ball's whole GUN_RANGE at PLASMA_SPEED.
    for (const keys of [KEY.FIRE | KEY.FORWARD, KEY.FORWARD]) {
      const seq = seqs.get(b)!;
      seqs.set(b, seq + 1);
      room.receive(b, encodeInput({ seq, keys, yaw: 1, pitch: 0, view: room.ticks }));
      room.tick();
    }
    expect(st(room, b)).toMatchObject({ shots: 1, ammo: 9, x: sat.x, z: sat.z });
    expect(st(room, b).yaw).toBeCloseTo(1, 3);
    expect(room['balls']).toHaveLength(1);
  });

  it("does not fire the driver's own gun, but the rover's two lasers, a salvo each GUN_COOL inputs", () => {
    const { room, a } = driven();
    Object.assign(st(room, a), loaded({ ammo: 10 }));
    send(room, a, KEY.FIRE, 1);
    expect(st(room, a)).toMatchObject({ shots: 0, ammo: 10, charge: 0 });
    const balls = () => room['balls'].filter(b => !b.burst);
    expect(balls()).toHaveLength(2);
    expect(balls().every(b => b.power === BOLT && b.by === 0)).toBe(true);
    expect(new Set(balls().map(b => b.id)).size).toBe(2);
    // Held: nothing more until the cooldown is over, then the next salvo, named apart.
    send(room, a, KEY.FIRE, ROVER.GUN_COOL - 1);
    expect(balls()).toHaveLength(2);
    send(room, a, KEY.FIRE, 1);
    expect(balls()).toHaveLength(4);
    expect(new Set(balls().map(b => b.id)).size).toBe(4);
    // Let go: no more, and they fly at BOLT_SPEED.
    const [b] = balls();
    const x = b.x;
    send(room, a, 0, 6);
    expect(balls().length).toBeLessThanOrEqual(4);
    expect(Math.hypot(b.x - x, 0)).toBeGreaterThan((5 * BOLT_SPEED * Math.abs(b.dx)) / TICK_HZ);
  });

  it("takes BOLT_HP from an enemy with each of the rover's bolts, and spares a teammate", () => {
    const { room, a, r } = driven();
    const b = join(room, 'Bob');
    const c = join(room, 'Cid');
    // Bob (blue) and Cid (red) where the beams cross, east of the rover.
    const feet = { y: 1, vx: 0, vz: 0 };
    Object.assign(st(room, b), feet, { x: r.x + ROVER.GUN_AIM - 4, z: r.z });
    Object.assign(st(room, c), feet, { x: r.x + ROVER.GUN_AIM - 8, z: r.z });
    expect(who(room, b).info.team).not.toBe(who(room, a).info.team);
    expect(who(room, c).info.team).toBe(who(room, a).info.team);
    send(room, a, KEY.FIRE, 1);
    send(room, a, 0, 40);
    // Two bolts in him, BOLT_HP each: not the rifle's graze.
    expect(st(room, b).hp).toBe(HP_MAX - 2 * BOLT_HP);
    expect(st(room, c).hp).toBe(HP_MAX);
    expect(st(room, a).hits).toBe(2);
  });

  it('frees the seat when the occupant leaves, goes down, respawns or disconnects', () => {
    const board = () => {
      const { room, a, r } = driven();
      const b = join(room, 'Bob');
      stand(room, b);
      use(room, b);
      expect(r).toMatchObject({ driver: 0, rider: 1 });
      return { room, a, b, r };
    };
    // Leaves.
    let { room, a, b, r } = board();
    use(room, a);
    expect(r).toMatchObject({ driver: NOBODY, rider: 1 });
    // Goes down: in the air where he sat, with the rover's speed.
    ({ room, a, b, r } = board());
    send(room, a, KEY.FORWARD, 60);
    room['harm'](who(room, a), HP_MAX);
    expect(r).toMatchObject({ driver: NOBODY, rider: 1 });
    expect(st(room, a).mode).toBe(MODE.AIR);
    expect(st(room, a).down).toBeGreaterThan(0);
    expect(st(room, a).vx).toBe(r.vx);
    room['harm'](who(room, b), HP_MAX);
    expect(r.rider).toBe(NOBODY);
    // Respawns, or is thrown off by a stumble: off the rover at the next pass.
    ({ room, a, b, r } = board());
    respawn(st(room, b), lot, 1);
    stumble(st(room, a), 0, 1);
    room.tick();
    expect(r).toMatchObject({ driver: NOBODY, rider: NOBODY });
    expect(st(room, b)).toMatchObject({ mode: MODE.GROUND, x: 64 });
    // Disconnects.
    ({ room, a, b, r } = board());
    room.disconnect(a);
    expect(r).toMatchObject({ driver: NOBODY, rider: 1 });
    room.disconnect(b);
    expect(cars(room)[0].rider).toBe(NOBODY);
  });

  it("does not seat a new joiner who takes a leaver's id", () => {
    const { room, a, r } = driven();
    const b = join(room, 'Bob');
    send(room, a, KEY.FORWARD, 30);
    room.disconnect(a);
    const c = join(room, 'Cid');
    expect(roster(c).you).toBe(0);
    expect(r.driver).toBe(NOBODY);
    expect(st(room, c).mode).toBe(MODE.GROUND);
    ticks(room, 120);
    const at = r.x;
    send(room, c, KEY.FORWARD, 30);
    expect(r.x).toBe(at);
    expect(st(room, c).x).toBeGreaterThan(4.5);
    expect(snap(b).rovers![0].driver).toBe(NOBODY);
  });
});
