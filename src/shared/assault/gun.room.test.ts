// The bunkers' laser machine guns through the room (assault/gun.ts, room/gun.ts, issue #961): a
// press of USE mounts and leaves, one gunner a gun, the look held in the arc, the bolts' cadence and
// damage, the heat to overheat and back, the gun changing sides when its bunker falls, and the
// gunner off it when he goes down. The arena with the landing's places (test/assault.ts).
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants/core';
import { GUN_BOLT } from '../constants/guns';
import { ROLE } from '../kit';
import { Room } from '../room';
import type { Player } from '../room/shared';
import { GUN_EVERY } from '../room/gun';
import { KEY, MODE, NOBODY } from '../types';
import { BEACHHEAD, LANDING, NESTED } from '../../../test/assault';
import { join } from '../../../test/room';
import type { Peer } from '../../../test/room';
import { encodeInput } from '../protocol/input';
import {
  GUN_COOL,
  GUN_FIRE,
  GUN_HEAT,
  GUN_HP,
  GUN_DOWN,
  GUN_PITCH,
  GUN_RATE,
  GUN_REACH,
  GUN_YAW,
} from './data';
import { gunSpot } from './gun';

const SEAT = LANDING.bunkers[0].gun;

/** Two attackers (red) and two defenders (blue) after the round's first tick. */
const setup = (def = BEACHHEAD) => {
  const room = new Room({ mode: 'assault', bots: 0 }, def);
  const [r1, b1, r2, b2] = ['r1', 'b1', 'r2', 'b2'].map(n => join(room, n));
  room.tick();
  const a = room.ctf.assault!;
  const of = (c: Peer) => room['peers'].get(c)!;
  const seqs = new Map<Peer, number>();
  /** One input of each of `cs` (keys, yaw, pitch), then a host tick. */
  const step = (cs: Peer[], keys = 0, yaw = SEAT[3], pitch = 0) => {
    for (const c of cs) {
      const seq = seqs.get(c) ?? 0;
      seqs.set(c, seq + 1);
      room.receive(c, encodeInput({ seq, keys, yaw, pitch }));
    }
    room.tick();
  };
  /** A press of USE by `c`: released, then down. */
  const use = (c: Peer) => {
    step([c]);
    step([c], KEY.USE);
  };
  return { room, a, r1, b1, r2, b2, of, step, use };
};

/** Puts `p` on his feet `dx` metres along x from the gunner's place of `seat`, still. */
const by = (p: Player, dx = 0, seat = SEAT) => {
  const at = gunSpot(seat);
  Object.assign(p.state, { x: at.x + dx, y: at.y, z: at.z, vx: 0, vy: 0, vz: 0 });
};

/** The bolts `p` has fired: their count names them (room/gun.ts). */
const bolts = (p: Player) => p.bolt ?? 0;

