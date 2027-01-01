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
import { beaten, enterPalace, palaceRules } from '../../src/client/conquest/palace';
import { clear, load, save, saveWin } from '../../src/client/conquest/store';
import type { Conquest } from '../../src/client/conquest/types';
import type { TinyFps, TinyFpsOptions } from '../../src/client';
import { XP_RANKS } from '../../src/shared/rank/data';
import type { Rules } from '../../src/shared/types';
import { ADVISORS } from './advisor/data';
import { isMoment, momentOf } from './advisor/moment';
import { quitNoteOf, readingsOf, sceneOf } from './briefing';
import { escapeRules, exile } from '../../src/client/conquest/caves';
import { uprisingRules } from '../../src/client/conquest/uprising';
import { CREDITS, ESCAPE_QUIT, PALACE_QUIT, UPRISING_QUIT } from './story';
import { briefingScreen, doneScreen, mapScreen, overScreen, victoryScreen } from './screens';
import { after, afterEscape, afterPalace, once, roomOf, wonBy } from './run';
import { createProfile, loadProfile } from '../../src/client/profile/store';
import { palaceReadingsOf } from './palace/briefing';
import { palaceScreen } from './palace/screens';
import { creditsScreen } from './cinema/credits';
import { flowOn } from './prologue/flow';
import { chapterScreen } from './prologue/screens';
import { callOf } from './caves/call';
import { exileOf, exileScreen, promotionScreen } from './caves/screens';
import type { Rise } from './caves/screens';
import { offend } from './offend';
import type { Fight } from './offend';
import { sample } from './sample';
import type { Sample } from './sample';
import { factionKey, factionScreen, introScreen, levelScreen } from './start';
import { createBlip } from './cinema/blip';
import { createNarrator } from './narrator/narrator';
import { createGrip } from './cinema/grip';
import { createPause } from './cinema/pause';
import { createScore } from './cinema/score';
import { SCENE, createScenes } from './cinema/scene';
import { createStage } from './cinema/stage';
import type { Stage } from './cinema/stage';
import { briefingArt, prefetchStory } from './story/load';
import { FILM, TITLE, viewOf } from './view';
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
  /** What the caves have just given the profile, for the promotion; none once the page is reloaded. */
  let rise: Rise | undefined;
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
    again: () => fresh(),
    toggled: open => {
      score.duck(open);
      stage?.onHold?.(open);
      if (open) {
        grip.release();
      } else if (stage && film) {
        grip.take();
      }
    },
  });
  /** The scene on show is one of the opening film's. */
  let film = false;
  const grip = createGrip(page.root, {
    press: () => pause.open || stage?.press(),
    lost: () => stage && !live && pause.show(),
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
      offend(c, { stage: page.stage, engage, quit: () => live?.quit() });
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
   * The caves (docs/CAVES.md, 2026-12-28), from the part `step`: still to do until it is won (Conquest.jailed),
   * its promotion paid then, once. A sample's pays a profile that nothing keeps.
   */
  const breakOut = (c: Conquest, step = 0): void =>
    play(c, escapeRules(step), ESCAPE_QUIT, won => {
      const next = afterEscape(
        c,
        won,
        unsaved ? createProfile({ getItem: () => null, setItem: () => {} }) : undefined,
      );
      rise = won ? next.rise : undefined;
      return next;
    });

  /**
   * Starts the fight of `c`: `c` saved at once, the attack too, so a page reloaded mid-match comes
   * back to this fight's briefing, not to a fresh pick (which would skip the enemy phase). `result`
   * says what follows its end; `close` takes the match down on the way back to the map.
   */
  const engage = (
    c: Conquest,
    result: (won: boolean, stars: number) => { c: Conquest; view: View },
    close: () => void = () => {},
  ): Fight => {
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
      // The caves have no character screen: his arms are what he finds (docs/CAVES.md).
      cast: !rules.escape,
      goal: rules.escape ? 'escape' : undefined,
      // His mentor calls him to the ship that takes him out of them.
      call: rules.escape ? callOf(c.role) : undefined,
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
    // Aboard the caves' ship he has won: a page closed while it leaves keeps it.
    game.on('aboard', () => f.settle(true));
    game.on('end', () => {
      f.settle(wonBy(game), game.stars());
      f.later();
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
      prefetchStory(briefingArt(sceneOf(c.pending!), factionKey(c.role)));
    } else {
      // Each target's own scene: its attack is drawn already (state.ts attack()).
      prefetchStory(
        ...targets(c).map(id => briefingArt(sceneOf(attack(c, id).pending!), factionKey(c.role))),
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
      film: FILM.includes(v),
      blip: blip.play,
    }));
    // The scene goes under the pause menu.
    page.root.append(pause.el);
    cinema(true);
    scenes.set({ scene: SCENE[v], faction: current?.role, after: ended });
    film = FILM.includes(v);
    pause.offer(film && !!c?.jailed);
    // He has just left the caves: the film would take him straight back, so its pause menu asks first.
    const left = v == 'escape' && ended === false;
    ended = undefined;
    if (v == 'level') {
      levelScreen(screen, s => {
        skill = s;
        push('faction');
      });
    } else if (v == 'faction') {
      const lock = (role: number) => {
        current = exile(begin(role, skill!));
        keep(current);
        push('home');
      };
      factionScreen(screen, lock, narrator);
    } else if (v == 'intro') {
      if (c.jailed) {
        narrator.load(exileOf(c.role));
        prefetchStory(exileOf(c.role));
      }
      introScreen(screen, c.role, () => push(c.jailed ? 'escape' : 'welcome'), narrator);
    } else if (v == 'escape') {
      exileScreen(screen, c.role, narrator, () => breakOut(c));
    } else if (v == 'promotion') {
      promotionScreen(screen, c.role, rise ?? { xp: loadProfile().xp }, narrator, () =>
        push('welcome'),
      );
    } else if (v == 'home') {
      chapterScreen(screen, v, c.role, narrator, () => push('game'));
    } else if (v == 'game') {
      chapterScreen(screen, v, c.role, narrator, () => push('intro'));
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
    if (film) {
      flowOn(screen, narrator);
    }
    if (left) {
      pause.show();
    } else if (film) {
      grip.take();
    } else {
      grip.release();
    }
    return TITLE[v];
  };

  return {
    /** The Conquest card: the map of a conquest under way, else its start. */
    open: () => push(current ? 'map' : 'level'),
    show,
    hide: () => {
      drop();
      if (!live) {
        grip.release();
      }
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
     * (&step=, shared/caves/types.ts PART), and so is 'uprising', the insurgent city (docs/UPRISING.md), on no
     * territory; with a `territory`, the briefing of a rising there, whose fight is the same match.
     */
    debug: (want: Sample, faction?: string, territory?: string, now = false, step = 0) => {
      const s = sample(want, faction, territory);
      current = s.c;
      draft = s.target && s.c ? attack(s.c, s.target) : undefined;
      skill = want == 'faction' ? 2 : undefined;
      if (want == 'escape') {
        unsaved = true;
        push('escape');
        breakOut(s.c!, step);
        return;
      }
      if (want == 'uprising' && !territory) {
        unsaved = true;
        const c: Conquest = { ...s.c!, phase: 'pick', pending: undefined };
        push('map');
        play(c, uprisingRules(c), UPRISING_QUIT, () => ({ c, view: 'map' }));
        return;
      }
      if (want == 'promotion') {
        rise = { xp: XP_RANKS[1], gained: XP_RANKS[1] };
      }
      push(
        want == 'defence'
          ? 'map'
          : want == 'offensive' ||
              want == 'uprising' ||
              want == 'raid' ||
              want == 'frontier' ||
              want == 'infiltration' ||
              want == 'landing' ||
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
