import { describe, expect, it } from 'vitest';
import { duo } from '../../../test/teams';
import { CHARGE_TAP, CHARGE_TICKS, HEADSHOT, NADE, NADE_SPEED } from '../constants/guns';
import { HP_MAX } from '../constants/health';
import { RUN_SPEED, TICK_HZ } from '../constants/core';
import { STRIKE, step } from '../gun';
import { KITS, ROLE } from '../kit';
import { STILL, move, spawn } from '../physics';
import { launch, lob } from '../plasma';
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
  BOMBS,
  BOMB_CHARGE,
  BOMB_FLING,
  BOMB_HAND,
  BOMB_WHIP,
  BOMB_WIND,
  FAN_SPREAD,
  NOCK_TICKS,
  SHURIKEN,
  SHURIKEN_COOL,
  SHURIKEN_FAN,
  SHURIKEN_HAND,
  SHURIKEN_HP,
  SHURIKEN_MAX,
  SHURIKEN_WIND,
  SMOKE,
  SMOKES,
  SMOKE_WIND,
} from './constants';
import { LOOSE_MARK, cockOf } from './throw';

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
  rail: 0,
  cap: 1,
  rifle: BOMBS,
  clip: BOMB_HAND,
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
    // The rail gun rack: his kusarigama, its chain in hand.
    Object.assign(p, STILL, { x: -20, z: 46, y: 1 });
    go(p, RAIL);
    expect(p).toMatchObject({ rail: 0, cap: 1, railed: true });
    // The rifle rack: his bombs and smoke bombs.
    Object.assign(p, STILL, { x: -20, z: 49, y: 1 });
    go(p, RIFLE);
    expect(p).toMatchObject({ rifle: BOMBS, clip: BOMB_HAND, nades: SMOKES, rifled: true });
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
    const [a, b, c] = thrown(FISTS, SPECIAL);
    expect(a).toBeCloseTo(0, 6);
    expect(Math.abs(b)).toBeCloseTo(Math.sin(FAN_SPREAD), 5);
    expect(c).toBeCloseTo(-b, 5);
    // A click, and FIRE held: all down the look.
    for (const held of [1, 30]) {
      const single = thrown(FISTS, FIRE, held);
      expect(single.length).toBeGreaterThan(held > 1 ? 1 : 0);
      single.forEach(x => expect(x).toBeCloseTo(0, 6));
    }
  });

  it('throws an explosive bomb on FIRE and a smoke bomb on G, each a grenade of its kind', () => {
    const p = ninja();
    go(p, RIFLE);
    go(p, RIFLE | FIRE);
    expect(go(p, RIFLE, BOMB_WIND - 1)).toBe(STRIKE.NONE);
    expect(go(p, RIFLE)).toBe(STRIKE.NADE);
    expect([p.rifle, p.clip, p.nades]).toEqual([BOMBS - 1, BOMB_HAND - 1, SMOKES]);
    expect(lob(p)).toMatchObject({ power: NADE, v: NADE_SPEED, dx: 1, dy: 0 });
    expect(lob(p).smoke).toBeUndefined();
    const q = ninja();
    go(q, RIFLE);
    go(q, RIFLE | SPECIAL);
    expect(go(q, RIFLE, SMOKE_WIND - 1)).toBe(STRIKE.NONE);
    expect(q.nades).toBe(SMOKES);
    expect(go(q, RIFLE)).toBe(STRIKE.NADE);
    expect([q.nades, q.rifle]).toEqual([SMOKES - 1, BOMBS]);
    expect(lob(q)).toMatchObject({ power: NADE, v: NADE_SPEED, smoke: true });
  });

  it('releases a throw at the end of its wind-up, aimed where the look is then (the user, 2026-12-03)', () => {
    const p = ninja();
    go(p, RIFLE);
    go(p, RIFLE | FIRE);
    expect([p.charge, p.burst]).toEqual([1, 0]);
    go(p, RIFLE, BOMB_WIND - 1);
    // Let go at the cock (a tap), the whip's last tick to run.
    expect([p.charge, p.burst, p.cool]).toEqual([cockOf(0), LOOSE_MARK, 1]);
    // The release's step looks north: the bomb flies north, not east where the click looked.
    expect(step(p, { seq: 0, keys: RIFLE, yaw: 0, pitch: 0 }, world, 0, true, [], NINJA)).toBe(
      STRIKE.NADE,
    );
    const b = lob(p);
    expect([b.dx, b.dz]).toEqual([-0, -1]);
    expect(p.charge).toBe(0);
  });

  it('throws one bomb a second while FIRE is tapped, till the pouch is empty', () => {
    const p = ninja();
    go(p, RIFLE);
    const s = Array.from({ length: 360 }, (_, k) => go(p, RIFLE | (k % 2 ? 0 : FIRE)));
    const at = s.flatMap((x, k) => (x === STRIKE.NADE ? [k] : []));
    expect(at).toEqual(Array.from({ length: BOMBS }, (_, n) => BOMB_WIND + n * TICK_HZ));
  });

  it('holds a bomb cocked while FIRE is held, and throws it charged once let go (the user, 2026-12-10)', () => {
    const p = ninja();
    go(p, RIFLE);
    expect(go(p, RIFLE | FIRE, 300)).toBe(STRIKE.NONE);
    expect([p.charge, p.clip]).toEqual([BOMB_CHARGE, BOMB_HAND]);
    expect(go(p, RIFLE, BOMB_WHIP)).toBe(STRIKE.NONE);
    expect(go(p, RIFLE)).toBe(STRIKE.NADE);
    expect(lob(p).v).toBe(BOMB_FLING);
  });

  it('drops a wind-up without spending on a swap, a reload, a hang or a down', () => {
    // A swap to the katana mid wind-up, and back: nothing thrown, nothing spent.
    const p = ninja();
    go(p, RIFLE);
    go(p, RIFLE | FIRE, 3);
    expect(go(p, 0)).toBe(STRIKE.NONE);
    expect([p.charge, p.burst, p.clip, p.rifle]).toEqual([0, 0, BOMB_HAND, BOMBS]);
    expect(go(p, RIFLE, BOMB_WIND + 2)).toBe(STRIKE.NONE);
    expect(p.clip).toBe(BOMB_HAND);
    // The fan dropped by a swap throws none of it later.
    const q = ninja();
    go(q, FISTS);
    go(q, FISTS | SPECIAL);
    go(q, RAIL);
    const after = Array.from({ length: 20 }, () => go(q, FISTS));
    expect(after.filter(x => x === STRIKE.SHOT).length).toBe(0);
    expect(q.side).toBe(SHURIKEN_MAX);
    // A reload of the shuriken mid wind-up.
    const r = ninja({ sideMag: SHURIKEN_HAND - 1 });
    go(r, FISTS);
    go(r, FISTS | FIRE, 2);
    go(r, FISTS | KEY.RELOAD);
    expect([r.charge, r.sideMag]).toEqual([0, SHURIKEN_HAND - 1]);
    // Put down mid wind-up of a smoke bomb.
    const d = ninja();
    go(d, RIFLE);
    go(d, RIFLE | SPECIAL, 2);
    d.down = 30;
    go(d, RIFLE);
    expect([d.charge, d.burst, d.nades]).toEqual([0, 0, SMOKES]);
  });

  it('keeps none of it as a marine, and the marine none of the ninja’s kinds', () => {
    for (const power of [NADE, SHURIKEN, SMOKE]) {
      const p = ninja({ power });
      go(p, 0, 1, MARINE);
      expect(p).toMatchObject({ side: -1, power: 1 });
    }
    expect(MARINE.ninja).toBeUndefined();
  });
});

