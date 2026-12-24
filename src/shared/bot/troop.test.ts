// The Hunters of a commander's squads (troop.ts, the user, 2026-12-24): guns down to 2.5 m, and no
// warning shot at another bot; every other bot as before.
import { describe, expect, it } from 'vitest';
import { step, STRIKE } from '../gun';
import { KITS, ROLE } from '../kit';
import { spawn } from '../physics';
import { FLAG, KEY, TEX } from '../types';
import type { FlagState, PlayerState } from '../types';
import { build } from '../world';
import { PAST } from './constants';
import { fails } from './combat';
import { Bot, personaOf } from './index';
import type { Seen, Sight } from './index';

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
/** Every weapon each class shoots with, full. */
const GUNS: Record<number, Partial<PlayerState>> = {
  [ROLE.HUNTER]: { ammo: 12, mag: 1, side: 60, sideMag: 15, rifle: 0, clip: 0 },
  [ROLE.NINJA]: { ammo: 12, mag: 1, side: 30, sideMag: 10 },
  [ROLE.MARINE]: { ammo: 60, mag: 15 },
};
/** A bot of the default skill whose first shots are none of those it sends past anyway (fails()). */
const ID = [...Array(32).keys()].find(id => {
  const { warn, fail } = personaOf(id, 4);
  return Array.from({ length: warn }, (_, k) => k).every(k => !fails(id, k, fail));
})!;
const HANDS = KEY.FIRE | KEY.SPECIAL | KEY.RAIL | KEY.RIFLE | KEY.FISTS | KEY.BLADE;

interface Fight {
  role?: number;
  /** Under a commander's order: the tactics. Else capture the flag. */
  order?: boolean;
  byHand?: boolean;
  /** The enemy's distance at tick `k`, metres. */
  d: (k: number) => number;
  ticks?: number;
}

/** A bot stood still before one enemy: whether it holds the blades, and how far off him each shot goes (m), by tick. */
const play = ({ role = ROLE.HUNTER, order = false, byHand = false, d, ticks = 300 }: Fight) => {
  const guns = GUNS[role];
  const state = { ...spawn(ID, world, 0, 0), blade: true, ...guns };
  const me: Seen = { id: ID, team: 0, state };
  const foe: Seen = {
    id: 99,
    team: 1,
    state: { ...spawn(99, world, 0, 1), x: 0 },
    ...(byHand ? { byHand } : { bot: true }),
  };
  const bot = new Bot(ID, 4);
  const blades: boolean[] = [];
  const off: number[] = [];
  for (let seq = 0; seq < ticks; seq++) {
    foe.state.z = me.state.z - d(seq);
    const s: Sight = { me, others: [foe], flags: [home, home], world, kit: KITS[role] };
    const i = bot.think(order ? { ...s, order: { to: [0, 0, 10] } } : s);
    const hit = step(me.state, { ...i, keys: i.keys & HANDS, seq }, world, 0, true, [], KITS[role]);
    blades.push(!!me.state.wield);
    if (hit !== STRIKE.NONE && !me.state.wield) {
      off.push(Math.abs(Math.sin(i.yaw)) * d(seq));
    }
  }
  return { blades, off };
};

/** From 8 m, a gun in hand, to `d` metres off for the last 4 s: whether it holds the blades there. */
const closing = (d: number, o: Partial<Fight> = {}) => {
  const { blades } = play({ ...o, d: k => (k < 120 ? 8 : d), ticks: 360 });
  expect(blades.slice(60, 119)).not.toContain(true);
  return new Set(blades.slice(180));
};

describe('a troop Hunter’s blades', () => {
  it.each([3, 4, 4.9])(
    'keeps a gun in hand at %d m, where capture the flag draws the blades',
    d => {
      expect(closing(d, { order: true })).toEqual(new Set([false]));
      expect(closing(d)).toEqual(new Set([true]));
    },
  );

  it('takes them at 2 m in both', () => {
    expect(closing(2, { order: true })).toEqual(new Set([true]));
    expect(closing(2)).toEqual(new Set([true]));
  });

  it('leaves another class’s where they are: the ninja’s katana at 4 m', () => {
    expect(closing(4, { role: ROLE.NINJA, order: true })).toEqual(new Set([true]));
  });
});

describe('a troop Hunter’s warning shots', () => {
  const warn = personaOf(ID, 4).warn;
  /** How many shots at an enemy 14 m off are warnings, of its first `warn`. */
  const warned = (o: Partial<Fight>) => {
    const { off } = play({ ...o, d: () => 14, ticks: 900 });
    expect(off.length).toBeGreaterThan(warn);
    // A warning goes PAST off to the letter, the aim's wander left out.
    const past = 14 * Math.sin(Math.atan2(PAST, 14));
    return off.slice(0, warn).filter(m => Math.abs(m - past) < 1e-6).length;
  };

  it('are none at another bot in the tactics, and whole at a person’s hero', () => {
    expect(warn).toBeGreaterThan(0);
    expect(warned({ order: true })).toBe(0);
    expect(warned({ order: true, byHand: true })).toBe(warn);
  });

  it('are as before in the other modes, at a bot and at a person', () => {
    expect(warned({})).toBe(warn);
    expect(warned({ byHand: true })).toBe(warn);
  });

  it.each([ROLE.MARINE, ROLE.NINJA])('are as before of class %i in the tactics', role => {
    expect(warned({ role, order: true })).toBe(warn);
    // To the letter: the shots at a bot are those at a person.
    expect(play({ role, order: true, d: () => 14 })).toEqual(
      play({ role, order: true, byHand: true, d: () => 14 }),
    );
  });
});
