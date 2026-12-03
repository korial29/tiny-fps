import { describe, expect, it } from 'vitest';
import { duo } from '../../../test/teams';
import { CHARGE_TAP, CHARGE_TICKS } from '../constants/guns';
import { DAZE_TICKS } from '../constants/blade';
import { HP_MAX } from '../constants/health';
import { RUN_SPEED } from '../constants/core';
import { STRIKE, step } from '../gun';
import { KITS, ROLE } from '../kit';
import { STILL, move, spawn } from '../physics';
import { launch, speedOf } from '../plasma';
import type { Flying } from '../plasma';
import { encodeInput } from '../protocol/input';
import { Room } from '../room';
import { KEY, TEX } from '../types';
import type { Conn, PlayerState } from '../types';
import { build } from '../world';
import type { WorldDef } from '../world';
import {
  ARROW,
  ARROWS,
  ARROW_FULL,
  FLIGHT,
  KUNAI,
  KUNAIS,
  KUNAI_HAND,
  KUNAI_COOL,
  FAN_GAP,
  FAN_SPREAD,
  KUNAI_HP,
  KUNAI_WIND,
  NOCK_TICKS,
  SHURIKEN,
  SHURIKEN_COOL,
  SHURIKEN_FAN,
  SHURIKEN_HAND,
  SHURIKEN_HP,
  SHURIKEN_MAX,
  SHURIKEN_WIND,
  SMOKES,
  SMOKE_WIND,
  SPIKE,
  SPIKES,
  SPIKE_RELOAD,
  SPIKE_HP,
  SPIKE_VOLLEY,
  SPIKE_WIND,
  VENOM_TICKS,
} from './constants';

const [MARINE, NINJA] = [KITS[ROLE.MARINE], KITS[ROLE.NINJA]];
const { FIRE, SPECIAL, RAIL, RIFLE, FISTS, FORWARD } = KEY;
/** Facing +x (east): yaw zero faces -z, and a quarter turn to the right is -π/2. */
const EAST = -Math.PI / 2;

/** A slab at y = 1 with the first team's four racks side by side, the spawns far from them. */
const ARENA: WorldDef = {
  brushes: [{ min: [-100, -5, -100], max: [100, 1, 100], top: TEX.TILE, side: TEX.BRICK }],
  teams: [
    {
      ...duo([[0, 1, 0, EAST]])[0],
      base: [-60, 1, 4],
      rack: [-20, 1, 40],
      blade: [-20, 1, 43],
      rail: [-20, 1, 46],
      rifle: [-20, 1, 49],
    },
    { ...duo([[40, 1, 0, EAST]])[1], base: [60, 1, 4] },
  ],
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};
const world = build(ARENA);

/** Steps of `p` with `keys`, facing east; the last step's strike. */
const go = (p: PlayerState, keys: number, n = 1, kit = NINJA) => {
  let s: number = STRIKE.NONE;
  for (let k = 0; k < n; k++) {
    s = step(p, { seq: k, keys, yaw: EAST, pitch: 0 }, world, 0, true, [], kit);
  }
  return s;
};
/** What the ninja carries once he found all four of his weapons. */
const ARMED: Partial<PlayerState> = {
  ammo: ARROWS,
  mag: 1,
  rail: SPIKES,
  cap: SPIKE_VOLLEY,
  rifle: KUNAIS,
  clip: KUNAI_HAND,
  nades: SMOKES,
  side: SHURIKEN_MAX,
  sideMag: SHURIKEN_HAND,
};
const bare = (over: Partial<PlayerState> = {}): PlayerState =>
  Object.assign(spawn(0, world, 0, 0, NINJA), over);
const ninja = (over: Partial<PlayerState> = {}): PlayerState => bare({ ...ARMED, ...over });

