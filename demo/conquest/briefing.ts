// What the briefing screen says of the match waiting (the user, 2026-12-16): the territory, the
// mode and its goal in words, the foe and the bots. Pure: the screen only lays it out.
import { CAPITAL, FACTION_NAMES, TERRITORIES } from '../../src/client/conquest/data';
import { infiltrationOn } from '../../src/client/conquest/enemy';
import { infiltrated, rulesOf } from '../../src/client/conquest/state';
import type { Conquest, Pending } from '../../src/client/conquest/types';
import { BOSSES } from '../../src/shared/boss/kinds';
import { BOSS_NAMES } from '../../src/shared/boss/names';
import { bossAt } from '../../src/client/conquest/data';
import { MAPS } from '../../src/shared/maps';
import { REBELS } from '../../src/shared/uprising/data';
import { rankFrom } from '../../src/shared/rank/ladder';
import { modeName } from '../modes';
import { spokenBy } from './narrator/reading';
import type { Reading } from './narrator/reading';
import { factionKey } from './start';
import {
  CAPTURES,
  FRAGS,
  MATCH_TIME,
  SURVIVE_WAVES,
  ZONE_HOLD,
} from '../../src/client/conquest/data';
import { perksOf } from '../../src/client/conquest/perks';
import {
  ADVICE,
  FOE,
  FORT_NAME,
  HEADLINE,
  INFILTRATION_GOAL,
  BOSS_BRIEFS,
  CITY_NAME,
  DREADNOUGHT_ADVICE,
  JARL_ADVICE,
  KAZEHIME_ADVICE,
  LANDED_GOAL,
  LANDING_GOAL,
  NO_PERK,
  OFFENSIVE_ADVICE,
  OFFENSIVE_GOAL,
  OFFENSIVE_NAME,
  PERK_WORDS,
  STREAK_ADVICE,
  UPRISING_GOAL,
  UPRISING_NAME,
} from './story';
import type { AdviceKey, FactionKey, SCENE_LABELS, StreakKey } from './story';

export interface Briefing {
  headline: string;
  territory: string;
  /** The map it is played on. */
  region: string;
  mode: string;
  objective: string;
  foe: string;
  bots: string;
  advice: string;
  /** The narrator's lines of `advice`, in its order. */
  read: Reading[];
  /** What a defeat costs. */
  stake: string;
  /** The region bonuses the player brings to the match (perksOf()), in words. */
  bonuses: string;
  /** A rival capital's champion (Rules.champion): his rank and his gold. Absent elsewhere. */
  champion?: string;
  /** The nemesis back for the player (Rules.nemesis), when his class is among the foes. */
  nemesis?: string;
}

/** The briefing's picture (the user, 2026-12-16): one scene a kind of match, shared by the factions. */
export type BriefingScene = keyof typeof SCENE_LABELS;

/** Whether the player's side lands: on a counter-attack the rival does (state.ts, Rules.landFirst). */
const lands = (p: Pending): boolean => p.mode == 'assault' && p.kind != 'counter';

/**
 * The scene of a pending match: an attack on a rival or on neutral land, a defence, an uprising, a raid.
 * The night infiltration alone has its own (the user, 2026-12-28), not an officer's mission on a land
 * with no fort (enemy.ts infiltrationOn(): Tranquility), which keeps the assault's. So has the landing
 * when the player's side lands (the user, 2026-12-31): the mentor on the frigate, in the picture himself.
 */
export const sceneOf = (p: Pending): BriefingScene =>
  infiltrated(p) && infiltrationOn(p.territory)
    ? 'infiltration'
    : lands(p)
      ? 'landing'
      : p.kind == 'attack'
        ? p.enemy === undefined
          ? 'frontier'
          : 'assault'
        : p.kind == 'counter'
          ? 'defence'
          : p.kind;

/** The advisor's line for a pending match: a key of ADVICE, or the faction's own before an offensive. */
const adviceKeyOf = (p: Pending): AdviceKey | 'offensive' =>
  p.mode == 'offensive' || p.mode == 'zone' || p.mode == 'assassination' || p.mode == 'escort'
    ? p.mode
    : lands(p)
      ? 'landing'
      : p.kind == 'attack' && p.enemy === undefined
        ? 'neutral'
        : p.kind;

