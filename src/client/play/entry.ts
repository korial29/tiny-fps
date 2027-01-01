import { mapKey, mapOf } from '../../shared/maps';
import { generator } from '../../shared/gen/registry';
import { FORT_MAP } from '../../shared/infiltration/data';
import { loadGenerators } from '../../shared/gen/load';
import { CAVES_MAP } from '../../shared/caves/data';
import { cardOf } from '../../shared/revolt/card';
import { bossOf } from '../../shared/boss/kinds';
import { modeOf } from '../../shared/mode';
import type { GameMode } from '../../shared/mode';
import { isSurvival, looked, setBoss, setLook, setTold } from '../survival/look';
import { brood, loadBrood, withBrood } from '../survival/kit';
import { cavesKit, loadCavesKit } from '../caves/kit';
import { guarded, guardsKit, loadGuardsKit } from '../guards/kit';
import { dreadKit, loadDread } from '../dread/kit';
import { kazeKit, loadKaze } from '../kaze/kit';
import { jarlKit, loadJarl } from '../jarl/kit';
import { parseText } from '../../shared/protocol/text';
import type { ClientText, ServerText } from '../../shared/protocol/text';
import type { Choice, PlayerInfo, SocketLike } from '../../shared/types';
import { buildOf } from '../../shared/kit';
import { crestsOf } from '../emblem/crests';
import { decor, warmSteps } from '../render';
import type { Decor } from '../render';
import { stepwise } from '../render/tasks';
import { loadClasses, withClasses } from '../classes/kit';
import { arms, loadWeapons, withWeapons } from '../weapons/kit';
import { glory, loadGlory, withGlory } from '../glory/kit';
import { createLoader } from '../hud/loading';
import { pixelOn } from '../options/pixel';
import { setAuto } from '../auto/state';
import { createLobby } from '../hud/lobby';
import { rankOf } from '../../shared/rank/ladder';
import { loadProfile } from '../profile/store';
import { createOverture } from '../overture/overture';
import { createTally } from '../deathmatch/tally';
import { fetchMap, lateMap } from './late';
import { play } from './match';
import { roleNumber } from '../catalog';
import type { Scene, TinyFps, TinyFpsEvent, TinyFpsOptions } from './types';

/**
 * Mounts the game in a Shadow DOM inside container: one WebGL2 canvas filling it, a click locks the
 * pointer, the mouse looks, WASD (ZQSD on AZERTY) moves, Shift sprints, Space jumps (again in the
 * air for a second jump), C crouches and slides, a direction key pressed twice dashes, E gets in
 * and out of a rover. Without the lock the title screen shows: a menu, the character to play, the
 * mode, the map and the controls.
 *
 * The socket is this function's; the scene of one map is play()'s, behind a socket of its own.
 * When the room plays another map, the scene goes and one of the new map takes its place on the
 * same connection: the room keeps the player, his team and the host.
 */
