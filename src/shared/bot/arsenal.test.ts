// The bots use every weapon they have found (the user, 2026-12-04): hand to hand close by, what they
// throw and shoot farther; the ninja and the Hunter fetch theirs at the racks.
import { describe, expect, it } from 'vitest';
import { Bot } from './index';
import type { Seen } from './index';
import { step, STRIKE } from '../gun';
import { KITS, ROLE } from '../kit';
import { HIGHLINE } from '../map';
import { spawn } from '../physics';
import { ARROW, ARROW_FULL } from '../ninja/constants';
import { FLAG, KEY, TEX } from '../types';
import type { FlagState, PlayerState } from '../types';
import { build } from '../world';

const world = build({
  brushes: [{ min: [-50, -5, -50], max: [50, 0, 50], top: TEX.TILE, side: TEX.TILE }],
  teams: [
    { base: [0, 0, 40], spawns: [[0, 0, 10, 0]] },
    { base: [0, 0, -40], spawns: [[0, 0, -10, Math.PI]] },
  ],
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
});
const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };

/** Every weapon of the class, full. */
const full = (role: number): Partial<PlayerState> => {
  const kit = KITS[role];
  const ninja = role === ROLE.NINJA;
  if (role === ROLE.MARINE) {
    const { ammo, mag, rail, cap, rifle, clip } = kit;
    return { blade: true, ammo, mag, rail, cap, rifle, clip, nades: 3, flak: 12, shells: 2 };
  }
  return {
    blade: true,
    ammo: kit.ammo,
    mag: kit.mag,
    side: 30,
    sideMag: 10,
    rail: 0,
    cap: kit.cap,
    rifle: ninja ? kit.rifle : 0,
    clip: ninja ? kit.clip : 0,
  };
};

const HANDS = ['gun', 'blade', 'rail', 'rifle', 'side', 'flak'] as const;
const handOf = (p: PlayerState) =>
  HANDS[p.flaked ? 5 : p.sided ? 4 : p.rifled ? 3 : p.railed ? 2 : p.wield ? 1 : 0];

/** The weapons that struck, over `n` ticks with an enemy `d` metres ahead who does not move. */
const struck = (role: number, d: number, more: Partial<PlayerState> = full(role), n = 3600) => {
  const me: Seen = { id: 0, team: 0, state: { ...spawn(0, world, 0, 0), blade: true, ...more } };
  const foe: Seen = { id: 9, team: 1, state: { ...spawn(1, world, 0, 1), x: 0, z: 10 - d } };
  const bot = new Bot(0, 7);
  const out = new Set<string>();
  for (let seq = 0; seq < n; seq++) {
    // Never short of ammunition: an empty weapon leaves the fight to the others.
    if (more.ammo) {
      Object.assign(me.state, { ammo: more.ammo, side: 30, rifle: more.rifle, flak: more.flak });
    }
    const i = bot.think({ me, others: [foe], flags: [home, home], world, kit: KITS[role] });
    // Stood still: it is about the trigger and the hand.
    const hands =
      KEY.FIRE | KEY.SPECIAL | KEY.RAIL | KEY.RIFLE | KEY.FISTS | KEY.BLADE | KEY.RELOAD;
    const s = step(me.state, { ...i, keys: i.keys & hands, seq }, world, 0, true, [], KITS[role]);
    if (s !== STRIKE.NONE) {
      out.add(s === STRIKE.NADE ? 'nade' : handOf(me.state));
    }
  }
  return [...out].sort();
};

