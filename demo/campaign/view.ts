// Which campaign screen shows (the user, 2026-12-16), from the screen asked for and the saved
// campaign. Pure: the page's history says what was asked, the store what is saved.
import { done, over } from '../../src/client/campaign/state';
import type { Campaign } from '../../src/client/campaign/state';

export type View = 'level' | 'class' | 'intro' | 'stage' | 'progress' | 'over' | 'won';

/**
 * The screen to show for `want`. With no campaign saved, only the start of one shows: the level,
 * then the class once a level is picked (`drafted`). With one, the class and the level are final,
 * so Back onto them shows the progress; a campaign without lives left shows its game over, one
 * with every stage won its end.
 */
export const viewOf = (want: View, c: Campaign | undefined, drafted = false): View => {
  if (!c) {
    return want == 'class' && drafted ? 'class' : 'level';
  }
  if (over(c)) {
    return 'over';
  }
  if (done(c)) {
    return 'won';
  }
  return want == 'level' || want == 'class' || want == 'over' || want == 'won' ? 'progress' : want;
};

export const TITLE: Record<View, string> = {
  level: 'How tough are the bots?',
  class: 'Pick your fighter!',
  intro: 'The tournament',
  stage: 'Next challenge',
  progress: 'Your tournament',
  over: 'Game over',
  won: 'The tournament is won',
};
