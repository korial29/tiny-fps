// Which conquest screen shows (the user, 2026-12-16), from the screen asked for and the saved
// conquest. Pure: the page's history says what was asked, the store what is saved.
import { done, over } from '../../src/client/conquest/state';
import type { Conquest } from '../../src/client/conquest/types';

export type View = 'level' | 'faction' | 'intro' | 'map' | 'briefing' | 'over' | 'done' | 'victory';

export interface Drafts {
  /** The bot level is picked: the faction screen may show. */
  skill?: boolean;
  /** A target is picked and not yet fought: the briefing may show. */
  attack?: boolean;
}

/**
 * The screen to show for `want`. With no conquest saved, only its start shows: the level, then
 * the faction once a level is picked. With one, the level and the faction are final, so Back onto
 * them shows the map; a lost conquest shows its end, a won one its own (the palace opening, or
 * the faction's victory over the Dictator when asked for: the boss match is not yet hooked to the
 * flow, 2026-12-20); the briefing shows only with a match waiting (a defence saved, or an attack
 * just picked).
 */
export const viewOf = (want: View, c: Conquest | undefined, drafts: Drafts = {}): View => {
  if (!c) {
    return want == 'faction' && drafts.skill ? 'faction' : 'level';
  }
  if (over(c)) {
    return 'over';
  }
  if (done(c)) {
    return want == 'victory' ? 'victory' : 'done';
  }
  if (want == 'briefing') {
    return c.phase == 'fight' || drafts.attack ? 'briefing' : 'map';
  }
  return want == 'intro' ? 'intro' : 'map';
};

export const TITLE: Record<View, string> = {
  level: 'How tough are the bots?',
  faction: 'Pick your faction!',
  intro: 'The Dictator’s game',
  map: 'The conquest',
  briefing: 'Briefing',
  over: 'Conquest lost',
  done: 'The planet is yours',
  victory: 'The Dictator has fallen',
};
