import { describe, expect, it } from 'vitest';
import { duo } from '../../test/teams';
import { DISK_HP, GUN_MAG, AMMO_MAX, HUNTER_CELLS, HUNTER_LASER_HP } from './constants/guns';
import { SUPER_ARMOR } from './constants/health';
import { KITS, ROLE } from './kit';
import { STILL } from './physics';
import { decodeSnapshot } from './protocol/decode';
import { encodeInput } from './protocol/input';
import { Room } from './room';
import { KEY, LIMB, TEX } from './types';
import type { Conn, PlayerState } from './types';
import type { WorldDef } from './world';

const HUNTER = KITS[ROLE.HUNTER];
const { RAIL, RIFLE, FIRE, FISTS } = KEY;
/** Facing +x (east): yaw zero faces -z, and a quarter turn to the right is -π/2. */
const EAST = -Math.PI / 2;

/** A slab at y = 1, the racks and spawns far from the duel at its middle. */
const ARENA: WorldDef = {
  brushes: [{ min: [-100, -5, -100], max: [100, 1, 100], top: TEX.TILE, side: TEX.BRICK }],
  teams: [
    { ...duo([[0, 1, 0, EAST]])[0], base: [-60, 1, 4], rack: [-20, 1, 40] },
    { ...duo([[40, 1, 0, EAST]])[1], base: [60, 1, 4], rack: [60, 1, 40] },
  ],
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};

/** A Hunter with all his weapons and a marine 12 m east of him, face to face. */
const match = (foeRole: number = ROLE.MARINE) => {
  const room = new Room({}, ARENA);
  const join = (name: string, role: number) => {
    const c: Conn = { send: () => {} };
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name, role }));
    return c;
  };
  const hunterC = join('hunter', ROLE.HUNTER);
  const foeC = join('foe', foeRole);
  const state = (c: Conn): PlayerState => room['peers'].get(c)!.state;
  const [hunter, foe] = [state(hunterC), state(foeC)];
  Object.assign(hunter, STILL, {
    ...{ ammo: HUNTER.ammo, mag: HUNTER.mag, rail: 0, cap: HUNTER_CELLS, rifle: 0, clip: 0 },
    ...{ side: AMMO_MAX, sideMag: GUN_MAG, x: 0, y: 1, z: 0, yaw: EAST, ground: true },
  });
  Object.assign(foe, STILL, { x: 12, y: 1, z: 0, yaw: -EAST, ground: true });
  let seq = 0;
  const hold = (n: number, keys: number) => {
    for (let k = 0; k < n; k++) {
      room.receive(
        hunterC,
        encodeInput({ seq: seq++, keys, yaw: EAST, pitch: 0, view: room['ticks'] }),
      );
      room.tick();
    }
  };
  /** Holds `keys` until the foe is down, at most `n` ticks. */
  const until = (keys: number, n = 60) => {
    for (let k = 0; k < n && !foe.down; k++) {
      hold(1, keys);
    }
  };
  /** The foe as the next snapshot carries him. */
  const sent = () => {
    let snap: ArrayBuffer | undefined;
    room['peers'].forEach((_: unknown, c: Conn) => {
      c.send = d => typeof d !== 'string' && (snap = d as ArrayBuffer);
    });
    for (let k = 0; k < 4 && !snap; k++) {
      room.tick();
    }
    return decodeSnapshot(snap!)!.players.find(q => q.id === foe.id)!;
  };
  return { hold, until, sent, hunter, foe };
};

describe('a Hunter’s kill shreds his prey (the user, 2026-11-29)', () => {
  it('puts anyone down with one harpoon bolt, through super armour; it severs only the head it hit (the user, 2026-12-10)', () => {
    const m = match();
    Object.assign(m.foe, { armor: SUPER_ARMOR });
    m.hold(1, 0);
    m.until(FIRE, 20);
    expect(m.foe.down).toBeGreaterThan(0);
    // Level at his eye: the head. No shred since the user, 2026-12-10 (weapon/sever.test.ts).
    expect(m.foe).toMatchObject({ lost: LIMB.HEAD, shred: false });
    expect(m.sent()).toMatchObject({ lost: LIMB.HEAD, shred: false });
  });

  it('bursts head and limbs when his pistol or his shoulder cannon puts him down', () => {
    const pistol = match();
    pistol.foe.hp = 1;
    pistol.hold(1, FISTS);
    // It fires on the release, as the marine's gun.
    pistol.hold(1, FISTS | FIRE);
    pistol.until(FISTS);
    expect(pistol.foe.down).toBeGreaterThan(0);
    expect(pistol.foe).toMatchObject({ lost: LIMB.BURST, shred: true });
    expect(pistol.sent()).toMatchObject({ lost: LIMB.BURST, shred: true });

    const cannon = match(ROLE.XENO);
    cannon.foe.hp = HUNTER_LASER_HP;
    cannon.hold(1, RAIL);
    cannon.until(RAIL | FIRE, 2);
    expect(cannon.foe).toMatchObject({ lost: LIMB.BURST, shred: true });
  });

  it('does not shred with the disc, nor when a shot leaves him standing', () => {
    const disc = match();
    disc.foe.hp = DISK_HP;
    disc.hold(1, RIFLE);
    disc.until(RIFLE | FIRE);
    expect(disc.foe.down).toBeGreaterThan(0);
    expect(disc.foe).toMatchObject({ lost: LIMB.NONE, shred: false });
    expect(disc.sent()).toMatchObject({ shred: false });

    const cannon = match();
    cannon.foe.hp = HUNTER_LASER_HP + 1;
    cannon.hold(1, RAIL);
    cannon.hold(1, RAIL | FIRE);
    expect(cannon.foe).toMatchObject({ down: 0, shred: false });
  });
});