describe('the landing: the bunkers’ guns', () => {
  it('mounts with USE within reach, holds the body at the gun, and leaves with USE', () => {
    const { a, b1, of, step, use } = setup();
    const blue = of(b1);
    expect(blue.info.team).toBe(1);
    by(blue, GUN_REACH + 0.3);
    use(b1);
    expect(a.guns[0].by).toBe(NOBODY);
    by(blue, GUN_REACH - 0.2);
    use(b1);
    expect(a.guns[0].by).toBe(blue.info.id);
    const at = gunSpot(SEAT);
    expect(blue.state).toMatchObject({ ...at, vx: 0, vy: 0, vz: 0, mode: MODE.GROUND });
    // Held: the move keys move him not.
    for (let k = 0; k < 30; k++) {
      step([b1], KEY.FORWARD | KEY.JUMP | KEY.SPRINT);
    }
    expect(blue.state).toMatchObject(at);
    expect(a.wire().guns[0].gunner).toBe(blue.info.id);
    use(b1);
    expect(a.guns[0].by).toBe(NOBODY);
    step([b1], KEY.FORWARD);
    expect(blue.state.x).not.toBe(at.x);
  });

  it('takes one gunner at a time, and an attacker none while the bunker holds', () => {
    const { a, r1, b1, b2, of, use } = setup();
    by(of(b1));
    use(b1);
    by(of(b2), 0.3);
    use(b2);
    expect(a.guns[0].by).toBe(of(b1).info.id);
    a.aboard.delete(of(r1).info.id);
    by(of(r1), -0.3, LANDING.bunkers[1].gun);
    use(r1);
    expect(a.guns[1].by).toBe(NOBODY);
  });

  it('refuses a xeno, on his own side’s gun or a fallen one, and puts off one who turns xeno', () => {
    const { a, r1, b1, of, use, room } = setup();
    const turn = (c: Peer, role: number) => room.receive(c, JSON.stringify({ t: 'body', role }));
    turn(b1, ROLE.XENO);
    by(of(b1));
    use(b1);
    expect(a.guns[0].by).toBe(NOBODY);
    a.fallen[1] = true;
    a.aboard.delete(of(r1).info.id);
    turn(r1, ROLE.XENO);
    by(of(r1), 0, LANDING.bunkers[1].gun);
    use(r1);
    expect(a.guns[1].by).toBe(NOBODY);
    turn(r1, ROLE.MARINE);
    by(of(r1), 0, LANDING.bunkers[1].gun);
    use(r1);
    expect(a.guns[1].by).toBe(of(r1).info.id);
    turn(r1, ROLE.XENO);
    room.tick();
    expect(a.guns[1].by).toBe(NOBODY);
  });

  it('holds the look in the arc: ±50° round the seat, 25° up and 45° down', () => {
    const { b1, of, step, use } = setup();
    const blue = of(b1);
    by(blue);
    use(b1);
    step([b1], 0, SEAT[3] + 1.5, 1);
    expect(blue.state.yaw).toBeCloseTo(SEAT[3] + GUN_YAW, 4);
    expect(blue.state.pitch).toBeCloseTo(GUN_PITCH, 4);
    step([b1], 0, SEAT[3] - 2, -1.2);
    expect(blue.state.yaw).toBeCloseTo(SEAT[3] - GUN_YAW, 4);
    expect(blue.state.pitch).toBeCloseTo(-GUN_DOWN, 4);
    step([b1], 0, SEAT[3] + 0.3, 0.1);
    expect(blue.state.yaw).toBeCloseTo(SEAT[3] + 0.3, 2);
    expect(blue.state.pitch).toBeCloseTo(0.1, 2);
  });

  it('streams bolts at 12 a second that take 9 hp, overheats after 4 s and cools in 3 s', () => {
    const { room, a, r1, b1, of, step, use } = setup();
    const [red, blue] = [of(r1), of(b1)];
    by(blue);
    use(b1);
    // A second of fire: GUN_RATE bolts.
    for (let k = 0; k < TICK_HZ; k++) {
      step([b1], KEY.FIRE);
    }
    expect(GUN_EVERY).toBe(5);
    expect(bolts(blue)).toBe(GUN_RATE);
    // A vehicle's bolt that takes GUN_HP, flying from the muzzles along the look.
    const last = room['balls'].at(-1)!;
    expect(last).toMatchObject({ by: blue.info.id, team: 1, power: GUN_BOLT, hp: GUN_HP });
    expect(last.dx).toBeCloseTo(-1, 4);
    // A bolt on an attacker who is up takes GUN_HP, through his armour first.
    a.aboard.delete(red.info.id);
    const at = gunSpot(SEAT);
    Object.assign(red.state, { x: at.x - 12, y: at.y, z: at.z, vx: 0, vy: 0, vz: 0, armor: 3 });
    red.state.hp = 8;
    const life = () => red.state.hp + (red.state.armor ?? 0);
    for (let k = 0; k < 20 && life() === 11; k++) {
      step([b1, r1], KEY.FIRE);
    }
    expect(life()).toBe(11 - GUN_HP);
    // Overheat: GUN_FIRE seconds of fire in all, then none until it is cold.
    while (!a.guns[0].hot) {
      step([b1], KEY.FIRE);
    }
    expect(a.guns[0].heat).toBe(GUN_HEAT);
    const fired = bolts(blue);
    for (let k = 1; k < GUN_COOL * TICK_HZ; k++) {
      step([b1], KEY.FIRE);
      expect(a.guns[0]).toMatchObject({ hot: true, heat: GUN_HEAT - k * GUN_FIRE });
    }
    expect(bolts(blue)).toBe(fired);
    step([b1], KEY.FIRE);
    expect(a.guns[0]).toMatchObject({ hot: false, heat: 0 });
    step([b1], KEY.FIRE);
    expect(bolts(blue)).toBe(fired + 1);
  });

  it('overheats after exactly 4 s of fire from cold', () => {
    const { a, b1, of, step, use } = setup();
    by(of(b1));
    use(b1);
    for (let k = 1; k <= GUN_FIRE * TICK_HZ; k++) {
      step([b1], KEY.FIRE);
      expect(a.guns[0].hot).toBe(k === GUN_FIRE * TICK_HZ);
    }
  });

  it('cools a gun nobody holds by the room’s ticks', () => {
    const { room, a, b1, of, step, use } = setup();
    by(of(b1));
    use(b1);
    for (let k = 0; k < TICK_HZ; k++) {
      step([b1], KEY.FIRE);
    }
    const heat = a.guns[0].heat;
    use(b1);
    expect(a.guns[0].by).toBe(NOBODY);
    const left = a.guns[0].heat;
    expect(left).toBeLessThanOrEqual(heat);
    room.tick();
    expect(a.guns[0].heat).toBe(Math.max(0, left - GUN_FIRE));
  });

  it('changes sides when its bunker falls: the defender off it, an attacker on', () => {
    const { a, r1, b1, of, step, use } = setup();
    const [red, blue] = [of(r1), of(b1)];
    by(blue);
    use(b1);
    a.fallen[0] = true;
    step([b1]);
    expect(a.guns[0].by).toBe(NOBODY);
    use(b1);
    expect(a.guns[0].by).toBe(NOBODY);
    a.aboard.delete(red.info.id);
    by(red, -0.5);
    use(r1);
    expect(a.guns[0].by).toBe(red.info.id);
  });

  it('lets its gunner go when he goes down', () => {
    const { room, a, b1, of, step, use } = setup();
    const blue = of(b1);
    by(blue);
    use(b1);
    room['harm'](blue, 100);
    expect(blue.state.down).toBeGreaterThan(0);
    step([b1], KEY.FIRE);
    expect(a.guns[0].by).toBe(NOBODY);
  });
});