/** The advisor's extra line on the streak: 2 wins, 3 or 4, 5 or more; after a defeat that ended 3 or more. */
const streakKeyOf = (c: Pick<Conquest, 'streak' | 'broke'>): StreakKey | undefined =>
  c.streak >= 5
    ? 'five'
    : c.streak >= 3
      ? 'three'
      : c.streak == 2
        ? 'two'
        : (c.broke ?? 0) >= 3
          ? 'broke'
          : undefined;
export const streakLineOf = (c: Pick<Conquest, 'role' | 'streak' | 'broke'>): string => {
  const key = streakKeyOf(c);
  return key ? STREAK_ADVICE[factionKey(c.role)][key] : '';
};

/** A capital's boss. */
type CapitalBoss = keyof typeof BOSS_BRIEFS;

/** The advisors' words before each capital's boss, read: his own faction holds it, and never attacks it. */
const BOSS_READ: Readonly<Record<CapitalBoss, Readonly<Partial<Record<FactionKey, Reading>>>>> = {
  jarl: { terran: 'jarl-terran', hyoko: 'jarl-hyoko' },
  dreadnought: { krigare: 'dreadnought-krigare', hyoko: 'dreadnought-hyoko' },
  kazehime: { terran: 'kazehime-terran', krigare: 'kazehime-krigare' },
};

/** The capital's boss the match waiting fights, if any. */
const bossOfPending = (p: Pending) => (p.mode == 'boss' ? bossAt(p.territory) : undefined);

/** The advisors' words before each capital's boss. */
const BOSS_ADVICE = {
  jarl: JARL_ADVICE,
  dreadnought: DREADNOUGHT_ADVICE,
  kazehime: KAZEHIME_ADVICE,
};

/** What is read for the match waiting, by the faction's advisor: the advice, then the streak's. */
export const readingsOf = (c: Conquest): Reading[] => {
  const advice = adviceKeyOf(c.pending!);
  const streak = streakKeyOf(c);
  const faction = factionKey(c.role);
  const boss = bossOfPending(c.pending!);
  const first = boss
    ? BOSS_READ[boss][faction]
    : advice == 'offensive'
      ? (`offensive-${faction}` as const)
      : spokenBy(faction, advice);
  return first ? [first, ...(streak ? [spokenBy(faction, `streak-${streak}`)] : [])] : [];
};

/** The foe in words: a rival faction by its name, else the mercenaries, raiders or rebels. */
const foeOf = (p: Pending): string =>
  bossOfPending(p)
    ? BOSS_BRIEFS[bossOfPending(p)!].foe
    : p.enemy !== undefined
      ? `${FACTION_NAMES[p.enemy]} troops`
      : p.kind == 'raid'
        ? FOE.raid
        : p.kind == 'uprising'
          ? FOE.uprising
          : FOE.neutral;

/** What a match is won by, by its mode. */
export const objectiveOf = (
  mode: Pending['mode'],
  boss: CapitalBoss = 'jarl',
  landing = false,
): string =>
  mode == 'offensive'
    ? OFFENSIVE_GOAL
    : mode == 'uprising'
      ? UPRISING_GOAL
      : mode == 'assault'
        ? landing
          ? LANDING_GOAL
          : LANDED_GOAL
        : mode == 'boss'
          ? BOSS_BRIEFS[boss].goal(BOSSES[boss].time / 60)
          : mode == 'deathmatch'
            ? `Finish first, alone: ${FRAGS} frags, or the most after ${MATCH_TIME / 60} minutes. A tie is a defeat.`
            : mode == 'survival'
              ? `Hold out ${SURVIVE_WAVES} waves. If all of you fall, it is a defeat.`
              : mode == 'zone'
                ? `Hold the zone alone for ${ZONE_HOLD} s, or longer than them when the clock runs out. A draw is a defeat.`
                : mode == 'assassination'
                  ? INFILTRATION_GOAL
                  : mode == 'escort'
                    ? 'Escort the VIP to their base. He only moves with one of you beside him; three downs or the clock and the uprising wins.'
                    : `Score ${CAPTURES} captures first, or the most after ${MATCH_TIME / 60} minutes. A draw is a defeat.`;

