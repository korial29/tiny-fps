// The bots and the flak shotgun (the user, 2026-12-01): they fetch it at their rack, fire both
// barrels point-blank, shards at mid range, their other guns farther, and load it out of a fight.
import { describe, expect, it } from 'vitest';
import { Bot } from './index';
import type { Seen, Sight } from './index';
import { FLAK_LOAD, FLAK_MAX } from '../flak/constants';
import { step, STRIKE } from '../gun';
import type { Strike } from '../gun';
import { KITS, ROLE } from '../kit';
import { HIGHLINE } from '../map';
import { spawn } from '../physics';
import { FLAG, KEY, TEX } from '../types';
import type { FlagState, PlayerState } from '../types';
import { build } from '../world';
import { FLAK } from './constants';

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

/** A red marine at z 10 with the flak shotgun loaded and `more`, facing -z. */
const marine = (more: Partial<PlayerState> = {}): Seen => ({
  id: 0,
  team: 0,
  state: {
    ...spawn(0, world, 0, 0),
    ammo: 60,
    mag: 30,
    flak: FLAK_MAX,
    shells: FLAK_LOAD,
    ...more,
  },
});
/** A blue player standing still `d` metres ahead of z 10. */
const enemy = (d: number): Seen => ({
  id: 9,
  team: 1,
  state: { ...spawn(1, world, 0, 1), x: 0, z: 10 - d },
});

/** `n` ticks of the bot and the step with `others` about: what each step struck and the keys pressed. */
const play = (me: Seen, others: Seen[], n: number, extra: Partial<Sight> = {}) => {
  const bot = new Bot(0, 7);
  const strikes: Strike[] = [];
  const keys: number[] = [];
  for (let seq = 0; seq < n; seq++) {
    const intent = bot.think({ me, others, flags: [home, home], world, ...extra });
    // Stood still: the fight is about the trigger and the hand, not the strafe.
    const hands = KEY.FIRE | KEY.SPECIAL | KEY.RAIL | KEY.RIFLE | KEY.RELOAD;
    const fired = step(
      me.state,
      { ...intent, keys: intent.keys & hands, seq },
      world,
      0,
      true,
      [],
      extra.kit,
    );
    strikes.push(fired);
    keys.push(intent.keys);
  }
  return { strikes, keys, bot };
};

describe('Bot: the flak shotgun', () => {
  it('fires both barrels at once at an enemy close by', () => {
    const me = marine();
    const { strikes } = play(me, [enemy(4)], 180);
    expect(strikes).toContain(STRIKE.BUCK);
  });

  it('fires one barrel of shards at mid range, never both', () => {
    const me = marine();
    const { strikes } = play(me, [enemy(15)], 180);
    expect(strikes).toContain(STRIKE.FLAK);
    expect(strikes).not.toContain(STRIKE.BUCK);
  });

  it('fights with its rail gun past the flak’s range', () => {
    const me = marine({ ammo: -1, mag: 0, rail: 240, cap: 80 });
    const { strikes, keys } = play(me, [enemy(26)], 180);
    expect(keys.some(k => (k & FLAK) === FLAK)).toBe(false);
    expect(strikes).toContain(STRIKE.RAIL);
    expect(strikes).not.toContain(STRIKE.FLAK);
  });

  it('takes another gun rather than reload in a fight, and loads the barrels out of one', () => {
    const empty = marine({ shells: 0, flak: 10 });
    const fight = play(empty, [enemy(8)], 180);
    // The first tick has met no enemy yet: it starts to load, then drops it for the gun.
    expect(fight.keys.slice(1).some(k => (k & FLAK) === FLAK)).toBe(false);
    expect(fight.strikes).toContain(STRIKE.SHOT);
    expect(fight.strikes).not.toContain(STRIKE.FLAK);
    // Alone: the shotgun in hand and RELOAD, till both barrels hold a shell.
    const calm = marine({ shells: 1, flak: 10 });
    const { keys } = play(calm, [], 120);
    expect(keys[0] & KEY.RELOAD).toBeTruthy();
    expect(calm.state.shells).toBe(FLAK_LOAD);
    expect((keys.at(-1)! & FLAK) === FLAK).toBe(false);
  });

  it('reloads it when it is its only gun, even in a fight', () => {
    const me = marine({ ammo: -1, mag: 0, shells: 0, flak: 10 });
    const { strikes } = play(me, [enemy(10)], 240);
    expect(strikes).toContain(STRIKE.FLAK);
  });

  it('fires it as the wrist laser it is for the Hunter: a held stream, never both barrels', () => {
    const me = marine({ ammo: -1, mag: 0, rail: -1, rifle: -1, shells: 0, flak: 60 });
    const { keys, strikes } = play(me, [enemy(20)], 120, { kit: KITS[ROLE.HUNTER] });
    expect(keys.some(k => (k & FLAK) === FLAK)).toBe(true);
    expect(keys.some(k => k & KEY.SPECIAL)).toBe(false);
    expect(strikes).toContain(STRIKE.PULSE);
  });

  it('fetches the wrist laser as the Hunter from the rocket rack on HIGHLINE, even one just passed', () => {
    const w = build(HIGHLINE);
    const kit = KITS[ROLE.HUNTER];
    for (const [team, off] of [
      [0, -6],
      [1, 6],
    ] as const) {
      const [x, y, z] = HIGHLINE.teams[team].rocket!;
      const me: Seen = {
        id: 0,
        team,
        state: { ...spawn(team, w, 0, team, kit), x, y, z: z + off },
      };
      const bot = new Bot(team);
      for (let k = 0; k < 600 && (me.state.flak ?? -1) < 0; k++) {
        const intent = bot.think({ me, others: [], flags: [home, home], world: w, kit });
        step(me.state, { ...intent, seq: k }, w, team, true, [], kit);
      }
      expect(me.state.flak, `team ${team}`).toBe(kit.flak);
    }
  });

  it('walks to its team’s flak rack on its way on HIGHLINE and takes the shotgun, not back to one behind', () => {
    const w = build(HIGHLINE);
    for (const [team, off, takes] of [
      [0, 8, true],
      [1, -8, true],
      [0, -6, false],
      [1, 6, false],
    ] as const) {
      const rack = HIGHLINE.teams[team].flak!;
      const me: Seen = {
        id: 0,
        team,
        state: {
          ...spawn(team, w, 0, team),
          x: rack[0],
          y: rack[1],
          // Red attacks toward -z: +8 comes up to the rack, -6 has passed it.
          z: rack[2] + off,
          ammo: 10,
          blade: true,
        },
      };
      const bot = new Bot(team);
      const whys = new Set<string>();
      for (let k = 0; k < (takes ? 600 : 120) && (me.state.flak ?? -1) < 0; k++) {
        const intent = bot.think({ me, others: [], flags: [home, home], world: w });
        whys.add(bot.view().why);
        step(me.state, { ...intent, seq: k }, w, team);
      }
      expect(whys.has('flak rack'), `team ${team}, ${off} m`).toBe(takes);
      if (takes) {
        expect(me.state.flak, `team ${team}`).toBe(FLAK_MAX);
      }
    }
  });
});
