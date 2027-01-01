// The solo conquest (the user, 2026-12-16), after the Dune 2000 campaign map (an original design):
// 4 regions of 3 territories, the player's class against the two others, each rival holding its
// own region and tranquility neutral. Names, links and the tuned numbers below are proposals
// from the same day, agreed with the design.
import { GARRISON } from '../../shared/infiltration/data';
import type { BossKind } from '../../shared/boss/kinds';
import { ROLE } from '../../shared/kit';
import type { GameMode } from '../../shared/mode';
import type { Mission } from './types';

/** The three factions; the xeno is none (it only raids). Also the playable classes. */
export const FACTIONS: readonly number[] = [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER];

/** Each faction's name by its class (the user, 2026-12-16). */
export const FACTION_NAMES: Readonly<Record<number, string>> = {
  [ROLE.MARINE]: 'Terran',
  [ROLE.NINJA]: 'Hyōkō',
  [ROLE.HUNTER]: 'Krigare',
};

/** A faction's colours on the map: its wash and border, the highlight, the shade under both. */
export interface FactionColours {
  main: string;
  light: string;
  dark: string;
}

/**
 * Each faction's colours by its class (the user, 2026-12-16): three hues far apart and apart
 * from the planet's sand, grass, grey city, sea, moon and lava, told apart under deuteranopia
 * too (no red-green pair): Terran cobalt, Hyōkō ice cyan (ice-light), Krigare raspberry
 * (warrior). The gold and crimson first chosen read as the beach and Seraphfall's lava.
 */
export const FACTION_COLOURS: Readonly<Record<number, FactionColours>> = {
  [ROLE.MARINE]: { main: '#3a5cff', light: '#d4ddff', dark: '#0c1a66' },
  [ROLE.NINJA]: { main: '#4fe6ff', light: '#eafcff', dark: '#0a4f60' },
  [ROLE.HUNTER]: { main: '#ff2f6e', light: '#ffd0de', dark: '#6a0a28' },
};

/**
 * Each faction's crest, 11 x 12 cells, shown on every territory it holds: a shield in its main
 * colour (M) bearing its sign in its light colour (L), shaded (D), outlined (k); '.' is clear.
 * Original signs: Terran a star, Hyōkō an ice crystal, Krigare a horned helm.
 */
export const FACTION_CRESTS: Readonly<Record<number, readonly string[]>> = {
  [ROLE.MARINE]: [
    'kkkkkkkkkkk',
    'kMMMMLMMMMk',
    'kMMMMLMMMMk',
    'kMMMLLLMMMk',
    'kLLLLLLLLLk',
    'kMLLLLLLLMk',
    'kMMLLLLLMMk',
    '.kMLLMLLMk.',
    '.kLLMMMLLk.',
    '..kMMMMMk..',
    '...kMMMk...',
    '....kkk....',
  ],
  [ROLE.NINJA]: [
    'kkkkkkkkkkk',
    'kMMMMLMMMMk',
    'kMLMMLMMLMk',
    'kMMLMLMLMMk',
    'kMMMLLLMMMk',
    'kLLLLDLLLLk',
    'kMMMLLLMMMk',
    '.kMLMLMLMk.',
    '.kLMMLMMLk.',
    '..kMMLMMk..',
    '...kMMMk...',
    '....kkk....',
  ],
  [ROLE.HUNTER]: [
    'kkkkkkkkkkk',
    'kLMMMMMMMLk',
    'kLMMMMMMMLk',
    'kMLMLLLMLMk',
    'kMMLLLLLMMk',
    'kMMLLLLLMMk',
    'kMMLDLDLMMk',
    '.kMLLMLLMk.',
    '.kMMLMLMMk.',
    '..kMMMMMk..',
    '...kMMMk...',
    '....kkk....',
  ],
};

/** Owner value of a territory held by no faction. */
export const NEUTRAL = -1;

/** Bot levels, Rules.botSkill: 0 (novice) to 7 (godlike). */
export const SKILLS = 8;

export interface Territory {
  id: string;
  name: string;
  /** The map's key in MAPS where its matches are played. */
  region: string;
}

const T = (id: string, name: string, region: string): Territory => ({ id, name, region });