describe('the ninja’s own arsenal (the user, 2026-11-30)', () => {
  it('spawns with his katana alone and finds his own weapons on the racks, none of the marine’s', () => {
    const p = bare({ x: -20, z: 40 });
    expect(p).toMatchObject({ ammo: -1, rail: -1, rifle: -1, blade: true, wield: true });
    // The gun rack: his shuriken.
    go(p, 0);
    expect(p).toMatchObject({ side: SHURIKEN_MAX, sideMag: SHURIKEN_HAND, ammo: -1 });
    // The katana rack: his yumi, one arrow nocked.
    Object.assign(p, STILL, { x: 0, z: 0, y: 1 });
    go(p, 0);
    Object.assign(p, STILL, { x: -20, z: 43, y: 1 });
    go(p, 0);
    expect(p).toMatchObject({ ammo: ARROWS, mag: 1 });
    // The rail gun rack: his bo-shuriken, a volley in hand.
    Object.assign(p, STILL, { x: -20, z: 46, y: 1 });
    go(p, RAIL);
    expect(p).toMatchObject({ rail: SPIKES, cap: SPIKE_VOLLEY, railed: true });
    // The rifle rack: his kunai and smoke bombs.
    Object.assign(p, STILL, { x: -20, z: 49, y: 1 });
    go(p, RIFLE);
    expect(p).toMatchObject({ rifle: KUNAIS, clip: KUNAI_HAND, nades: SMOKES, rifled: true });
  });

  it('has no fists: KEY.FISTS takes his shuriken, and without them leaves the katana in hand', () => {
    const p = bare();
    go(p, FISTS);
    expect(p).toMatchObject({ fists: false, wield: true, sided: false });
    Object.assign(p, { side: SHURIKEN_MAX, sideMag: SHURIKEN_HAND });
    go(p, FISTS);
    expect(p).toMatchObject({ fists: false, wield: false, sided: true });
  });

  it('throws a shuriken each SHURIKEN_COOL ticks while FIRE is held, and a fan of them on G', () => {
    const p = ninja();
    go(p, FISTS);
    // Wound up SHURIKEN_WIND ticks, then one each SHURIKEN_COOL: the next winds up as one leaves,
    // in SHURIKEN_STREAM.
    const s = Array.from({ length: SHURIKEN_WIND + SHURIKEN_COOL * 2 + 1 }, () =>
      go(p, FISTS | FIRE),
    );
    const at = s.flatMap((x, k) => (x === STRIKE.SHOT ? [k] : []));
    expect(at).toEqual([0, 1, 2].map(n => SHURIKEN_WIND + n * SHURIKEN_COOL));
    expect([p.power, p.side, p.sideMag]).toEqual([SHURIKEN, SHURIKEN_MAX - 3, SHURIKEN_HAND - 3]);
    // None of the arrows spent.
    expect(p.ammo).toBe(ARROWS);
    const q = ninja();
    go(q, FISTS);
    const fan = Array.from({ length: 30 }, (_, k) => go(q, FISTS | (k ? 0 : SPECIAL)));
    expect(fan.filter(x => x === STRIKE.SHOT).length).toBe(SHURIKEN_FAN);
    expect(q.power).toBe(SHURIKEN);
  });

  it('draws the bow while FIRE is held and looses one arrow as strong as the draw', () => {
    for (const [held, power] of [
      [1, ARROW],
      [CHARGE_TAP + 1, ARROW + 1],
      [CHARGE_TICKS + 1, ARROW_FULL],
    ]) {
      const p = ninja();
      go(p, 0);
      go(p, FIRE, held);
      expect(go(p, 0)).toBe(STRIKE.SHOT);
      expect([p.power, p.ammo, p.mag]).toEqual([power, ARROWS - 1, 0]);
      // The next arrow is nocked NOCK_TICKS later.
      go(p, 0, NOCK_TICKS + 1);
      expect(p.mag).toBe(1);
    }
  });

  it('is slowed only while he draws the bow', () => {
    const top = (o: Partial<PlayerState>, keys: number) => {
      const p = ninja(o);
      for (let k = 0; k < 600; k++) {
        move(p, { seq: 0, keys, yaw: 0, pitch: 0 }, world, 0, [], NINJA);
      }
      return Math.hypot(p.vx, p.vz);
    };
    const free = top({ wield: false }, FORWARD);
    expect(free).toBeCloseTo(RUN_SPEED * 1.2, 3);
    expect(top({ wield: false, sided: true }, FORWARD)).toBeCloseTo(free, 3);
    expect(top({ wield: false, rifled: true }, FORWARD)).toBeCloseTo(free, 3);
    expect(top({ wield: false, charge: 20 }, FORWARD)).toBeCloseTo(free * NINJA.slow, 3);
  });

  it('throws one bo-shuriken on a click, the volley on G, the next in hand SPIKE_RELOAD later (the user, 2026-12-03)', () => {
    const one = ninja();
    go(one, RAIL);
    // The click winds the throw up: nothing leaves, nothing is spent until SPIKE_WIND ticks later.
    expect(go(one, RAIL | FIRE)).toBe(STRIKE.NONE);
    expect(go(one, RAIL, SPIKE_WIND - 1)).toBe(STRIKE.NONE);
    expect([one.rail, one.cap]).toEqual([SPIKES, SPIKE_VOLLEY]);
    expect(go(one, RAIL)).toBe(STRIKE.SHOT);
    const after = Array.from({ length: 30 }, () => go(one, RAIL));
    expect(after.includes(STRIKE.SHOT)).toBe(false);
    expect([one.power, one.rail, one.cap]).toEqual([SPIKE, SPIKES - 1, SPIKE_VOLLEY - 1]);
    const p = ninja();
    go(p, RAIL);
    go(p, RAIL | SPECIAL);
    const volley = Array.from({ length: SPIKE_WIND + SPIKE_VOLLEY * FAN_GAP }, () => go(p, RAIL));
    expect(volley.filter(x => x === STRIKE.SHOT).length).toBe(SPIKE_VOLLEY);
    expect([p.rail, p.burst ?? 0]).toEqual([SPIKES - SPIKE_VOLLEY, 0]);
    go(p, RAIL, SPIKE_RELOAD + 1);
    expect(p.cap).toBe(SPIKE_VOLLEY);
  });

  it('spreads a volley in a level line, the first down the look, and throws single ones straight', () => {
    // Which side of the look each flies (the vertical of look × its way).
    const side = (p: PlayerState, b: Flying) => -Math.cos(p.yaw) * b.dx + Math.sin(p.yaw) * b.dz;
    const thrown = (slot: number, key: number, held = 1) => {
      const p = ninja();
      go(p, slot);
      const out: number[] = [];
      for (let k = 0; k < 30; k++) {
        if (go(p, slot | (k < held ? key : 0)) === STRIKE.SHOT) {
          const b = launch(p);
          expect(b.dy).toBeCloseTo(Math.sin(p.pitch), 6);
          out.push(side(p, b));
        }
      }
      return out;
    };
    for (const slot of [FISTS, RAIL]) {
      const [a, b, c] = thrown(slot, SPECIAL);
      expect(a).toBeCloseTo(0, 6);
      expect(Math.abs(b)).toBeCloseTo(Math.sin(FAN_SPREAD), 5);
      expect(c).toBeCloseTo(-b, 5);
      // A click, and FIRE held: all down the look.
      for (const held of [1, 30]) {
        const single = thrown(slot, FIRE, held);
        expect(single.length).toBeGreaterThan(held > 1 ? 1 : 0);
        single.forEach(x => expect(x).toBeCloseTo(0, 6));
      }
    }
  });

  it('throws a kunai straight, not a rifle round, and a smoke bomb on G', () => {
    const p = ninja();
    go(p, RIFLE);
    go(p, RIFLE | FIRE);
    expect(go(p, RIFLE, KUNAI_WIND - 1)).toBe(STRIKE.NONE);
    expect(go(p, RIFLE)).toBe(STRIKE.SHOT);
    expect([p.power, p.rifle, p.clip]).toEqual([KUNAI, KUNAIS - 1, KUNAI_HAND - 1]);
    const b = launch(p);
    expect([b.power, b.left, b.dx, b.dy]).toEqual([KUNAI, FLIGHT[KUNAI][2], 1, 0]);
    expect(speedOf(b)).toBe(FLIGHT[KUNAI][0]);
    const q = ninja();
    go(q, RIFLE);
    go(q, RIFLE | SPECIAL);
    expect(go(q, RIFLE, SMOKE_WIND - 1)).toBe(STRIKE.NONE);
    expect(q.nades).toBe(SMOKES);
    expect(go(q, RIFLE)).toBe(STRIKE.NADE);
    expect(q.nades).toBe(SMOKES - 1);
  });

  it('releases a throw at the end of its wind-up, aimed where the look is then (the user, 2026-12-03)', () => {
    const p = ninja();
    go(p, RIFLE);
    go(p, RIFLE | FIRE);
    expect([p.charge, p.burst]).toEqual([1, 0]);
    go(p, RIFLE, KUNAI_WIND - 1);
    expect(p.charge).toBe(KUNAI_WIND);
    // The release's step looks north: the kunai flies north, not east where the click looked.
    expect(step(p, { seq: 0, keys: RIFLE, yaw: 0, pitch: 0 }, world, 0, true, [], NINJA)).toBe(
      STRIKE.SHOT,
    );
    const b = launch(p);
    expect([b.dx, b.dz]).toEqual([-0, -1]);
    expect(p.charge).toBe(0);
  });

  it('keeps the held kunai’s cadence: one each KUNAI_COOL ticks after the first wind-up', () => {
    const p = ninja();
    go(p, RIFLE);
    const s = Array.from({ length: KUNAI_WIND + KUNAI_COOL * 2 + 1 }, () => go(p, RIFLE | FIRE));
    const at = s.flatMap((x, k) => (x === STRIKE.SHOT ? [k] : []));
    expect(at).toEqual([0, 1, 2].map(n => KUNAI_WIND + n * KUNAI_COOL));
  });

  it('drops a wind-up without spending on a swap, a reload, a hang or a down', () => {
    // A swap to the katana mid wind-up, and back: nothing thrown, nothing spent.
    const p = ninja();
    go(p, RIFLE);
    go(p, RIFLE | FIRE, 3);
    expect(go(p, 0)).toBe(STRIKE.NONE);
    expect([p.charge, p.burst, p.clip, p.rifle]).toEqual([0, 0, KUNAI_HAND, KUNAIS]);
    expect(go(p, RIFLE, KUNAI_WIND + 2)).toBe(STRIKE.NONE);
    expect(p.clip).toBe(KUNAI_HAND);
    // The fan dropped by a swap throws none of it later.
    const q = ninja();
    go(q, FISTS);
    go(q, FISTS | SPECIAL);
    go(q, RAIL);
    const after = Array.from({ length: 20 }, () => go(q, FISTS));
    expect(after.filter(x => x === STRIKE.SHOT).length).toBe(0);
    expect(q.side).toBe(SHURIKEN_MAX);
    // A reload of the kunai mid wind-up.
    const r = ninja({ clip: KUNAI_HAND - 1 });
    go(r, RIFLE);
    go(r, RIFLE | FIRE, 2);
    go(r, RIFLE | KEY.RELOAD);
    expect([r.charge, r.clip]).toEqual([0, KUNAI_HAND - 1]);
    // Put down mid wind-up of a smoke bomb.
    const d = ninja();
    go(d, RIFLE);
    go(d, RIFLE | SPECIAL, 2);
    d.down = 30;
    go(d, RIFLE);
    expect([d.charge, d.burst, d.nades]).toEqual([0, 0, SMOKES]);
  });

  it('keeps none of it as a marine, and the marine none of the ninja’s kinds', () => {
    const p = ninja({ power: KUNAI });
    go(p, 0, 1, MARINE);
    expect(p).toMatchObject({ side: -1, power: 1 });
    expect(MARINE.ninja).toBeUndefined();
  });
});

