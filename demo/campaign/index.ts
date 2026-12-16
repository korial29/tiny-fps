// The campaign on the title page (the user, 2026-12-16): solo only, a class picked once, the maps
// in a fixed order. It shows its screens in #campaign, each a history entry whose state holds
// `camp`, so the browser's Back works; the saved campaign is the store's (client/campaign/store.ts).
import { localSocket } from '../../src/local';
import { roleKey } from '../../src/client/catalog';
import { END_SCREEN } from '../../src/shared/constants/core';
import { STAGES } from '../../src/client/campaign/data';
import { begin, rulesOf } from '../../src/client/campaign/state';
import type { Campaign } from '../../src/client/campaign/state';
import { clear, load, save } from '../../src/client/campaign/store';
import type { TinyFps, TinyFpsOptions } from '../../src/client';
import { introScreen, classScreen, levelScreen } from './start';
import { overScreen, stageScreen, wonScreen } from './play';
import { mapScreen } from '../conquest/map/screen';
import { after, once, roomOf, wonBy } from './run';
import { sample } from './sample';
import { TITLE, viewOf } from './view';
import type { View } from './view';

export interface Page {
  root: HTMLElement;
  /** The history entry's number. */
  at(): number;
  /** The page shows the entry the history now holds (main.ts step()). */
  change(): void;
  /** Builds the game with the options, in the page's play layout. */
  launch(options: Omit<TinyFpsOptions, 'name'>): TinyFps;
  /** Destroys the game and shows the title page again. */
  leave(): void;
  /** The page's build stamp, for a room of its own. */
  build: string;
}

const WARN = 'You will lose a life.';

export const createCampaign = (page: Page) => {
  let current: Campaign | undefined = load();
  /** The level picked, until the class is locked in. */
  let skill: number | undefined;
  /** The match under way: its quit counts as a defeat. */
  let live: { quit: () => void } | undefined;
  /** A stage was just won: the next map screen walks the hero on. Kept in memory, never saved. */
  let justWon = false;

  /** Shows `camp` as a new history entry. */
  const push = (camp: View) => {
    history.pushState({ n: page.at() + 1, kind: 'solo', camp }, '');
    page.change();
    scrollTo(0, 0);
  };
  /** Shows `camp` in place of the entry the page is on. */
  const swap = (camp: View) => {
    history.replaceState({ n: page.at(), kind: 'solo', camp }, '');
    page.change();
    scrollTo(0, 0);
  };
  const keep = (c: Campaign | undefined) => {
    if (c) {
      save(c);
    } else {
      clear();
    }
  };
  /** A new campaign: the saved one is forgotten, the level and the class are picked again. */
  const fresh = () => {
    keep(undefined);
    current = undefined;
    skill = undefined;
    swap('level');
  };

  const fight = () => {
    const c = current!;
    const stage = STAGES[c.stage];
    let view: View = 'progress';
    // One record a match, the first of its end and its quit: the player may quit on the end screen.
    const settle = once(won => {
      const next = after(c, won);
      // Saved at once: closing the tab on the end screen keeps the result, a lost life too. A
      // campaign with no life left is forgotten, its game over screen shown from memory.
      keep(next.c.lives > 0 ? next.c : undefined);
      current = next.c;
      view = next.view;
      justWon = won;
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = () => {
      clearTimeout(timer);
      live = undefined;
      // The page leaves the match first: the screen swapped in after is the one seen, and the
      // walk after a win plays there.
      page.leave();
      swap(view);
    };
    const game = page.launch({
      map: stage.map,
      mode: stage.mode,
      role: roleKey(c.role),
      lockRole: true,
      cast: true,
      quitNote: WARN,
      socket: localSocket(roomOf(c, page.build), rulesOf(c)!),
    });
    live = {
      quit: () => {
        settle(false);
        finish();
      },
    };
    game.on('end', () => {
      settle(wonBy(game));
      timer = setTimeout(finish, END_SCREEN * 1000);
    });
    game.on('quit', () => live?.quit());
  };

  /** Fills the page's #campaign with `want`, or the screen the campaign needs; returns its title. */
  const show = (want: View): string => {
    const v = viewOf(want, current, skill !== undefined);
    const c = current!;
    page.root.hidden = false;
    page.root.dataset.view = v;
    const screen = document.createElement('div');
    screen.className = 'screen';
    page.root.replaceChildren(screen);
    if (v == 'level') {
      levelScreen(screen, s => {
        skill = s;
        push('class');
      });
    } else if (v == 'class') {
      classScreen(screen, role => {
        current = begin(role, skill!);
        keep(current);
        push('intro');
      });
    } else if (v == 'intro') {
      introScreen(screen, c.role, () => push('stage'));
    } else if (v == 'stage') {
      stageScreen(screen, c, fight);
    } else if (v == 'progress') {
      mapScreen(screen, c, { justWon, next: () => push('stage'), abandon: fresh });
      justWon = false;
    } else if (v == 'over') {
      overScreen(screen, c, fresh);
    } else {
      wonScreen(screen, c, fresh);
    }
    return TITLE[v];
  };

  return {
    /** The Campaign card: the progress of a campaign under way, else its start. */
    open: () => push(current ? 'progress' : 'level'),
    show,
    hide: () => (page.root.hidden = true),
    /** A match is on. */
    live: () => !!live,
    /** The page's Leave during a match: a defeat. */
    quit: () => live?.quit(),
    /**
     * ?campaign=<screen> (dev server only): a sample campaign, to see a screen; not saved. With
     * &walk, the progress map plays the walk after a win.
     */
    debug: (want: View, walk = false) => {
      current = want == 'level' || want == 'class' ? undefined : sample(want);
      skill = want == 'class' ? 2 : undefined;
      justWon = walk;
      push(want);
    },
  };
};