describe('Bot: the arsenals', () => {
  it.each([
    [ROLE.NINJA, 2, ['blade', 'rail']],
    [ROLE.NINJA, 10.5, ['nade', 'rail', 'side']],
    [ROLE.NINJA, 18, ['gun', 'nade', 'side']],
    [ROLE.NINJA, 30, ['gun']],
    [ROLE.MARINE, 2, ['blade', 'flak']],
    [ROLE.MARINE, 10, ['flak', 'gun', 'rail']],
    [ROLE.MARINE, 18, ['flak', 'gun', 'nade', 'rail', 'rifle']],
    [ROLE.MARINE, 45, ['rifle']],
    [ROLE.HUNTER, 2, ['blade']],
    [ROLE.HUNTER, 10, ['rifle', 'side']],
    [ROLE.HUNTER, 15, ['rail', 'rifle', 'side']],
    [ROLE.HUNTER, 30, ['gun', 'rail']],
  ])('class %i at %i m fights with %j', (role, d, want) => {
    expect(struck(role, d)).toEqual(want);
  });

  // Only a full draw kills a fresh foe (the user, 2026-12-24): early close by or on a wounded one alone.
  it.each([
    [30, {}, ARROW_FULL],
    [18, {}, ARROW_FULL],
    [18, { hp: 4 }, ARROW + 1],
    [18, { hp: 4, armor: 2 }, ARROW_FULL],
    [12, {}, ARROW + 1],
  ])('draws the bow fully at %i m on a foe %j, or lets go early (%i)', (d, hurt, want) => {
    const kit = KITS[ROLE.NINJA];
    const state = { ...spawn(0, world, 0, 0), blade: true, ammo: kit.ammo, mag: kit.mag };
    const me: Seen = { id: 0, team: 0, state };
    const foe: Seen = {
      id: 9,
      team: 1,
      state: { ...spawn(1, world, 0, 1), armor: 0, x: 0, z: 10 - d, ...hurt },
    };
    const bot = new Bot(0, 7);
    const powers: number[] = [];
    for (let seq = 0; seq < 1200; seq++) {
      const i = bot.think({ me, others: [foe], flags: [home, home], world, kit });
      const keys = i.keys & (KEY.FIRE | KEY.SPECIAL | KEY.BLADE);
      if (step(state, { ...i, keys, seq }, world, 0, true, [], kit) === STRIKE.SHOT) {
        powers.push(state.power!);
      }
    }
    expect(powers.length).toBeGreaterThan(4);
    expect(new Set(powers)).toEqual(new Set([want]));
  });

  it('discharges the rail gun when they are round him', () => {
    const me: Seen = {
      id: 0,
      team: 0,
      state: { ...spawn(0, world, 0, 0), ammo: -1, rail: 240, cap: 80 },
    };
    const at = (id: number, x: number): Seen => ({
      id,
      team: 1,
      state: { ...spawn(1, world, 0, id), x, z: 7.5 },
    });
    const bot = new Bot(0, 7);
    const strikes = Array.from({ length: 180 }, (_, seq) => {
      const i = bot.think({ me, others: [at(8, -1), at(9, 1)], flags: [home, home], world });
      const keys = i.keys & (KEY.FIRE | KEY.SPECIAL | KEY.RAIL);
      return step(me.state, { ...i, keys, seq }, world, 0);
    });
    expect(strikes).toContain(STRIKE.RING);
  });

  it('draws the katana rather than keep an empty gun in hand', () => {
    expect(struck(ROLE.MARINE, 2, { ammo: 0, mag: 0 }, 600)).toEqual(['blade']);
  });

  it.each([ROLE.NINJA, ROLE.HUNTER])('class %i keeps its blades with nothing found', role => {
    expect(struck(role, 2, {}, 600)).toEqual(['blade']);
    expect(struck(role, 18, {}, 600)).toEqual([]);
  });

  it.each([
    [ROLE.NINJA, 'shuriken rack'],
    [ROLE.HUNTER, 'pistol rack'],
  ])('class %i fetches its weapon at the gun rack', (role, why) => {
    const w = build(HIGHLINE);
    const rack = HIGHLINE.teams[0].rack!;
    const me: Seen = {
      id: 0,
      team: 0,
      state: {
        ...spawn(0, w, 0, 0),
        ...full(role),
        side: -1,
        x: rack[0],
        y: rack[1],
        z: rack[2] + 6,
      },
    };
    const bot = new Bot(0);
    const whys = new Set<string>();
    for (let seq = 0; seq < 600 && (me.state.side ?? -1) < 0; seq++) {
      const i = bot.think({ me, others: [], flags: [home, home], world: w, kit: KITS[role] });
      whys.add(bot.view().why);
      step(me.state, { ...i, seq }, w, 0, true, [], KITS[role]);
    }
    expect(whys).toContain(why);
    expect(me.state.side).toBeGreaterThan(0);
  });
});
