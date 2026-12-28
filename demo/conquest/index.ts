// The conquest on the title page (the user, 2026-12-16): solo only, a faction picked once, the
// planet taken territory by territory. It shows its screens in #conquest, each a history entry
// whose state holds `camp`, so the browser's Back works; the saved conquest is the store's
// (client/conquest/store.ts).
import { localSocket } from '../../src/local';
import { mapKey, mapOf } from '../../src/shared/maps';
import { modeOf } from '../../src/shared/mode';
import { generator } from '../../src/shared/gen/registry';
import { loadGenerators } from '../../src/shared/gen/load';
import { MAP_LOST } from '../../src/shared/tactics/open';
import { twice } from '../../src/shared/twice';
import { LOST_SHOWN, tellLost } from '../lobby/lost';
import { roleKey } from '../../src/client/catalog';
import { END_SCREEN } from '../../src/shared/constants/core';
import { attack, begin, lastLog, rulesOf, targets } from '../../src/client/conquest/state';
import { TERRITORIES, streakBonus } from '../../src/client/conquest/data';
import { perksOf } from '../../src/client/conquest/perks';
import { beaten, enterPalace, palaceRules } from '../../src/client/conquest/palace';
import { clear, load, save, saveWin } from '../../src/client/conquest/store';
import type { Conquest } from '../../src/client/conquest/types';
import type { TinyFps, TinyFpsOptions } from '../../src/client';
import type { Rules } from '../../src/shared/types';
import { ADVISORS } from './advisor/data';
import { isMoment, momentOf } from './advisor/moment';
import { quitNoteOf, readingsOf, sceneOf } from './briefing';
import { escapeRules } from '../../src/client/conquest/escape';
import { CREDITS, ESCAPE_QUIT, PALACE_QUIT } from './story';
import { briefingScreen, doneScreen, mapScreen, overScreen, victoryScreen } from './screens';
import { after, afterPalace, offensiveResult, offensiveXp, once, roomOf, wonBy } from './run';
import { offensiveOf } from '../../src/client/conquest/offensive/army';
import { loadProfile, standing } from '../../src/client/profile/store';
import type { TacticsMatch } from '../rts/mount';
import { palaceReadingsOf } from './palace/briefing';
import { palaceScreen } from './palace/screens';
import { creditsScreen } from './cinema/credits';
import { chapterScreen } from './prologue/screens';
import { sample } from './sample';
import type { Sample } from './sample';
import { factionKey, factionScreen, introScreen, levelScreen } from './start';
import { createBlip } from './cinema/blip';
import { createNarrator } from './narrator/narrator';
import { createPause } from './cinema/pause';
import { createScore } from './cinema/score';
import { SCENE, createScenes } from './cinema/scene';
import { createStage } from './cinema/stage';
import type { Stage } from './cinema/stage';
import { briefingArt, prefetchStory } from './story/load';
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
  /** The page's play layout without a game: the box a page of its own mounts in (the offensive's tactics). */
  stage(): HTMLElement;
  /** Destroys the game and shows the title page again. */
  leave(): void;
  /** Back to the title page's modes, the conquest saved as it stands (the pause menu's Quit). */
  title(): void;
  /** Lowers the title page's theme, which plays on at the pick, under a voice (true); back up (false). */
  duck(on: boolean): void;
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
  /** The last big moment the advisor spoke at, full screen (advisor/moment.ts): once each. */
  let heard: string | undefined;
  /** The match under way: its quit counts as a defeat. */
  let live: { quit: () => void; win: (stars: number) => void } | undefined;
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
  /** Reads the faction pick's worlds, the story's opening and the briefings, over the scene's theme or the title page's. */
  const narrator = createNarrator({
    duck: on => {
      score.duck(on, 'voice');
      page.duck(on);
    },
  });
  /** The match just over, won or lost, for the next scene's fanfare or defeat theme. */
  let ended: boolean | undefined;
  const blip = createBlip();
  const pause = createPause({
    quit: () => {
      // The menu has just closed, which gives a voice back: silent again until the scene goes.
      stage?.onHold?.(true);
      page.title();
    },
    toggled: open => {
      score.duck(open);
      stage?.onHold?.(open);
    },
  });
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
      narrator.close();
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
  /** A fight started straight from a sample (debug()) never takes the saved conquest's place. */
  let unsaved = false;
  const keep = (c: Conquest | undefined) => {
    if (unsaved) {
      return;
    }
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
    if (c.pending!.mode == 'offensive') {
      offend(c);
      return;
    }
    // A lesser territory plays a map drawn from a seed: its chunk first, for the host's room and
    // the character screen alike (shared/gen/registry.ts).
    // The infiltration's seed draws no map: the fort is an arena.
    const rules = rulesOf(c)!;
    if (rules.seed !== undefined && !rules.infiltration && !generator() && !generating) {
      generating = true;
      void loadGenerators()
        .catch(() => {})
        .then(() => fight(c));
      return;
    }
    play(c, rules, quitNoteOf(c.pending!), (won, stars, game) =>
      after(c, won, stars, game.nemesis()),
    );
  };

  /**
   * The palace fight (the user, 2026-12-19): the try counted and saved first, so a page reloaded
   * or quit mid-fight finds a defeat and offers the retry; a win marks the faction's badge.
   */
  const storm = (c0: Conquest): void => {
    const c = enterPalace(c0);
    play(c, palaceRules(c)!, PALACE_QUIT, (won, stars) => {
      const next = afterPalace(c, won, stars);
      if (beaten(next.c)) {
        saveWin(c.role);
      } else {
        // The retry's briefing comes right after the end screen.
        narrator.load(...palaceReadingsOf(next.c));
      }
      return next;
    });
  };

  /**
   * Starts the fight of `c`: `c` saved at once, the attack too, so a page reloaded mid-match comes
   * back to this fight's briefing, not to a fresh pick (which would skip the enemy phase). `result`
   * says what follows its end; `close` takes the match down on the way back to the map.
   */
  const engage = (
    c: Conquest,
    result: (won: boolean, stars: number) => { c: Conquest; view: View },
    close: () => void = () => {},
  ) => {
    current = c;
    draft = undefined;
    keep(c);
    let view: View = 'map';
    const settle = once((won, stars) => {
      const next = result(won, stars);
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
      close();
      // The page's leave() shows the entry once, with the menu back: the replay starts there.
      history.replaceState({ n: page.at(), kind: 'solo', camp: view }, '');
      page.leave();
    };
    drop();
    cinema(false);
    const me = {
      quit: () => {
        settle(false);
        finish();
      },
      // The dev previews' win (debugWin()): the match settled as the end event would, then left.
      win: (stars: number) => {
        settle(true, stars);
        finish();
      },
    };
    live = me;
    return {
      settle,
      /** Leaves a match that could not start: nothing settled, its briefing again. */
      drop: () => {
        view = 'briefing';
        finish();
      },
      /** The end screen's time, then back to the map. */
      later: () => (timer = setTimeout(finish, END_SCREEN * 1000)),
      /** Whether this match is still the one under way. */
      on: () => live === me,
    };
  };

  /** Plays the match of `c` with `rules` and shows what `result` says follows. */
  const play = (
    c: Conquest,
    rules: Partial<Rules>,
    quitNote: string,
    result: (won: boolean, stars: number, game: TinyFps) => { c: Conquest; view: View },
  ): void => {
    const f = engage(c, (won, stars) => result(won, stars, game));
    const game = page.launch({
      map: rules.map,
      seed: rules.seed,
      mode: rules.mode,
      // Who is fought in a boss's room: the client builds his den's world from it (mapOf()).
      boss: rules.boss,
      role: roleKey(c.role),
      lockRole: true,
      ranked: true,
      // The bases' emblems (emblem/crests.ts; the user, 2026-12-23).
      factions: { player: c.role, rival: c.pending?.enemy },
      // The regions he holds whole give him their bonuses (perksOf(); the user, 2026-12-18).
      perks: perksOf(c),
      // A win in a row earns more XP (streakBonus(); the main session on the user's delegation, 2026-12-18).
      xpBonus: streakBonus(c.streak),
      // The escape has no character screen: his arms are what he finds (docs/ESCAPE.md).
      cast: !rules.escape,
      quitNote,
      // The host's room plays the map the page drew from the seed, the very object the client
      // builds from: the local host's library carries no generator (shared/gen/registry.ts).
      socket: localSocket(
        roomOf(c, page.build),
        rules,
        rules.seed === undefined
          ? undefined
          : mapOf(
              mapKey(rules.map),
              modeOf(rules.mode),
              rules.infiltration ? undefined : rules.seed,
            ),
      ),
    });
    game.on('end', () => {
      f.settle(wonBy(game), game.stars());
      f.later();
    });
    game.on('quit', () => live?.quit());
  };

  /**
   * The offensive (the user, 2026-12-20): the tactics layer (demo/rts/mount.ts) in the game's box,
   * its chunk loaded on demand, so the conquest's carries none of it. Its room plays the match's
   * XP as a ranked one; its end settles the stars (offensive/army.ts); a quit is a defeat. It is
   * played on an open map of the region (the user, 2026-12-23): where it or the chunk does not come,
   * the player is told so and finds his briefing again, no defeat counted.
   */
  const offend = (c: Conquest): void => {
    let tactics: TacticsMatch | undefined;
    let untell: (() => void) | undefined;
    /**
     * Escape opens the game's pause menu, whose Quit is the defeat: the tactics grant the game a lock
     * that never lets go (perf-probe.ts), so it is let go here. Listened to before the tactics'
     * controls, which take the keys of their view.
     */
    const onKey = (e: KeyboardEvent) => {
      if (e.code == 'Escape' && tactics) {
        document.exitPointerLock();
      }
    };
    addEventListener('keydown', onKey, true);
    const f = engage(
      c,
      (won, stars) => after(c, won, stars),
      () => {
        removeEventListener('keydown', onKey, true);
        tactics?.destroy();
        tactics = undefined;
        untell?.();
      },
    );
    const host = page.stage();
    const begin = async () => {
      const [{ mountTactics }] = await Promise.all([
        twice(() => import('../rts/mount')),
        loadGenerators(),
      ]);
      if (!f.on()) {
        return;
      }
      tactics = mountTactics(host, {
        ...offensiveOf(c, standing(loadProfile().xp).rank),
        next: 'Back to the map in',
        game: {
          ranked: true,
          perks: perksOf(c),
          xpBonus: streakBonus(c.streak),
          quitNote: quitNoteOf(c.pending!),
        },
      });
      tactics.on('end', r => {
        offensiveXp(r, c.streak);
        f.settle(...offensiveResult(r));
        f.later();
      });
      tactics.on('quit', () => live?.quit());
      tactics.on('fail', f.drop);
      if (import.meta.env.DEV) {
        // The headless flow checks end an offensive without playing it (dev server only).
        Object.assign(globalThis, { offensive: tactics.debug });
      }
    };
    begin().catch((e: unknown) => {
      if (f.on()) {
        console.error(e);
        untell = tellLost(host, MAP_LOST);
        setTimeout(() => f.on() && f.drop(), LOST_SHOWN * 1000);
      }
    });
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
      prefetchStory(briefingArt(sceneOf(c.pending!), factionKey(c.role)));
    } else {
      prefetchStory(
        briefingArt('frontier', factionKey(c.role)),
        briefingArt('assault', factionKey(c.role)),
      );
    }
    prefetchStory(ADVISORS[c.role].art);
    // Its voice too, decoded by the time the briefing opens: the text then follows it.
    narrator.load(
      ...(defending ? [c] : targets(c).map(id => attack(c, id))).flatMap(b => readingsOf(b)),
    );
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
      const lock = (role: number) => {
        current = begin(role, skill!);
        keep(current);
        push('home');
      };
      factionScreen(screen, lock, narrator);
    } else if (v == 'intro') {
      introScreen(screen, c.role, () => push('welcome'), narrator);
    } else if (v == 'home') {
      chapterScreen(
        screen,
        v,
        c.role,
        narrator,
        () => push('game'),
        () => push('map'),
      );
    } else if (v == 'game') {
      chapterScreen(
        screen,
        v,
        c.role,
        narrator,
        () => push('intro'),
        () => push('map'),
      );
    } else if (v == 'welcome') {
      chapterScreen(screen, v, c.role, narrator, () => push('map'));
    } else if (v == 'map') {
      showMap(screen, c);
    } else if (v == 'briefing') {
      // A defence is saved; an attack waits in the draft, and Back drops it.
      const b = c.phase == 'fight' ? c : draft!;
      const moment = isMoment(b) && heard != momentOf(b);
      if (moment) {
        heard = momentOf(b);
      }
      briefingScreen(
        screen,
        b,
        { fight: () => fight(b), back: c.phase == 'fight' ? undefined : () => history.back() },
        narrator,
        moment,
      );
    } else if (v == 'over') {
      overScreen(screen, fresh);
    } else if (v == 'palace' || v == 'retry') {
      palaceScreen(screen, c, { fight: () => storm(c), quit: () => page.title() }, narrator);
    } else if (v == 'victory') {
      victoryScreen(screen, c.role, () => push('credits'), fresh);
    } else if (v == 'credits') {
      // Over or skipped, the credits end on the title page, the conquest's card marked complete.
      creditsScreen(
        screen,
        CREDITS,
        () => page.title(),
        () => pause.open,
      );
    } else {
      prefetchStory('the-palace', ADVISORS[c.role].art);
      narrator.load(...palaceReadingsOf(c));
      doneScreen(screen, () => push('palace'), fresh);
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
    /** ?conquest=<screen> (dev server only): the match under way won with `stars`, as its end would settle it. */
    debugWin: (stars = 0b111) => live?.win(stars),
    /**
     * ?conquest=<screen> (dev server only): a sample conquest to see a screen; not saved. `now`
     * (&fight=1) plays its waiting match at once, and saves nothing of it either; 'escape' always is, from `step`
     * (&step=, escape/types.ts STEP).
     */
    debug: (want: Sample, faction?: string, territory?: string, now = false, step = 0) => {
      const s = sample(want, faction, territory);
      current = s.c;
      draft = s.target && s.c ? attack(s.c, s.target) : undefined;
      skill = want == 'faction' ? 2 : undefined;
      if (want == 'escape') {
        unsaved = true;
        push('map');
        play(s.c!, escapeRules(step), ESCAPE_QUIT, () => ({ c: s.c!, view: 'map' }));
        return;
      }
      push(
        want == 'defence'
          ? 'map'
          : want == 'offensive' ||
              want == 'uprising' ||
              want == 'raid' ||
              want == 'frontier' ||
              want == 'infiltration' ||
              want == 'jarl' ||
              want == 'dreadnought' ||
              want == 'kazehime'
            ? 'briefing'
            : want,
      );
      if (now && current?.phase == 'fight') {
        unsaved = true;
        fight(current);
      }
    },
  };
};
