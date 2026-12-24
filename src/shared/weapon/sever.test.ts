// The bow's arrows and the harpoon: a full draw's (the user, 2026-12-24; any draw's since
// 2026-12-10) and a bolt put any foe down in one hit, through super armour, and the hit that kills
// severs the head or the limb it struck, nothing at the torso.
import { describe, expect, it } from 'vitest';
import { duo } from '../../../test/teams';
import { CHARGE_TAP, CHARGE_TICKS, HARPOON_RANGE } from '../constants/guns';
import { SUPER_ARMOR } from '../constants/health';
import { GRAVITY, PLAYER_R } from '../constants/core';
import { KITS, ROLE } from '../kit';
import { ARROWS, ARROW_FALL, ARROW_RANGE, ARROW_SPEED } from '../ninja/constants';
import { STILL, eyeHeight, heightOf } from '../physics';
import { decodeSnapshot } from '../protocol/decode';
import { encodeInput } from '../protocol/input';
import { Room } from '../room';
import { KEY, LIMB, TEX } from '../types';
import type { Conn, PlayerState } from '../types';
import type { WorldDef } from '../world';

const { FIRE } = KEY;
/** Facing +x (east): yaw zero faces -z, and a quarter turn to the right is -π/2. */
const EAST = -Math.PI / 2;
/** How far east of the shooter the foe stands. */
const FAR = 12;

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

/**
 * A ninja with his bow or a Hunter with his harpoon, the double damage running, and a foe of the
 * class `foeRole` FAR m east, face to face, in full super armour.
 */
