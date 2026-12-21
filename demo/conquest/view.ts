// Which conquest screen shows (the user, 2026-12-16), from the screen asked for and the saved
// conquest. Pure: the page's history says what was asked, the store what is saved.
import { beaten, triesOf } from '../../src/client/conquest/palace';
import { done, over } from '../../src/client/conquest/state';
import type { Conquest } from '../../src/client/conquest/types';

export type View =
  | 'level'
  | 'faction'
  | 'intro'
  | 'map'
  | 'briefing'
  | 'over'
  | 'done'
  | 'palace'
  | 'retry'
  | 'victory'
  | 'credits';

export interface Drafts {
  /** The bot level is picked: the faction screen may show. */
  skill?: boolean;
  /** A target is picked and not yet fought: the briefing may show. */
  attack?: boolean;
}

/**
 * The screen to show for `want`. With no conquest saved, only its start shows: the level, then
 * the faction once a level is picked. With one, the level and the faction are final, so Back onto
 * them shows the map; a lost conquest shows its end. A won one shows the palace (the user,
 * 2026-12-19): its opening, then its briefing when asked, the retry once a fight was tried (the
 * map too then); once the Dictator is beaten, the faction's victory, and the credits when asked.
 * The briefing shows only with a match waiting (a defence saved, or an attack just picked).
 */
export const viewOf = (want: View, c: Conquest | undefined, drafts: Drafts = {}): View => {
  if (!c) {
    return want == 'faction' && drafts.skill ? 'faction' : 'level';
  }
  if (over(c)) {
    return 'over';
  }
  if (done(c)) {
    if (beaten(c)) {
      return want == 'credits' ? 'credits' : 'victory';
    }
    const tried = triesOf(c) > 0;
    if (want == 'palace' || want == 'retry' || (want == 'map' && tried)) {
      return tried ? 'retry' : 'palace';
    }
    return 'done';
  }
  if (want == 'briefing') {
    return c.phase == 'fight' || drafts.attack ? 'briefing' : 'map';
  }
  return want == 'intro' ? 'intro' : 'map';
};

export const TITLE: Record<View, string> = {
  level: 'Choose your difficulty!',
  faction: 'Pick your faction!',
  intro: 'The Dictator’s game',
  map: 'The conquest',
  briefing: 'Briefing',
  over: 'Conquest lost',
  done: 'The planet is yours',
  palace: 'The palace',
  retry: 'The Dictator laughs',
  victory: 'The Dictator has fallen',
  credits: 'Credits',
};
