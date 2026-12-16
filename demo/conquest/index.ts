// The conquest on the title page (the user, 2026-12-16): solo only, a faction picked once, the
// planet taken territory by territory. It shows its screens in #conquest, each a history entry
// whose state holds `camp`, so the browser's Back works; the saved conquest is the store's
// (client/conquest/store.ts).
import { localSocket } from '../../src/local';
import { roleKey } from '../../src/client/catalog';
import { END_SCREEN } from '../../src/shared/constants/core';
import { attack, begin, lastLog, rulesOf, targets } from '../../src/client/conquest/state';
import { TERRITORIES } from '../../src/client/conquest/data';
import { clear, load, save } from '../../src/client/conquest/store';
import type { Conquest } from '../../src/client/conquest/types';
import type { TinyFps, TinyFpsOptions } from '../../src/client';
import { quitNoteOf } from './briefing';
import { briefingScreen, doneScreen, mapScreen, overScreen } from './screens';
import type { MapScreen } from './screens';
import { after, once, roomOf, wonBy } from './run';
import { sample } from './sample';
import { factionScreen, introScreen, levelScreen } from './start';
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

/** The save of the linear campaign this replaces (the user, 2026-12-16): forgotten once. */
const OLD_KEY = 'tiny-fps-campaign';

const nameOf = (id: string): string => TERRITORIES.find(t => t.id == id)?.name ?? id;

export const createConquest = (page: Page) => {
  try {
    localStorage.removeItem(OLD_KEY);
  } catch {
    // No storage: nothing to forget.
  }
  let current: Conquest | undefined = load();
  /** The level picked, until the faction is locked in. */
  let skill: number | undefined;
  /** An attack picked on the map and not fought yet: Back from the briefing drops it. */
  let draft: Conquest | undefined;
  /** The match under way: its quit counts as a defeat. */
  let live: { quit: () => void } | undefined;
  /** The map to replay a turn on once it shows: set when a match has just ended. */
  let replay = false;
  let shown: MapScreen | undefined;
  /** Bumped at each screen: a replay that outlives its screen does nothing more. */
  let token = 0;

  const push = (camp: View) => {
    history.pushState({ n: page.at() + 1, kind: 'solo', camp }, '');
    page.change();
    scrollTo(0, 0);
  };
  const swap = (camp: View) => {
    history.replaceState({ n: page.at(), kind: 'solo', camp }, '');
    page.change();
    scrollTo(0, 0);
  };
  const keep = (c: Conquest | undefined) => {
    if (c) {
      save(c);
    } else {
      clear();
    }
  };
  /** A new conquest: the saved one is forgotten, the level and the faction are picked again. */
  const fresh = () => {
    keep(undefined);
    current = undefined;
    draft = undefined;
    skill = undefined;
    swap('level');
  };

  const fight = (c: Conquest) => {
    // Saved at once, the attack too: a page reloaded mid-match comes back to this fight's
    // briefing, not to a fresh pick (which would skip the enemy phase).
    current = c;
    draft = undefined;
    keep(c);
    const rules = rulesOf(c)!;
    let view: View = 'map';
    const settle = once(won => {
      const next = after(c, won);
      // Saved at once: closing the tab on the end screen keeps the result.
      keep(next.c);
      current = next.c;
      view = next.view;
      replay = view == 'map';
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = () => {
      clearTimeout(timer);
      live = undefined;
      // The page's leave() shows the entry once, with the menu back: the replay starts there.
      history.replaceState({ n: page.at(), kind: 'solo', camp: view }, '');
      page.leave();
    };
    const game = page.launch({
      map: rules.map,
      mode: rules.mode,
      role: roleKey(c.role),
      lockRole: true,
      cast: true,
      quitNote: quitNoteOf(c.pending!),
      socket: localSocket(roomOf(c, page.build), rules),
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

  /** The map: the turn replayed first after a match, then the way on to a defence waiting. */
  const showMap = (screen: HTMLElement, c: Conquest) => {
    let busy = false;
    const me = (shown = mapScreen(screen, c, {
      pick: id => {
        if (busy || !targets(c).includes(id)) {
          return;
        }
        draft = attack(c, id);
        push('briefing');
      },
      brief: () => push('briefing'),
      abandon: fresh,
    }));
    const mine = ++token;
    const defending = c.phase == 'fight';
    me.say(
      !defending
        ? 'Pick a flashing territory to attack.'
        : c.pending!.kind == 'attack'
          ? `A fight is waiting at ${nameOf(c.pending!.territory)}.`
          : `Under attack at ${nameOf(c.pending!.territory)}!`,
    );
    me.brief(defending);
    if (replay) {
      replay = false;
      busy = true;
      void me.map.replay(lastLog(c)).then(() => {
        busy = false;
        if (mine == token && defending) {
          push('briefing');
        }
      });
    }
  };

  /** Fills the page's #conquest with `want`, or the screen the saved conquest needs; returns its title. */
  const show = (want: View): string => {
    shown?.destroy();
    shown = undefined;
    token++;
    const v = viewOf(want, current, { skill: skill !== undefined, attack: !!draft });
    const c = current!;
    page.root.hidden = false;
    page.root.dataset.view = v;
    const screen = document.createElement('div');
    screen.className = 'screen';
    page.root.replaceChildren(screen);
    if (v == 'level') {
      levelScreen(screen, s => {
        skill = s;
        push('faction');
      });
    } else if (v == 'faction') {
      factionScreen(screen, role => {
        current = begin(role, skill!);
        keep(current);
        push('intro');
      });
    } else if (v == 'intro') {
      introScreen(screen, c.role, () => push('map'));
    } else if (v == 'map') {
      showMap(screen, c);
    } else if (v == 'briefing') {
      // A defence is saved; an attack waits in the draft, and Back drops it.
      const b = c.phase == 'fight' ? c : draft!;
      briefingScreen(
        screen,
        b,
        () => fight(b),
        c.phase == 'fight' ? undefined : () => history.back(),
      );
    } else if (v == 'over') {
      overScreen(screen, fresh);
    } else {
      doneScreen(screen, fresh);
    }
    return TITLE[v];
  };

  return {
    /** The Conquest card: the map of a conquest under way, else its start. */
    open: () => push(current ? 'map' : 'level'),
    show,
    hide: () => {
      shown?.destroy();
      shown = undefined;
      token++;
      page.root.hidden = true;
    },
    /** A match is on. */
    live: () => !!live,
    /** The page's Leave during a match: a defeat. */
    quit: () => live?.quit(),
    /** ?conquest=<screen> (dev server only): a sample conquest to see a screen; not saved. */
    debug: (want: View | 'defence') => {
      const s = sample(want);
      current = s.c;
      draft = s.target && s.c ? attack(s.c, s.target) : undefined;
      skill = want == 'faction' ? 2 : undefined;
      push(want == 'defence' ? 'map' : want);
    },
  };
};