const duel = (shooter: number, foeRole: number = ROLE.MARINE) => {
  const room = new Room({}, ARENA);
  const join = (name: string, role: number) => {
    const c: Conn = { send: () => {} };
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name, role }));
    return c;
  };
  const meC = join('shooter', shooter);
  const foeC = join('foe', foeRole);
  const state = (c: Conn): PlayerState => room['peers'].get(c)!.state;
  const [me, foe] = [state(meC), state(foeC)];
  const kit = KITS[shooter];
  Object.assign(me, STILL, {
    ...(shooter === ROLE.NINJA ? { ammo: ARROWS, mag: 1 } : { ammo: kit.ammo, mag: kit.mag }),
    ...{ wield: false, x: 0, y: 1, z: 0, yaw: EAST, ground: true, fury: 600 },
  });
  Object.assign(foe, STILL, { x: FAR, y: 1, z: 0, yaw: -EAST, ground: true });
  Object.assign(foe, { hp: KITS[foeRole].hp, armor: SUPER_ARMOR });
  let seq = 0;
  const hold = (n: number, keys: number, look = { yaw: EAST, pitch: 0 }) => {
    for (let k = 0; k < n; k++) {
      room.receive(meC, encodeInput({ seq: seq++, keys, ...look, view: room['ticks'] }));
      room.tick();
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
  return { hold, sent, me, foe };
};

/** The look from the shooter's eye to the height `share` of the foe's body, `side` m to his right of the line. */
const aim = (p: PlayerState, share: number, side = 0) => {
  const front = FAR - PLAYER_R;
  return {
    yaw: EAST + Math.atan2(side, front),
    pitch: Math.atan2(1 + share * heightOf(p) - (1 + eyeHeight(p)), front),
  };
};
/** Where on the body a hit lands, and what it severs. A hit 0.35 m off the axis is on an arm or leg. */
const SPOTS = [
  ['the head', 0.95, 0, LIMB.HEAD],
  ['the chest', 0.65, 0, LIMB.NONE],
  ['the right arm', 0.65, 0.35, LIMB.ARM_R],
  ['the left arm', 0.65, -0.35, LIMB.ARM_L],
  ['the right leg', 0.3, 0.35, LIMB.LEG_R],
  ['the left leg', 0.3, -0.35, LIMB.LEG_L],
] as const;

/** Draws the bow `draw` ticks at the look, raised by the arrow's fall over FAR, looses, and lets the arrow fly. */
const loose = (m: ReturnType<typeof duel>, draw: number, spot = aim(m.foe, 0.65)) => {
  const v = ARROW_SPEED[draw > CHARGE_TICKS ? 2 : draw > CHARGE_TAP ? 1 : 0];
  const fall = (GRAVITY * ARROW_FALL * FAR) / (2 * v ** 2);
  const look = { ...spot, pitch: spot.pitch + fall };
  m.hold(1, 0, look);
  m.hold(draw, FIRE, look);
  m.hold(60, 0, look);
};
/** Fires the harpoon at the look, and lets the bolt fly. */
const harpoon = (m: ReturnType<typeof duel>, look = aim(m.foe, 0.65)) => {
  m.hold(1, 0, look);
  m.hold(1, FIRE, look);
  m.hold(20, 0, look);
};

describe('the bow and the harpoon put any foe down in one hit (the user, 2026-12-10)', () => {
  it.each([
    ['a tap', 1, 2],
    ['a half draw', CHARGE_TAP + 1, 4],
  ])('but not with %s’s arrow, which takes its points, the armour first', (_, draw, hp) => {
    for (const armor of [0, 1, SUPER_ARMOR]) {
      const m = duel(ROLE.NINJA);
      m.me.fury = 0;
      m.foe.armor = armor;
      loose(m, draw);
      const left = Math.max(0, armor - hp);
      const lost = Math.max(0, hp - armor);
      expect(m.foe, `armour ${armor}`).toMatchObject({ armor: left, hp: 8 - lost, down: 0 });
      expect(m.foe.lost ?? LIMB.NONE).toBe(LIMB.NONE);
    }
  });

  it('takes no limb off with an arrow that does not kill, and does with the one that does', () => {
    const at = (hp: number) => {
      const m = duel(ROLE.NINJA);
      Object.assign(m.me, { fury: 0 });
      Object.assign(m.foe, { armor: 0, hp });
      loose(m, CHARGE_TAP + 1, aim(m.foe, 0.3, 0.35));
      return [m.foe.down > 0, m.foe.lost ?? LIMB.NONE];
    };
    expect(at(8)).toEqual([false, LIMB.NONE]);
    expect(at(4)).toEqual([true, LIMB.LEG_R]);
  });

  it('with a full draw’s arrow, through full super armour', () => {
    const m = duel(ROLE.NINJA);
    loose(m, CHARGE_TICKS + 1);
    expect(m.me.shots).toBe(1);
    expect(m.foe.down).toBeGreaterThan(0);
    expect(m.foe).toMatchObject({ hp: 0, armor: 0 });
  });

  it('with a harpoon bolt, through full super armour, on every class', () => {
    for (const role of [ROLE.MARINE, ROLE.NINJA, ROLE.XENO, ROLE.HUNTER]) {
      const m = duel(ROLE.HUNTER, role);
      harpoon(m);
      expect(m.foe.down, `role ${role}`).toBeGreaterThan(0);
    }
  });

  it('reaches 300 m with the bow, 250 m with the harpoon', () => {
    expect([ARROW_RANGE, HARPOON_RANGE]).toEqual([300, 250]);
  });
});

describe('the bow and the harpoon sever what they hit (the user, 2026-12-10)', () => {
  it.each(SPOTS)('an arrow to %s', (_, share, side, limb) => {
    const m = duel(ROLE.NINJA);
    loose(m, CHARGE_TICKS + 1, aim(m.foe, share, side));
    expect(m.foe.down).toBeGreaterThan(0);
    expect(m.foe).toMatchObject({ lost: limb, shred: false });
    expect(m.sent()).toMatchObject({ lost: limb, shred: false });
  });

  it.each(SPOTS)('a harpoon to %s', (_, share, side, limb) => {
    const m = duel(ROLE.HUNTER);
    harpoon(m, aim(m.foe, share, side));
    expect(m.foe.down).toBeGreaterThan(0);
    expect(m.foe).toMatchObject({ lost: limb, shred: false });
    expect(m.sent()).toMatchObject({ lost: limb, shred: false });
  });

  it('severs the head of any class, the xeno and the Hunter too', () => {
    for (const role of [ROLE.NINJA, ROLE.XENO, ROLE.HUNTER]) {
      const m = duel(ROLE.HUNTER, role);
      harpoon(m, aim(m.foe, 0.95));
      expect(m.foe, `role ${role}`).toMatchObject({ lost: LIMB.HEAD, shred: false });
      const n = duel(ROLE.NINJA, role);
      loose(n, CHARGE_TICKS + 1, aim(n.foe, 0.3, 0.35));
      expect(n.foe, `role ${role}`).toMatchObject({ lost: LIMB.LEG_R, shred: false });
    }
  });
});