export const tinyFps = (container: HTMLElement, opts: TinyFpsOptions): TinyFps => {
  const listeners: Record<TinyFpsEvent, (() => void)[]> = {
    roster: [],
    open: [],
    close: [],
    quit: [],
    start: [],
    frag: [],
    aboard: [],
    end: [],
  };
  // Before anything reads the display settings (the character screen's picture).
  setAuto(!!opts.auto);
  // The classes' models, in their own chunk (classes/kit.ts): on their way before the character
  // screen or the match asks for them, when the page has not asked already.
  void loadClasses();
  // The weapons' and vehicles' drawing code too (weapons/kit.ts).
  void loadWeapons();
  // The glory kills' moves (glory/kit.ts), which a match does without where they do not load.
  loadGlory().catch(() => {});
  // The pixel-art mode's chunk (render/pixel/), the default since V3: on its way when the mode is
  // on, so the match's first frame does not wait for it (Renderer.pixel() imports the same chunk).
  if (pixelOn()) {
    import('../render/pixel/pixel').catch(() => {});
  }
  // The vehicles' targeting (play/match.ts, on a map with rovers or ships), and in the page's idle
  // time the HUD's chunks its screens open (cast art, rank panel, armour slots, XP summary and bar): fetched and
  // run before they are asked for in a match (the user, 2026-12-18: warm all that is relevant).
  import('../vehicle/targeting').catch(() => {});
  const later = (load: () => Promise<unknown>) =>
    typeof requestIdleCallback == 'function'
      ? requestIdleCallback(() => void load().catch(() => {}))
      : void load().catch(() => {});
  [
    () => import('../hud/cast-art'),
    () => import('../profile/panel'),
    () => import('../hud/inventory/slots'),
    () => import('../profile/summary'),
    () => import('../profile/hud'),
    // The bunkers' guns of the landing (assault/gunpost.ts, on a map with its places).
    () => import('../assault/gunpost'),
    () => import('../assault/shells'),
    () => import('../assault/barge/wake'),
    () => import('../assault/leader/crew'),
  ].forEach(later);
  const tally = createTally();
  const emit = (ev: TinyFpsEvent) => listeners[ev].forEach(cb => cb());
  const ws = opts.socket ?? (new WebSocket(opts.url!) as unknown as SocketLike);
  ws.binaryType = 'arraybuffer';
  let map = mapKey(opts.map);
  /** The seed of the generated map played (TinyFpsOptions.seed); none for the hand-made one. */
  let seed = opts.seed;
  /** The seed `key`'s map is drawn from: none on the fort, whose seed draws the officer's post alone. */
  const drawnFrom = (key: string, from?: number) => (key === FORT_MAP ? undefined : from);
  if (drawnFrom(map, seed) !== undefined) {
    // The generators' chunk, on its way while the character screen shows (mount() waits for it).
    loadGenerators().catch(() => {});
  }
  // So does a map that comes in a chunk of its own (late.ts).
  fetchMap(map);
  /** The game played: survival draws the scene neutral (survival/look.ts), so a change mounts it afresh as a new map does. */
  let mode = modeOf(opts.mode);
  /** The room plays conquest's progression (TinyFpsOptions.ranked): the roster's word wins. */
  let ranked = !!opts.ranked;
  /** Who is fought in mode 'boss' (Rules.boss): the roster's word wins. */
  let chief = bossOf(opts.boss);
  setLook(mode);
  setBoss(undefined, chief);
  setTold(opts.goal);
  if (isSurvival()) {
    // Survival's crawlers and zombies too: on their way while the character screen shows.
    loadBrood().catch(() => {});
  }
  /** Runs `then` with what the game played draws: survival's chunk (survival/kit.ts), which no other game loads. */
  const withMode = (then: () => void) =>
    isSurvival() ? withBrood(then, () => !dead && isSurvival()) : then();
  let roster: PlayerInfo[] = [];
  /** The connection is open, and the last roster as it came: a new scene gets both. */
  let up = false;
  let told: string | undefined;
  let port: SocketLike | undefined;
  let scene: Scene | undefined;
  let dead = false;
  /** The menus' theme from the page's first picture to the player's arrival in the game. */
  const overture = createOverture();
  /** What the player plays, told in the join: none yet while the character screen shows. */
  const first = roleNumber(opts.role);
  let picked: (Choice & { body: number }) | undefined = opts.cast
    ? undefined
    : { body: opts.body ?? 0, ...(first === undefined ? {} : { role: first }) };
  const join = () =>
    ws.send(
      JSON.stringify({
        t: 'join',
        name: opts.name,
        // His rank, from the profile's XP (profile/): it sets his weapons and health for the match.
        rank: rankOf(loadProfile().xp),
        // The conquest's region bonuses (TinyFpsOptions.perks): his kit and escort for the match.
        ...(opts.perks?.length ? { perks: opts.perks } : {}),
        ...(picked!.body || Object.keys(picked!).length > 1 ? picked : {}),
      } satisfies ClientText),
    );
  /** Each mount() asked for: one put off for the generators' chunk goes ahead only if no later one was asked. */
  let mounts = 0;
  /** The generators' chunk failed to load: a seed's match plays the hand-made map (mapOf()). */
  let ungenerated = false;
  /** The chunk of the map played failed to load (late.ts): the loading screen says so. */
  let sealed = false;
  /**
   * The definition of `key` played in `played` with the seed `drawn`: the page's own (`def`) where
   * it is given for that key and seed (a generated variant's with the tactics' buildings, demo/rts/),
   * else mapOf()'s.
   */
  const defOf = (key: string, played?: GameMode, drawn?: number) =>
    looked(
      opts.def && drawn === opts.seed && key === mapKey(opts.map)
        ? opts.def
        : mapOf(key, played, drawn, chief),
    );
  /** What the character and loading screens tell of it: the insurgent city's card, its map in or not. */
  const cardFor = (key: string, played: GameMode, drawn?: number) => {
    const card = cardOf(key, played);
    return card ? looked(card) : defOf(key, played, drawn);
  };
  const mount = (): void => {
    const n = ++mounts;
    // What the last match on this page left for this one (auto/late.ts).
    setAuto(!!opts.auto);
    // A map drawn from a seed waits for the generators' chunk (shared/gen/registry.ts), the
    // previous scene's port shut meanwhile.
    if (drawnFrom(map, seed) !== undefined && !generator() && !ungenerated) {
      port = undefined;
      void loadGenerators()
        .catch(() => {
          ungenerated = true;
        })
        .then(() => n === mounts && !dead && mount());
      return;
    }
    // So do the caves and the insurgent city for their map.
    const late = lateMap(map);
    if (late && !sealed) {
      port = undefined;
      void late()
        .catch(() => {
          sealed = true;
        })
        .then(() => n === mounts && !dead && mount());
      return;
    }
    const p: SocketLike = {
      binaryType: 'arraybuffer',
      onopen: null,
      onclose: null,
      onmessage: null,
      // A scene that is gone sends nothing more.
      send: d => port == p && ws.send(d),
      close: () => {},
    };
    port = p;
    const key = map;
    const played = mode;
    const drawn = drawnFrom(key, seed);
    const progress = ranked;
    /** The Jarl, the Dreadnought or Kazehime is fought: its model and its acts come in a chunk of their own (jarl/kit.ts, dread/kit.ts, kaze/kit.ts), built behind the loading screen. */
    const giant = played === 'boss' && chief === 'jarl';
    const robot = played === 'boss' && chief === 'dreadnought';
    const goddess = played === 'boss' && chief === 'kazehime';
    const loader = createLoader(container, cardFor(key, played, drawn));
    let live: Scene | undefined;
    /** What the scene is told before it starts: the last roster, then all that comes meanwhile. */
    const early: { data: string | ArrayBuffer }[] = told ? [{ data: told }] : [];
    p.onmessage = ev => early.push(ev);
    // The scene starts once the loading screen is painted: building the map holds the main thread
    // a while. A tab in the background has no frames, and starts after a wait.
    // The map's own scenery comes in its chunk meanwhile, and the renderer's builds run a task at a
    // time: a scene asked for before both are done starts when they are, with the refresh period
    // sampled meanwhile. The city's scenery, or a map's played before, is there at once.
    let look: Decor | undefined;
    /** The renderer's builds are done (warmSteps()), one task each: the tab answers meanwhile. */
    let warm = false;
    /** The classes' models are in (classes/kit.ts loadClasses()). */
    let classed = false;
    /** The weapons' and vehicles' drawing code is in (weapons/kit.ts loadWeapons()). */
    let armed = false;
    let asked: [number | undefined] | undefined;
    /** Highline's own surfaces are made (City.surfacing()), a layer a task: some 30 ms each, 250 ms in all. */
    let surfaced = false;
    /**
     * A chunk of the scene did not load: said, never a match without its map (Seraphfall drew
     * nothing at all, 2026-12-24). The room is left, or a conquest match would be lost meanwhile.
     */
    let lost = false;
    const lose = () => {
      if (live || lost || n !== mounts || dead) {
        return;
      }
      lost = true;
      ws.onopen = ws.onclose = ws.onmessage = null;
      ws.close();
      overture?.stop();
      document.exitPointerLock?.();
      loader.lost();
    };
    const ready = () => {
      if (!lost && asked && look && warm && surfaced && classed && armed) {
        start(...asked);
      }
    };
    const got = (d: Decor) => {
      look = d;
      stepwise(
        d.city ? [d.city.surfacing] : [],
        () => {
          surfaced = true;
          ready();
        },
        () => !live,
      );
    };
    // The bases' crests follow the mode played, the roster's word (mount() again when it differs).
    const crests = crestsOf(opts.goal && opts.goal != 'escape' ? opts.goal : played, opts.factions);
    const came =
      late && lateMap(key)
        ? Promise.reject<Decor>(new Error(`the map ${key} did not load`))
        : decor(defOf(key, played, drawn), crests);
    if (came instanceof Promise) {
      void came.then(got, lose);
    } else {
      got(came);
    }
    // The classes' models (classes/kit.ts) and the weapons' code (weapons/kit.ts) before the
    // builds, which draw them: on a cold load their chunks may still be on their way.
    withClasses(() => {
      classed = true;
      withWeapons(() => {
        armed = true;
        const build = () => {
          const def = defOf(key, played, drawn);
          const steps = [
            ...warmSteps(buildOf(picked ?? {}, def), false, def),
            ...(glory.warmKills?.() ?? []),
            ...((played === 'survival' && brood.warmBrood?.(def)) || []),
            ...((def.caves && cavesKit.warmBodies?.(def)) || []),
            ...((def.caves && cavesKit.warmScenes?.(def)) || []),
            ...((guarded(def) && guardsKit.guard?.steps(!!def.helmets, !!def.armor, !def.caves)) ||
              []),
            ...((giant && jarlKit.steps?.()) || []),
            ...((robot && dreadKit.steps?.()) || []),
            ...((goddess && kazeKit.steps?.()) || []),
          ];
          stepwise(
            // Each build done moves the bar.
            steps.map((build, i) => () => {
              const more = build();
              if (!more) {
                loader.part((i + 1) / steps.length);
              }
              return more;
            }),
            () => {
              warm = true;
              ready();
            },
            () => !live,
          );
        };
        // Survival's crawlers and zombies too, before its first wave; the bosses of the capitals before they are seen.
        // The caves' own code before their steps are asked for: it comes with their scenery, and a build begun ahead of it
        // left every one of them out, unsaid (a dead marine first seen froze a frame 364 ms; monkey, seed 1, 2026-12-29).
        const load = giant
          ? loadJarl
          : robot
            ? loadDread
            : goddess
              ? loadKaze
              : key === CAVES_MAP && !late
                ? loadCavesKit
                : guarded(defOf(key, played, drawn))
                  ? loadGuardsKit
                  : undefined;
        withGlory(() => withMode(load ? () => void load().then(build, lose) : build));
      }, lose);
    }, lose);
    const start = (period?: number) => {
      if (live) {
        return;
      }
      if (lost || !look || !warm || !surfaced || !classed || !armed) {
        asked = [period ?? asked?.[0]];
        return;
      }
      live = play(
        container,
        key,
        p,
        () => emit('quit'),
        loader.step,
        period,
        !!opts.cast,
        opts.voices !== false,
        look,
        overture,
        opts.lockRole ? first : undefined,
        opts.quitNote,
        drawn,
        progress,
        opts.pacing !== false,
        opts.xpBonus,
        drawn === opts.seed && key === mapKey(opts.map) ? opts.def : undefined,
        // The conquest's page keeps the character whatever the roster says of the room.
        progress || !!opts.ranked,
        chief,
        opts.call,
      );
      // The game first in its container, the loading screen over it.
      container.append(loader.el);
      if (up) {
        p.onopen?.();
      }
      early.forEach(ev => p.onmessage?.(ev));
    };
    const timers = [setTimeout(start, 250), 0];
    let raf = requestAnimationFrame(first => {
      // Sample a refresh while only the loader is drawing, before WebGL can miss a vsync.
      raf = requestAnimationFrame(next => (timers[1] = setTimeout(() => start(next - first))));
    });
    scene = {
      setRole(role) {
        if (live) {
          live.setRole(role);
        } else if (picked) {
          // The scene is loading: the host is told now, and the scene finds it in the roster.
          picked = { ...picked, role };
          if (up) {
            ws.send(JSON.stringify({ t: 'body', ...picked } satisfies ClientText));
          }
        }
      },
      stars: () => live?.stars() ?? 0,
      radio: (sprite, clip) => live?.radio(sprite, clip),
      destroy() {
        cancelAnimationFrame(raf);
        timers.forEach(clearTimeout);
        live?.destroy();
        // What survival's warm-up kept goes with its scene; the next one's builds its own.
        arms.keepHands?.(0);
        live = { destroy() {}, setRole() {}, stars: () => 0, radio() {} };
        loader.destroy();
      },
    };
  };
  ws.onopen = () => {
    up = true;
    if (picked) {
      join();
    }
    port?.onopen?.();
    emit('open');
  };
  ws.onclose = () => {
    up = false;
    port?.onclose?.();
    emit('close');
  };
  ws.onmessage = ev => {
    const m = typeof ev.data == 'string' ? parseText<ServerText>(ev.data) : null;
    const said = tally.take(m);
    if (m?.t == 'roster') {
      [told, roster] = [ev.data as string, m.players];
      // The next map the host picked: its chunk comes while this match ends.
      fetchMap(m.next);
      if (
        mapKey(m.map) != map ||
        modeOf(m.mode) != mode ||
        m.seed !== seed ||
        bossOf(m.chief) != chief ||
        !!m.ranked != ranked
      ) {
        map = mapKey(m.map);
        mode = modeOf(m.mode);
        seed = m.seed;
        chief = bossOf(m.chief);
        ranked = !!m.ranked;
        // A map that failed before is asked for again.
        sealed = false;
        setLook(mode);
        setBoss(undefined, chief);
        scene?.destroy();
        mount();
        emit('roster');
        return;
      }
    }
    port?.onmessage?.(ev);
    if (m?.t == 'roster') {
      emit('roster');
    }
    if (said) {
      emit(said);
    }
  };
  if (opts.goal === 'escape') {
    // The caves start in the game, with no menu (the user, 2026-12-29): the click that led here is the gesture, as Start's below.
    Promise.resolve(container.requestPointerLock?.()).catch(() => {});
  }
  const lobby = opts.cast
    ? createLobby(
        container,
        cardFor(map, mode, drawnFrom(map, seed)),
        c => {
          picked = c;
          // Start goes straight into the game, not to the pause menu: its click (or Enter) is the
          // gesture a pointer lock needs, and the game's canvas does not exist yet. The container
          // holds the lock meanwhile; play() moves it to the canvas, which needs no new gesture.
          Promise.resolve(container.requestPointerLock?.()).catch(() => {});
          if (up) {
            join();
          }
          mount();
          emit('start');
        },
        undefined,
        first,
        !!opts.lockRole,
        ranked,
      )
    : (mount(), undefined);
  return {
    on: (ev, cb) => void listeners[ev].push(cb),
    players: () => roster,
    frags: () => tally.frags,
    result: tally.result,
    stars: () => scene?.stars() ?? 0,
    you: tally.you,
    nemesis: tally.nemesis,
    radio: (sprite, clip) => scene?.radio(sprite, clip),
    setRole(role) {
      const n = roleNumber(role);
      if (n !== undefined) {
        scene?.setRole(n);
      }
    },
    destroy() {
      if (dead) {
        return;
      }
      dead = true;
      overture?.stop();
      lobby?.destroy();
      scene?.destroy();
      ws.onopen = ws.onclose = ws.onmessage = null;
      ws.close();
    },
  };
};