/** The 12 territories, 3 a region, the first of a faction's region being its capital. */
export const TERRITORIES: readonly Territory[] = [
  T('cinder-roof', 'Cinder Roof', 'highline'),
  T('antenna-row', 'Antenna Row', 'highline'),
  T('gutter-mile', 'Gutter Mile', 'highline'),
  T('driftwood-cove', 'Driftwood Cove', 'landfall'),
  T('salt-flats', 'Salt Flats', 'landfall'),
  T('wreck-point', 'Wreck Point', 'landfall'),
  T('dust-basin', 'Dust Basin', 'tranquility'),
  T('crater-rim', 'Crater Rim', 'tranquility'),
  T('silent-ridge', 'Silent Ridge', 'tranquility'),
  T('ash-chapel', 'Ash Chapel', 'seraphfall'),
  T('broken-nave', 'Broken Nave', 'seraphfall'),
  T('bell-ruins', 'Bell Ruins', 'seraphfall'),
];

/** The regions in ring order: each borders the next, the last borders the first. */
export const REGIONS: readonly string[] = ['highline', 'landfall', 'tranquility', 'seraphfall'];

/** Cross links between regions, one or two a pair of the ring. Inside a region all 3 are linked. */
const CROSS: readonly (readonly [string, string])[] = [
  ['antenna-row', 'salt-flats'],
  ['gutter-mile', 'wreck-point'],
  ['wreck-point', 'dust-basin'],
  ['salt-flats', 'crater-rim'],
  ['silent-ridge', 'broken-nave'],
  ['silent-ridge', 'bell-ruins'],
  ['bell-ruins', 'cinder-roof'],
];

/** The adjacency, symmetric by construction, by territory id. */
export const NEIGHBOURS: Readonly<Record<string, readonly string[]>> = (() => {
  const n: Record<string, string[]> = {};
  for (const t of TERRITORIES) {
    n[t.id] = [];
  }
  const link = (a: string, b: string) => {
    n[a].push(b);
    n[b].push(a);
  };
  for (const a of TERRITORIES) {
    for (const b of TERRITORIES) {
      if (a.id < b.id && a.region == b.region) {
        link(a.id, b.id);
      }
    }
  }
  for (const [a, b] of CROSS) {
    link(a, b);
  }
  return n;
})();

/** Each faction's capital, in its own region; tranquility has none. Losing it ends the conquest. */
export const CAPITAL: Readonly<Record<number, string>> = {
  [ROLE.MARINE]: 'cinder-roof',
  [ROLE.HUNTER]: 'driftwood-cove',
  [ROLE.NINJA]: 'ash-chapel',
};

/**
 * Whether the capital is Landfall's, Driftwood Cove: the one defended by the landing on its
 * beachhead (a counter-attack on it, the rival landing first: Rules.landFirst; the user,
 * 2026-12-19: "Landfall partout"), and the one that never draws the offensive. Landfall's generated
 * territories keep their pools' draws.
 */
export const landsAt = (territory: string): boolean => territory == CAPITAL[ROLE.HUNTER];

/** A faction's capital's boss: any but the Dictator, whose fight is the palace's. */
export type CapitalBoss = Exclude<BossKind, 'dictator'>;

/**
 * The boss that guards a faction's capital, by territory (the user, 2026-12-25: "instead of a normal
 * match for the taking of the capital, have a boss in 2 phases"): the Jarl in his den on Driftwood
 * Cove (docs/JARL.md), the Dreadnought in its yard on Cinder Roof (docs/DREADNOUGHT.md), Kazehime
 * in her nave at Ash Chapel (docs/KAZEHIME.md).
 */
const CAPITAL_BOSSES: Readonly<Record<string, CapitalBoss>> = {
  [CAPITAL[ROLE.HUNTER]]: 'jarl',
  [CAPITAL[ROLE.MARINE]]: 'dreadnought',
  [CAPITAL[ROLE.NINJA]]: 'kazehime',
};

/** The boss the attack on `territory`'s capital fights, where its own faction holds it. */
export const bossAt = (territory: string): CapitalBoss | undefined => CAPITAL_BOSSES[territory];

/**
 * The mode of an attack on a rival's capital: its boss's fight, else capture the flag with its
 * champion (POOLS).
 */