describe('the ninja’s weapons through the room', () => {
  /** A ninja with all his weapons at the slab's middle and a marine 12 m east of him, a second by his side when `two`. */
  const duel = (two = false) => {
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
    // The third in joins the ninja's team, the fourth his foe's.
    const more = Array.from({ length: two ? 2 : 0 }, (_, k) => {
      const q: Conn = { send: () => {} };
      room.connect(q);
      room.receive(q, JSON.stringify({ t: 'join', name: `more ${k}`, role: ROLE.MARINE }));
      return room['peers'].get(q)!;
    });
    const mate = more.find(q => q.info.team === 1)?.state;
    if (mate) {
      Object.assign(mate, STILL, { x: 12, y: 1, z: 3, ground: true, armor: 0 });
    }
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
    const clouds = () => room['clouds'].length;
    return { me: p, foe, mate, send, balls, clouds, hp: foe.hp };
  };

  it('hits for each kind’s own health: a shuriken SHURIKEN_HP, a full draw kills', () => {
    const a = duel();
    a.send(FISTS);
    a.send(FISTS | FIRE);
    a.send(FISTS, 20);
    // Thrown level from the eye, it meets his head: HEADSHOT times as much.
    expect(a.foe.hp).toBe(a.hp - SHURIKEN_HP * HEADSHOT);
    const c = duel();
    c.send(0);
    c.send(FIRE, CHARGE_TICKS + 1);
    // 12 m at 130 m/s, with room to spare.
    c.send(0, 20);
    expect(c.foe.down).toBeGreaterThan(0);
    expect(HP_MAX).toBe(c.hp);
  });

  it('hurts every foe round a bomb’s burst, and none round a smoke bomb’s, which leaves a cloud', () => {
    for (const [key, hurts] of [
      [FIRE, true],
      [SPECIAL, false],
    ] as const) {
      const s = duel(true);
      s.send(RIFLE);
      s.send(RIFLE | key);
      s.send(RIFLE, 60);
      expect([s.foe.hp < s.hp, s.mate!.hp < s.hp], `key ${key}`).toEqual([hurts, hurts]);
      expect(s.clouds()).toBe(hurts ? 0 : 1);
    }
  });

  it('hurts its thrower too, close to its burst', () => {
    const s = duel();
    s.foe.x = 3;
    s.send(RIFLE);
    s.send(RIFLE | FIRE);
    s.send(RIFLE, 30);
    expect(s.me.hp).toBeLessThan(HP_MAX);
  });
});