/** The bots in words, from the room's player count (Rules.bots, the player included). */
export const botsOf = (mode: Pending['mode'], bots: number, boss: CapitalBoss = 'jarl'): string =>
  mode == 'boss'
    ? `You and ${BOSSES[boss].reds - 1} allied bots against ${BOSS_NAMES[boss].replace('The', 'the')}`
    : mode == 'deathmatch'
      ? `${bots - 1} rival fighters`
      : mode == 'survival'
        ? `${bots / 2 - 1} allied bots at your side`
        : mode == 'assassination'
          ? `1 against ${bots - 1}`
          : mode == 'uprising'
            ? `1 against ${REBELS}`
            : `${bots / 2} against ${bots / 2}`;

/** What losing costs, by kind: an attack costs nothing but the turn, a defence the territory. */
const stakeOf = (c: Conquest, p: Pending): string => {
  const capital = p.territory == CAPITAL[c.role];
  if (p.mode == 'boss') {
    return BOSS_BRIEFS[bossOfPending(p)!].stake;
  }
  if (p.kind == 'attack') {
    // A rival's capital: taking it makes the rival surrender (state.ts, collapse()).
    return p.enemy !== undefined && CAPITAL[p.enemy] == p.territory
      ? `Their capital: take it and the ${FACTION_NAMES[p.enemy]} surrender all their land. A defeat only costs the turn.`
      : 'Win to take it. A defeat only costs the turn: the rivals move next.';
  }
  const to = p.kind == 'counter' ? `to the ${FACTION_NAMES[p.enemy!]}` : 'to no one';
  return capital
    ? `This is your capital: lose it and the conquest is over.`
    : `Lose and the territory falls ${to}.`;
};

/** The region bonuses in one line: those held, or how to earn one. */
export const bonusesOf = (c: Conquest): string => {
  const held = perksOf(c);
  return held.length ? `Region bonuses: ${held.map(k => PERK_WORDS[k]).join('; ')}.` : NO_PERK;
};

/** The briefing of a conquest in its 'fight' phase; `rank` is the player's (his profile's). */
export const briefingOf = (c: Conquest, rank = 1): Briefing => {
  const p = c.pending!;
  const rules = rulesOf(c)!;
  const advice = adviceKeyOf(p);
  const boss = bossOfPending(p);
  const up = p.mode == 'survival' ? undefined : rules.champion;
  return {
    headline: HEADLINE[p.kind],
    territory: TERRITORIES.find(t => t.id == p.territory)!.name,
    // The fort and the insurgent city are arenas, out of the maps' list.
    region: rules.infiltration ? FORT_NAME : rules.uprising ? CITY_NAME : MAPS[rules.map!].name!,
    // The title page's 'boss' is the Dictator's: the conquest's is named.
    mode:
      p.mode == 'offensive'
        ? OFFENSIVE_NAME
        : p.mode == 'uprising'
          ? UPRISING_NAME
          : boss
            ? BOSS_NAMES[boss]
            : modeName(p.mode),
    objective: objectiveOf(p.mode, boss, lands(p)),
    foe: foeOf(p),
    // The offensive's foes are the rival's squads (offensive/army.ts), drawn at the deploy.
    bots: p.mode == 'offensive' ? 'Squads against squads' : botsOf(p.mode, rules.bots ?? 0, boss),
    advice: [
      boss
        ? BOSS_ADVICE[boss][c.role]
        : advice == 'offensive'
          ? OFFENSIVE_ADVICE[c.role]
          : ADVICE[factionKey(c.role)][advice],
      streakLineOf(c),
    ]
      .filter(Boolean)
      .join(' '),
    read: readingsOf(c),
    stake: stakeOf(c, p),
    bonuses: bonusesOf(c),
    // As the room ranks him (room/champion.ts).
    ...(up === undefined
      ? {}
      : { champion: `Their champion guards the capital: rank ${rankFrom(rank + up)}, in gold.` }),
    ...(rules.nemesis
      ? {
          nemesis: `${rules.nemesis.name.replace(/ \(bot\)$/, '')} is back for you, rank ${rules.nemesis.rank}.`,
        }
      : {}),
  };
};

/** The pause menu's Quit note: quitting is a defeat, with what a defeat costs. */
export const quitNoteOf = (p: Pending): string =>
  p.kind == 'attack'
    ? 'Quitting counts as a defeat: the territory is not taken.'
    : 'Quitting counts as a defeat: the territory falls.';
