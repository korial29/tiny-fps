// What the palace's briefing says (the user, 2026-12-19): the conquest's last fight, against the
// Dictator in his palace; after a defeat, his laugh first. Pure: the screen only lays it out.
import { FACTION_NAMES } from '../../../src/client/conquest/data';
import { palaceRules, triesOf } from '../../../src/client/conquest/palace';
import type { Conquest } from '../../../src/client/conquest/types';
import { BOSS_TIME, WAVES } from '../../../src/shared/boss/data';
import { ARENAS } from '../../../src/shared/maps';
import { modeName } from '../../modes';
import type { Reading } from '../narrator/reading';
import { factionKey } from '../start';
import { LAUGH_TEXT, PALACE_ADVICE, PALACE_STAKE } from '../story';

export interface PalaceBriefing {
  headline: string;
  region: string;
  mode: string;
  foe: string;
  bots: string;
  /**
   * The words in the band, short enough to fit unscrolled: the advisor, the goal and the stake; after
   * a defeat the laugh, the advisor and the goal. No region bonuses: every one is held by now.
   */
  lines: string[];
  /** The narrator's lines, the first of `lines`. */
  read: Reading[];
  /** A defeat came before: the screen offers Retry. */
  retry: boolean;
}

/** The goal of the boss fight in words. */
export const PALACE_GOAL = `The challenge: break his ${WAVES.length} waves of guards, then bring the Dictator down before the clock runs out (${BOSS_TIME / 60} minutes).`;

/** The narrator's lines in the palace: after a defeat the laugh, then the faction's advice. */
export const palaceReadingsOf = (c: Conquest): Reading[] => [
  ...(triesOf(c) > 0 ? ['laugh' as const] : []),
  `palace-${factionKey(c.role)}`,
];

/** The palace briefing of a conquest whose palace is open. */
export const palaceBriefingOf = (c: Conquest): PalaceBriefing => {
  const rules = palaceRules(c)!;
  const retry = triesOf(c) > 0;
  const mates = rules.bots! / 2 - 1;
  return {
    headline: retry ? `Try ${triesOf(c) + 1}` : 'The last fight',
    region: ARENAS[rules.map!].name!,
    mode: modeName('boss'),
    foe: 'The Dictator and his guards',
    bots: `You and ${mates} ${FACTION_NAMES[c.role]} mates`,
    lines: retry
      ? [LAUGH_TEXT, PALACE_ADVICE[c.role], PALACE_GOAL]
      : [PALACE_ADVICE[c.role], PALACE_GOAL, PALACE_STAKE],
    read: palaceReadingsOf(c),
    retry,
  };
};