export const capitalMode = (territory: string): GameMode => (bossAt(territory) ? 'boss' : 'ctf');

/**
 * The territories that play their region's hand-made map, the first of each region: the three
 * capitals and Dust Basin. The others play a variant drawn afresh each match where the region's
 * map has a generator (shared/gen/), the hand-made one until then (the user, 2026-12-16).
 */
export const MAIN: ReadonlySet<string> = new Set(
  TERRITORIES.filter((t, i) => TERRITORIES.findIndex(u => u.region == t.region) == i).map(
    t => t.id,
  ),
);

/** The dictator's palace: locked until the player holds every territory, then the boss fight (palace.ts). */
export const PALACE = 'palace';

/** Targets offered each turn: 2 or 3 (all when fewer are within reach). */
export const OFFERS = [2, 3] as const;

/** Chance a rival takes one neutral territory next to its own, each enemy phase. */
export const RIVAL_EXPAND = 0.5;

/** Chance a rival with no neutral neighbour takes one from the other rival (never the player's). */
export const RIVAL_CLASH = 0.3;

/** A territory the player took stays open to an uprising this many turns (counting its own). */
export const UPRISING_TURNS = 3;

/** Weights of the event against the player; an impossible kind is dropped, the rest renormalised. */
export const EVENT_WEIGHTS = { counter: 0.5, raid: 0.25, uprising: 0.25 } as const;

// Shorter matches, so that the conquest keeps its pace (the user, 2026-12-18): 2 captures, 10
// frags, 3 waves, 5 minutes on the clock. Conquest's alone: other rooms keep RULES and the modes'.

/** Survival's match is won by holding out this many waves. */
export const SURVIVE_WAVES = 3;

/** Capture the flag's match is won at this many captures. */
export const CAPTURES = 2;

/** Deathmatch's match is won at this many frags. */
export const FRAGS = 10;

/**
 * King of the hill's match is won at this many seconds held (Rules.scoreLimit in zone), shorter
 * than the mode's own ZONE_SCORE for the conquest's pace.
 */
export const ZONE_HOLD = 60;

/** The clock of capture the flag, deathmatch and the zone, in seconds. */
export const MATCH_TIME = 300;

/**
 * The bots' ranks around the player's (Rules.botRankSpread, the user, 2026-12-18): varied but
 * close, so no fight is far harder than the player's own rank. Shuffled each match.
 */
export const RANK_SPREAD: readonly number[] = [-2, -1, 0, 0, 1];

/**
 * The XP of a won match grows with the matches won in a row before it (the main session on the
 * user's delegation, 2026-12-18): +10 % a win, up to +50 % at 5 wins; a defeat resets the count.
 */
export const STREAK_XP = { step: 0.1, max: 5 } as const;

/** The XP bonus of a match played after `streak` wins in a row, as a fraction (0.3 = +30 %). */
export const streakBonus = (streak: number): number =>
  STREAK_XP.step * Math.min(Math.max(streak, 0), STREAK_XP.max);

/**
 * A rival capital's champion (Rules.champion, the user, 2026-12-18: in gold, his health in view):
 * this many ranks over the player's, clamped to the ladder. One a capital attack.
 */
export const CHAMPION_RANKS = 3;

/**
 * Escalation: the offensive's rival (offensive/data.ts, its budget and its troops' rank) grows with
 * the territories the player holds (3 at the start): a tier per threshold reached. Holding 6 or
 * more is tier 1, 9 or more tier 2. Holding rather than having taken makes losing ground ease the
 * next fight.
 */
export const TIER_AT: readonly number[] = [0, 6, 9];

/**
 * Rules.maxPlayers of every conquest match: the most fighters on the map at once, the player, the
 * escorts, a raid's xenos and the Dictator's guards included (the user, 2026-12-24: "12 fighters at
 * most"; the room's full 16 earlier that day, 4, 6 then 8 by tier before).
 */
export const FIELD = 12;

