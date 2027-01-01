// The Dictator's palace (the user, 2026-12-19): once every territory is held, the player storms it,
// a boss match on the palace map. A defeat (the clock, or a quit) costs nothing but a try: the
// conquest stays won, the territories his, and he may try again as often as he likes. A win
// completes the conquest. Pure, as state.ts: every move returns a new Conquest.
import { BOSS_DOWNS, BOSS_MAP, BOSS_TIME } from '../../shared/boss/data';
import type { Rules } from '../../shared/types';
import { BOTS, FIELD } from './data';
import { spreadOf } from './spread';
import { done } from './state';
import { STAR_MAX } from './stars';
import type { Conquest } from './types';

/** The Dictator is beaten: the conquest is complete. */
export const beaten = (c: Conquest): boolean => done(c) && !!c.palace?.won;

/** The palace waits for the player: every territory held, the Dictator still up. */
export const palaceOpen = (c: Conquest): boolean => done(c) && !c.palace?.won;

/** The fights against him started so far: 1 or more makes the next a retry. */
export const triesOf = (c: Conquest): number => c.palace?.tries ?? 0;

/**
 * A fight starts: counted before it is played, so a page reloaded or quit mid-fight finds a try
 * spent, a defeat, and offers the retry (the conquest's anti-reload rule: what is picked is saved).
 */
export const enterPalace = (c: Conquest): Conquest =>
  palaceOpen(c) ? { ...c, palace: { ...c.palace, won: false, tries: triesOf(c) + 1 } } : c;

/**
 * The palace fight's result (`stars`: its mask, stars.ts): a win marks the conquest complete and
 * keeps the best stars; a defeat leaves the conquest as it is. The win streak counts it as any
 * match.
 */
export const recordPalace = (c: Conquest, win: boolean, stars = 0): Conquest => {
  if (!palaceOpen(c)) {
    return c;
  }
  const best = (c.palace?.stars ?? 0) | (win ? stars & STAR_MAX : 0);
  return {
    ...c,
    streak: win ? c.streak + 1 : 0,
    broke: win ? 0 : c.streak,
    palace: {
      tries: Math.max(1, triesOf(c)),
      won: win,
      ...(best ? { stars: best } : {}),
    },
  };
};

/**
 * The room's rules for the palace fight: the boss mode on its palace, the conquest's level and
 * ranks; red is the player and his bots, his faction's class (Rules.botRoles' mates; never a
 * xeno), blue the Dictator and his halberd guards, the boss mode's own.
 */
export const palaceRules = (c: Conquest): Partial<Rules> | undefined =>
  palaceOpen(c)
    ? {
        map: BOSS_MAP,
        lockMap: true,
        mode: 'boss',
        bots: BOTS.boss,
        maxPlayers: FIELD,
        botSkill: c.skill,
        botRoles: { mates: c.role },
        ranked: true,
        botRankSpread: spreadOf(c),
        scoreLimit: BOSS_DOWNS,
        timeLimit: BOSS_TIME,
      }
    : undefined;
