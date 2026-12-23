import { describe, expect, it } from 'vitest';
import { END_SCREEN, PLAYER_R, SNAP_EVERY, TICK_HZ } from '../constants/core';
import { HP_MAX } from '../constants/health';
import { MOON } from '../moon';
import { ARM } from '../protocol/arm';
import { FRAG } from '../protocol/text';
import { encodeInput } from '../protocol/input';
import { Room } from '../room';
import { ROVER } from '../rover/constants';
import { park } from '../rover/park';
import { seat } from '../rover/seats';
import { FLAG, KEY, MODE, NOBODY, TEAM } from '../types';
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
  const PARKED = park(lot);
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

  it('parks the rovers again on a new match, a new map and an empty room', () => {
    // An empty room.
    let { room, a } = driven();
    send(room, a, KEY.FORWARD, 60);
    expect(cars(room)).not.toEqual(PARKED);
    room.disconnect(a);
    expect(cars(room)).toEqual(PARKED);
    // A new match: everyone on foot at his spawn.
    room = new Room({ timeLimit: 1 }, LOT);
    a = join(room, 'Ann');
    use(room, a);
    send(room, a, KEY.FORWARD, 40);
    ticks(room, (END_SCREEN + 1) * TICK_HZ);
    expect(snap(a).over).toBe(false);
    expect(cars(room).map(r => [r.x, r.z, r.vx, r.driver])).toEqual(
      PARKED.map(r => [r.x, r.z, 0, NOBODY]),
    );
    expect(st(room, a)).toMatchObject({ mode: MODE.GROUND, x: 4, z: 4 });
    // A new map: its own rovers.
    use(room, a);
    room.receive(a, JSON.stringify({ t: 'map', map: 'tranquility' }));
    ticks(room, (END_SCREEN + 1) * TICK_HZ + SNAP_EVERY);
    expect(roster(a).map).toBe('tranquility');
    // Its rovers, then its ships on their pads.
    expect(snap(a).rovers!.map(r => [r.x, r.z, r.driver, !!r.ship])).toEqual([
      ...MOON.rovers!.map(([x, , z]) => [x, z, NOBODY, false]),
      ...MOON.ships!.map(([x, , z]) => [x, z, NOBODY, true]),
    ]);
    expect(st(room, a).mode).toBe(MODE.GROUND);
  });

  it('puts a rover that fell in the rille back on its spawn, its occupants at theirs', () => {
    const { room, a, r } = driven();
    // Capture the flag's lie their time first (respawn/).
    room.world.camps = false;
    const b = join(room, 'Bob');
    stand(room, b);
    use(room, b);
    // Over the edge of the slab.
    Object.assign(r, { x: 120, vx: 10 });
    for (let k = 0; k < 600 && (r.x !== PARKED[0].x || r.rider !== NOBODY); k++) {
      send(room, a, KEY.FORWARD);
    }
    ticks(room, 60);
    expect(r.x).toBe(PARKED[0].x);
    expect(r.z).toBe(PARKED[0].z);
    expect(r).toMatchObject({ driver: NOBODY, rider: NOBODY, vx: 0 });
    expect(st(room, a)).toMatchObject({ mode: MODE.GROUND, x: 4, y: 1, z: 4 });
    // Bob, id 1, at the blue spawn of his id.
    expect(st(room, b)).toMatchObject({ mode: MODE.GROUND, x: 64, y: 1, z: 12 });
  });

  it('lets the carrier ride, not drive, and gives no flag to a driver', () => {
    const room = new Room({}, LOT);
    const [a, b, c] = [join(room, 'Ann'), join(room, 'Bob'), join(room, 'Cid')];
    // Ann takes the blue flag on foot, then goes to the rover: the rider's seat, the wheel free.
    Object.assign(st(room, a), { x: 30, z: 4 });
    ticks(room, SNAP_EVERY);
    expect(snap(a).flags[TEAM.BLUE]).toMatchObject({ state: FLAG.CARRIED, by: 0 });
    stand(room, a);
    use(room, a);
    expect(cars(room)[0]).toMatchObject({ driver: NOBODY, rider: 0 });
    // With that seat taken, a second carrier gets nothing.
    room['ctf'].flags[TEAM.RED] = { ...room['ctf'].flags[TEAM.RED], state: FLAG.CARRIED, by: 1 };
    stand(room, b);
    use(room, b);
    expect(st(room, b).mode).toBe(MODE.GROUND);
    expect(cars(room)[0]).toMatchObject({ driver: NOBODY, rider: 0 });
    room['ctf'].reset();
    use(room, a);

    // Cid drives onto the blue flag's stand: it stays home. Ann, beside him, takes it.
    stand(room, c);
    use(room, c);
    expect(cars(room)[0].driver).toBe(2);
    Object.assign(cars(room)[0], { x: 30, z: 4 });
    send(room, c, 0, 20);
    expect(snap(a).flags[TEAM.BLUE].state).toBe(FLAG.HOME);
    Object.assign(st(room, a), { x: 30, z: 6.5 });
    send(room, a, KEY.USE);
    expect(cars(room)[0]).toMatchObject({ driver: 2, rider: 0 });
    send(room, c, 0, 4);
    expect(snap(a).flags[TEAM.BLUE]).toMatchObject({ state: FLAG.CARRIED, by: 0 });
  });

  it('runs an enemy over above the speed that kills, bruises him under it, spares a teammate, and does not slow the rover', () => {
    /** Ann drives east at `v` m/s into who stands 4 m ahead: Bob (blue) or Cid (red). Returns him, her and the rover. */
    const charge = (v: number, victim: 'Bob' | 'Cid' | 'none', keys: number = KEY.FORWARD) => {
      const { room, a, r } = driven();
      const [b, c] = [join(room, 'Bob'), join(room, 'Cid')];
      const p = victim === 'Bob' ? b : c;
      if (victim !== 'none') {
        stand(room, p, 4);
      }
      Object.assign(r, { vx: Math.fround(v) });
      send(room, a, keys, 40);
      const told = c.texts.filter(m => m.t === 'frag');
      return { foe: st(room, p), me: st(room, a), r: { ...r }, told };
    };
    const free = charge(ROVER.SPLAT_KILL + 3, 'none');
    const kill = charge(ROVER.SPLAT_KILL + 3, 'Bob');
    expect(kill.foe.down).toBeGreaterThan(0);
    expect(kill.foe.hp).toBe(0);
    expect(kill.me.hits).toBe(1);
    expect(kill.told).toEqual([
      { t: 'frag', by: 0, who: 1, how: FRAG.VEHICLE, arm: ARM.ROVER, n: 1, first: true },
    ]);
    // The rover is where it would be with nobody in its way, to the bit.
    expect(kill.r).toEqual(free.r);

    const v = (ROVER.SPLAT_MIN + ROVER.SPLAT_KILL) / 2;
    const bruise = charge(v, 'Bob');
    // Once, though the body is over him for many steps: thrown the rover's way, on his feet.
    expect(bruise.foe).toMatchObject({ hp: HP_MAX - 1, down: 0 });
    expect(bruise.foe.stun).toBeGreaterThan(0);
    expect(bruise.foe.vx).toBeGreaterThan(0);
    expect(bruise.me.hits).toBe(1);
    expect(bruise.r).toEqual(charge(v, 'none').r);

    const slow = charge(ROVER.SPLAT_MIN - 2, 'Bob', 0);
    expect(slow.foe).toMatchObject({ hp: HP_MAX, stun: 0 });
    const mate = charge(ROVER.SPLAT_KILL + 3, 'Cid');
    expect(mate.foe).toMatchObject({ hp: HP_MAX, down: 0, stun: 0 });
    expect(mate.me.hits).toBe(0);
    expect(mate.told).toEqual([]);
  });

  it('rewinds a rider to the seat he was drawn in', () => {
    const { room, a, r } = driven();
    const b = join(room, 'Bob');
    stand(room, b);
    use(room, b);
    Object.assign(st(room, b), loaded({ ammo: 10 }));
    send(room, a, KEY.FORWARD, 180);
    expect(r.vx).toBeGreaterThan(15);
    // Bob fires north, across the rover's way, at a view 10 ticks back.
    const tick = room['ticks'];
    const view = tick - 10;
    const then = room['history'].find(h => h.tick === view)!.players.find(p => p.id === 1)!;
    const fire = (seq: number, keys: number) =>
      room.receive(b, encodeInput({ seq, keys, yaw: 0, pitch: 0, view }));
    fire(50, KEY.FIRE);
    fire(51, 0);
    const [ball] = room['balls'];
    expect(ball.x).toBeCloseTo(then.x, 3);
    expect(st(room, b).x - ball.x).toBeGreaterThan(2);
    // His body is still on the seat.
    const sat = { ...st(room, b) };
    seat(sat, r, 1);
    expect(st(room, b).x).toBe(sat.x);
  });

  it('stops a player on foot at a parked rover, and lets him stand on it', () => {
    const room = new Room({}, LOT);
    const b = join(room, 'Ann');
    stand(room, b, -5);
    send(room, b, KEY.FORWARD, 90);
    // Rover 0's tail is 1.15 + RB m west of its centre: he stops a body's radius short of it.
    const tail = 6 - ROVER.BODY[0] - ROVER.RB - PLAYER_R;
    expect(st(room, b).x).toBeCloseTo(tail, 3);
    expect(st(room, b).mode).toBe(MODE.GROUND);
    // Put on it, he stands on its top.
    Object.assign(st(room, b), { x: 6, y: 4, z: 4 });
    send(room, b, 0, 90);
    expect(st(room, b).y).toBeCloseTo(cars(room)[0].y - ROVER.WR - ROVER.L0 + ROVER.BODY_H, 3);
    expect(st(room, b).mode).toBe(MODE.GROUND);
  });

  it('stops a driven rover on a parked one, which stays where it is', () => {
    const { room, a, r } = driven();
    const other = cars(room)[1];
    Object.assign(other, { x: 20, z: 4, y: r.y });
    send(room, a, 0, 30);
    const parked = [other.x, other.z];
    send(room, a, KEY.FORWARD, 240);
    expect(r.x).toBeLessThan(20 - 2 * (ROVER.BODY[0] + ROVER.RB) + 0.01);
    expect(r.x).toBeGreaterThan(20 - 2 * (ROVER.BODY[0] + ROVER.RB) - 1);
    expect([other.x, other.z]).toEqual(parked);
  });

  it('sends the rovers in every snapshot', () => {
    const { room, a, r } = driven();
    send(room, a, KEY.FORWARD, 20);
    for (let k = 0; k < 6; k++) {
      send(room, a, KEY.FORWARD, SNAP_EVERY);
      expect(snap(a).rovers).toEqual(cars(room));
    }
    expect(snap(a).rovers![0]).toMatchObject({ driver: 0, x: r.x });
    // A map without any carries none.
    const bare = new Room({}, ARENA);
    const c = join(bare, 'Cid');
    ticks(bare, SNAP_EVERY);
    expect(snap(c).rovers).toBeUndefined();
  });
});