/** Rules.bots by game mode: players in the room, the player included, whatever the territories held. */
export const BOTS: Readonly<Record<GameMode, number>> = {
  ctf: FIELD, // 6 v 6
  deathmatch: FIELD,
  // 3 allies against the waves: the room is already full from the first wave on, and more allies
  // would take the xenos' places (survival/index.ts waveSize()).
  survival: 8,
  zone: FIELD, // king of the hill, two teams as in capture the flag
  // The night infiltration (the user, 2026-12-28): the player alone against the officer, his 2
  // bodyguards and 8 guards, whatever his rank or bonuses.
  assassination: 1 + GARRISON,
  escort: FIELD, // two teams, the VIP among the escorts (the uprising's, in teams)
  // The Dictator's fight (boss/, palace.ts): red's side is half of these, the player and his bots;
  // the Dictator and his guards come on top, in waves tuned against 4 (the main session on the
  // user's delegation, 2026-12-20).
  // The Jarl's too: his side is 4 whatever this says past it (boss/kinds.ts reds).
  boss: 8,
  assault: FIELD, // the landing (assault/): two teams, one round (Rules.landOnce)
  // Tactics (the title page's Battle, 2026-12-21): the conquest plays it as its offensive
  // (offensive/), never as a match of its own; listed for the Record alone.
  tactics: FIELD,
};

/**
 * A region's generated map never repeats its look (variant and palette, WorldDef.look) twice in a
 * row (the user, 2026-12-18): a match's seed is moved by this stride, at most LOOK_TRIES times, until
 * its look differs from the last one played there. Not the generators' own stride (0x9e3779b9,
 * gen/index.ts), so a moved seed never lands on a seed they already tried.
 */
export const LOOK_STRIDE = 0x632be5ab;
export const LOOK_TRIES = 16;

/**
 * The modes a match may draw by its situation (the user, 2026-12-18; step 3 of the zone): a neutral
 * attack deathmatch or zone, a rival's counter-attack capture the flag or zone. Other matches have
 * one mode: a capital's attack stays capture the flag, with its champion, a raid survival, an
 * uprising deathmatch until 2027-01-01. Step 3 of assassination (the user, 2026-12-18): a rival's attack on a land
 * that is not its capital draws capture the flag or assassination. The assassination is a night
 * infiltration (the user, 2026-12-28, docs/INFILTRATION.md): the player goes alone into the officer's
 * fort and kills him once, 3 lives and 8 minutes, against 11 of the territory's holder, with no
 * champion and no nemesis; not on NO_INFILTRATION's lands. The draw is seeded and never gives the
 * mode of the conquest's previous match when the pool has another (Conquest.lastMode).
 * Step 3 of escort (the user, 2026-12-18; details by the main session on his delegation,
 * 2026-12-19): an uprising draws escort or its other match, the player on team 0 with the VIP, a bot of
 * his, to walk to the rebels' base (ESCORT_TIME, 3 downs). Escort needs a nav route between the
 * flag stands (the generated maps' and the hand-made ones'): where the territory's map has none,
 * the match is that other one (state.ts routedOr()), settled when the Pending is made so a reload
 * replays it. That other match is the insurgent city ('uprising', docs/UPRISING.md), in every region,
 * in place of the deathmatch (the user, 2027-01-01: "yes, this level must replace the deathmatch").
 * The offensive (the user, 2026-12-20): a rival's attack and a counter-attack may draw the tactics
 * layer (demo/rts/), on the territories of OFFENSIVE_REGIONS alone for now (offensive/data.ts);
 * elsewhere it is left out of the pool before the draw, so their draws stay as they were.
 * The landing (the user, 2026-12-31): a rival's attack on Landfall's lesser lands may draw it (enemy.ts landingOn()), the player's
 * side landing on the hand-made beach, one round; elsewhere it is left out the same way.
 */
/**
 * The regions whose lands never draw assassination, played as the night infiltration (the user,
 * 2026-12-28, docs/INFILTRATION.md): the fort has an ordinary gravity, so Tranquility leaves the
 * pool for now.
 */
export const NO_INFILTRATION: ReadonlySet<string> = new Set(['tranquility']);

export const POOLS = {
  neutral: ['deathmatch', 'zone'],
  counter: ['ctf', 'zone', 'offensive'],
  rival: ['ctf', 'assassination', 'offensive', 'assault'],
  uprising: ['uprising', 'escort'],
} as const satisfies Record<string, readonly Mission[]>;