describe('the ninja’s weapons through the room', () => {
  /** A ninja with all his weapons at the slab's middle and a marine 12 m east of him. */
  const duel = () => {
    const room = new Room({}, ARENA);
    const c: Conn = { send: () => {} };
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name: 'ninja', role: ROLE.NINJA }));
    const foeC: Conn = { send: () => {} };
    room.connect(foeC);
    room.receive(foeC, JSON.stringify({ t: 'join', name: 'foe', role: ROLE.MARINE }));
    const p: PlayerState = room['peers'].get(c)!.state;
    const foe: PlayerState = room['peers'].get(foeC)!.state;
    Object.assign(p, STILL, ARMED, { x: 0, y: 1, z: 0, wield: false });
    Object.assign(foe, STILL, { x: 12, y: 1, z: 0, yaw: -EAST, ground: true, armor: 0 });
    let seq = 0;
    const send = (keys: number, n = 1) => {
      for (let k = 0; k < n; k++) {
        room.receive(
          c,
          encodeInput({ seq: seq++, keys, yaw: EAST, pitch: 0, view: room['ticks'] }),
        );
        room.tick();
      }
    };
    const balls = () => (room['balls'] as Flying[]).map(b => b.power);
    return { foe, send, balls, hp: foe.hp };
  };

  it('hits for each kind’s own health: a shuriken SHURIKEN_HP, a kunai KUNAI_HP, a full draw kills', () => {
    const a = duel();
    a.send(FISTS);
    a.send(FISTS | FIRE);
    a.send(FISTS, 20);
    expect(a.foe.hp).toBe(a.hp - SHURIKEN_HP);
    const b = duel();
    b.send(RIFLE);
    b.send(RIFLE | FIRE);
    b.send(RIFLE, 40);
    expect(b.foe.hp).toBe(b.hp - KUNAI_HP);
    const c = duel();
    c.send(0);
    c.send(FIRE, CHARGE_TICKS + 1);
    c.send(0, 10);
    expect(c.foe.down).toBeGreaterThan(0);
    expect(HP_MAX).toBe(c.hp);
  });

  it('poisons with bo-shuriken: dazed VENOM_TICKS, held at the daze’s slowest past DAZE_TICKS', () => {
    const d = duel();
    d.send(RAIL);
    d.send(RAIL | FIRE);
    d.send(RAIL, 30);
    expect(d.hp - d.foe.hp).toBe(SPIKE_HP);
    expect(d.foe.daze).toBeGreaterThan(DAZE_TICKS);
    expect(d.foe.daze).toBeLessThanOrEqual(VENOM_TICKS);
  });

  it('throws smoke bombs that hurt no one', () => {
    const s = duel();
    s.send(RIFLE);
    s.send(RIFLE | SPECIAL);
    s.send(RIFLE, 120);
    expect(s.foe.hp).toBe(s.hp);
  });
});