describe('the landing: the nests’ guns', () => {
  const nests = NESTED.assault!.nests!;

  it('works as a bunker’s, a gun of its own on the wire, after the bunkers’', () => {
    const { a, b1, b2, of, step, use } = setup(NESTED);
    expect(a.guns).toHaveLength(4);
    by(of(b1));
    use(b1);
    by(of(b2), 0, nests[0].gun);
    use(b2);
    expect(a.wire().guns.map(g => g.gunner)).toEqual([
      of(b1).info.id,
      NOBODY,
      of(b2).info.id,
      NOBODY,
    ]);
    expect(of(b2).state).toMatchObject(gunSpot(nests[0].gun));
    step([b2], KEY.FIRE);
    expect(bolts(of(b2))).toBe(1);
    expect(a.guns[2].heat).toBe(GUN_COOL);
    expect(a.guns[0].heat).toBe(0);
  });

  it('goes with its bunker: the attackers’ once that one fell, and never a xeno’s', () => {
    const { a, r1, b1, of, step, use, room } = setup(NESTED);
    a.aboard.delete(of(r1).info.id);
    by(of(r1), 0, nests[1].gun);
    use(r1);
    expect(a.guns[3].by).toBe(NOBODY);
    by(of(r1), 5);
    by(of(b1), 0, nests[1].gun);
    use(b1);
    expect(a.guns[3].by).toBe(of(b1).info.id);
    a.fallen[0] = true;
    step([b1]);
    expect(a.guns[3].by).toBe(of(b1).info.id);
    a.fallen[1] = true;
    step([b1]);
    expect(a.guns[3].by).toBe(NOBODY);
    by(of(b1), 6);
    by(of(r1), 0, nests[1].gun);
    room.receive(r1, JSON.stringify({ t: 'body', role: ROLE.XENO }));
    use(r1);
    expect(a.guns[3].by).toBe(NOBODY);
    room.receive(r1, JSON.stringify({ t: 'body', role: ROLE.MARINE }));
    by(of(r1), 0, nests[1].gun);
    use(r1);
    expect(a.guns[3].by).toBe(of(r1).info.id);
  });
});
