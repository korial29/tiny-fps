// The conquest on the title page (the user, 2026-12-16): solo only, a faction picked once, the
// planet taken territory by territory. It shows its screens in #conquest, each a history entry
// whose state holds `camp`, so the browser's Back works; the saved conquest is the store's
// (client/conquest/store.ts).
import { localSocket } from '../../src/local';
import { mapKey, mapOf } from '../../src/shared/maps';
import { modeOf } from '../../src/shared/mode';
import { generator } from '../../src/shared/gen/registry';
import { loadGenerators } from '../../src/shared/gen/load';
import { roleKey } from '../../src/client/catalog';
import { END_SCREEN } from '../../src/shared/constants/core';
import { attack, begin, lastLog, rulesOf, targets } from '../../src/client/conquest/state';
import { TERRITORIES, streakBonus } from '../../src/client/conquest/data';
import { perksOf } from '../../src/client/conquest/perks';
import { clear, load, save } from '../../src/client/conquest/store';
import type { Conquest } from '../../src/client/conquest/types';
import type { TinyFps, TinyFpsOptions } from '../../src/client';
import { quitNoteOf, sceneOf } from './briefing';
import { briefingScreen, doneScreen, mapScreen, overScreen, victoryScreen } from './screens';
import { after, once, roomOf, wonBy } from './run';
import { sample } from './sample';
import { factionScreen, introScreen, levelScreen } from './start';
import { createBlip } from './cinema/blip';
import { createPause } from './cinema/pause';
import { createScore } from './cinema/score';
import { SCENE, createScenes } from './cinema/scene';
import { createStage } from './cinema/stage';
import type { Stage } from './cinema/stage';
import { prefetchStory } from './story/load';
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
  /** Back to the title page's modes, the conquest saved as it stands (the pause menu's Quit). */
  title(): void;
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
  /** Bumped at each screen: a replay that outlives its screen does nothing more. */
  let token = 0;
  /** The scene on show (cinema/stage.ts): full screen, the menu out of sight. */
  let stage: Stage | undefined;
  /** The scene's id for its music: undefined in a match and on the title page. */
  const scenes = createScenes();
  /** Each scene's 8-bit theme (cinema/score.ts), lowered under the pause menu. */
  const score = createScore();
  scenes.on(score.cue);
  /** The match just over, won or lost, for the next scene's fanfare or defeat theme. */
  let ended: boolean | undefined;
  const blip = createBlip();
  const pause = createPause({ quit: () => page.title(), toggled: score.duck });
  /** Takes the scene down: a new one, a match or the title page. */
  const drop = () => {
    stage?.destroy();
    stage = undefined;
    token++;
    pause.hide();
  };
  const cinema = (on: boolean) => {
    document.documentElement.classList.toggle('cinema', on);
    if (!on) {
      scenes.set(undefined);
    }
  };
  // Escape opens the pause menu over a scene, and closes it; a match has its own.
  addEventListener('keydown', e => {
    if (e.code == 'Escape' && stage && !live && !page.root.hidden) {
      e.preventDefault();
      pause.toggle();
    }
  });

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

  /** The generators' chunk was asked for: a lesser territory's map is drawn once it is in (or played hand-made if it failed). */
  let generating = false;
  const fight = (c: Conquest): void => {
    // A lesser territory plays a map drawn from a seed: its chunk first, for the host's room and
    // the character screen alike (shared/gen/registry.ts).
    if (rulesOf(c)?.seed !== undefined && !generator() && !generating) {
      generating = true;
      void loadGenerators()
        .catch(() => {})
        .then(() => fight(c));
      return;
    }
    // Saved at once, the attack too: a page reloaded mid-match comes back to this fight's
    // briefing, not to a fresh pick (which would skip the enemy phase).
    current = c;
    draft = undefined;
    keep(c);
    const rules = rulesOf(c)!;
    let view: View = 'map';
    const settle = once((won, stars) => {
      const next = after(c, won, stars, game.nemesis());
      // Saved at once: closing the tab on the end screen keeps the result.
      keep(next.c);
      current = next.c;
      view = next.view;
      ended = won;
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
    drop();
    cinema(false);
    const game = page.launch({
      map: rules.map,
      seed: rules.seed,
      mode: rules.mode,
      role: roleKey(c.role),
      lockRole: true,
      ranked: true,
      // The regions he holds whole give him their bonuses (perksOf(); the user, 2026-12-18).
      perks: perksOf(c),
      // A win in a row earns more XP (streakBonus(); the main session on the user's delegation, 2026-12-18).
      xpBonus: streakBonus(c.streak),
      cast: true,
      quitNote: quitNoteOf(c.pending!),
      // The host's room plays the map the page drew from the seed, the very object the client
      // builds from: the local host's library carries no generator (shared/gen/registry.ts).
      socket: localSocket(
        roomOf(c, page.build),
        rules,
        rules.seed === undefined
          ? undefined
          : mapOf(mapKey(rules.map), modeOf(rules.mode), rules.seed),
      ),
    });
    live = {
      quit: () => {
        settle(false);
        finish();
      },
    };
    game.on('end', () => {
      settle(wonBy(game), game.stars());
      timer = setTimeout(finish, END_SCREEN * 1000);
    });
    game.on('quit', () => live?.quit());
  };

  /** The map: the turn replayed first after a match, then the way on to a defence waiting. */
  const showMap = (screen: Stage, c: Conquest) => {
    let busy = false;
    const me = mapScreen(screen, c, {
      pick: id => {
        if (busy || !targets(c).includes(id)) {
          return;
        }
        draft = attack(c, id);
        push('briefing');
      },
      brief: () => push('briefing'),
      abandon: fresh,
    });
    const mine = ++token;
    const defending = c.phase == 'fight';
    // The briefing comes next: the fight waiting's scene, or an attack's on a free or a rival's land.
    if (defending) {
      prefetchStory(`briefing-${sceneOf(c.pending!)}`);
    } else {
      prefetchStory('briefing-frontier', 'briefing-assault');
    }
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
    drop();
    const v = viewOf(want, current, { skill: skill !== undefined, attack: !!draft });
    const c = current!;
    page.root.hidden = false;
    page.root.dataset.view = v;
    page.root.replaceChildren(pause.el);
    const screen = (stage = createStage(page.root, {
      caption: TITLE[v],
      scene: SCENE[v],
      held: () => pause.open,
      blip: blip.play,
    }));
    // The scene goes under the pause menu.
    page.root.append(pause.el);
    cinema(true);
    scenes.set({ scene: SCENE[v], faction: current?.role, after: ended });
    ended = undefined;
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
    } else if (v == 'victory') {
      victoryScreen(screen, c.role, fresh);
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
      drop();
      cinema(false);
      page.root.hidden = true;
    },
    /** Hears the scene on show (the title page's theme waits under the conquest's); returns the removal. */
    onScene: scenes.on,
    /** A match is on. */
    live: () => !!live,
    /** The page's Leave during a match: a defeat. */
    quit: () => live?.quit(),
    /** ?conquest=<screen> (dev server only): a sample conquest to see a screen; not saved. */
    debug: (want: View | 'defence', faction?: string) => {
      const s = sample(want, faction);
      current = s.c;
      draft = s.target && s.c ? attack(s.c, s.target) : undefined;
      skill = want == 'faction' ? 2 : undefined;
      push(want == 'defence' ? 'map' : want);
    },
  };
};
