// The three stars of a conquest match (the main session on the user's delegation, 2026-12-18),
// decided at its end from what the client saw of the own player. No DOM.
import { BOSS_NAMES } from '../../shared/boss/names';
import type { Outcome } from './run';

export type StarMode =
  | 'ctf'
  | 'deathmatch'
  | 'survival'
  | 'assassination'
  // The conquest's assassination, the night infiltration.
  | 'infiltration'
  // The conquest's rebellion, the insurgent city.
  | 'uprising'
  | 'escort'
  | 'boss'
  // A capital's boss, by his kind.
  | Exclude<keyof typeof BOSS_NAMES, 'dictator'>;

/** Three stars: the first for the win, the other two by mode. */
export type Stars = readonly [boolean, boolean, boolean];

export interface StarInput {
  mode: StarMode;
  outcome: Outcome;
  /** Seconds the match took and the seconds it was given; undefined when the clock was never seen. */
  elapsed?: number;
  limit?: number;
  /** The captures the own player made himself (the host's tally). */
  caps: number;
  /** The times the own player downed the defenders' officer himself (assassination): the kill feed's frag on him. */
  officerDowns: number;
  /** The times the VIP went down (escort): the end message's blue score. */
  vipDowns: number;
  /** The times the guards raised the alarm (infiltration). */
  alarms: number;
  /** How many times the own player went down. */
  deaths: number;
}

/**
 * Deathmatch allows this many deaths for the third star; survival needs none for it and one for the
 * second, the waves' clock being no measure of speed (a wave a minute, 3 waves in 5 minutes).
 */
export const DEATHS = { DEATHMATCH: 2, SURVIVAL_SECOND: 1, SURVIVAL_THIRD: 0 } as const;

/** The second star's clock: the win comes in less than this share of the match time. */
export const QUICK_SHARE = 0.5;

/** The alarms the infiltration's second star allows. */
export const ALARMS_MOST = 1;

const bossStars = (boss: keyof typeof BOSS_NAMES) =>
  [`${BOSS_NAMES[boss]} falls`, 'Won in half the time', 'Two falls at most'] as const;

/** The name each star's deed line carries, by mode: "★ <name>". */
export const STAR_NAMES: Record<StarMode, readonly [string, string, string]> = {
  ctf: ['Mission accomplished', 'Won in half the time', 'Own capture'],
  deathmatch: ['Mission accomplished', 'Won in half the time', 'Two deaths at most'],
  survival: ['Waves held', 'One fall at most', 'Never down'],
  assassination: ['Mission accomplished', 'Won in half the time', 'Officer downed by you'],
  // The night infiltration (the user, 2026-12-28): the guards outwitted, no life lost.
  infiltration: ['Mission accomplished', 'One alarm at most', 'No life lost'],
  // The insurgent city (docs/UPRISING.md): the clock, and none of the three lives lost, where
  // deathmatch's two deaths at most would come with every win.
  uprising: ['Mission accomplished', 'Won in half the time', 'No life lost'],
  // Escort's second star is the VIP never downed, the clock's the third (the user, 2026-12-19).
  escort: ['Mission accomplished', 'VIP never downed', 'Won in half the time'],
  // The Dictator's fight: the clock, then deathmatch's two falls at most (2026-12-20).
  boss: bossStars('dictator'),
  // A capital's boss: the same two, over his own clock.
  jarl: bossStars('jarl'),
  dreadnought: bossStars('dreadnought'),
  kazehime: bossStars('kazehime'),
};

/** The bit mask of star flags, the first star the lowest bit (conquest/stars.ts keeps it per territory). */
export const maskOf = (stars: readonly boolean[]): number =>
  stars.reduce((m, on, i) => (on ? m | (1 << i) : m), 0);

/** Which stars a match earned: none without the win. */
export const starsOf = (i: StarInput): Stars => {
  if (i.outcome != 'win') {
    return [false, false, false];
  }
  if (i.mode == 'survival') {
    return [true, i.deaths <= DEATHS.SURVIVAL_SECOND, i.deaths <= DEATHS.SURVIVAL_THIRD];
  }
  if (i.mode == 'infiltration') {
    return [true, i.alarms <= ALARMS_MOST, i.deaths == 0];
  }
  const quick =
    i.elapsed !== undefined && i.limit !== undefined && i.elapsed < i.limit * QUICK_SHARE;
  if (i.mode == 'escort') {
    return [true, i.vipDowns == 0, quick];
  }
  if (i.mode == 'uprising') {
    return [true, quick, i.deaths == 0];
  }
  return [
    true,
    quick,
    i.mode == 'ctf'
      ? i.caps >= 1
      : i.mode == 'assassination'
        ? i.officerDowns >= 1
        : // Deathmatch's and a boss fight's.
          i.deaths <= DEATHS.DEATHMATCH,
  ];
};
