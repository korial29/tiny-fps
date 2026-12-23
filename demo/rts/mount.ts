// The tactics mounted in a page (2026-12-20; main.ts's body until then): the match (match.ts), the
// game in the hero's eyes, the tactics view's camera and controls, the requisition screen, the
// boards and the squads' voices. destroy() takes it all down, so that a page may mount it again.
// The match comes through a link (link/, lot 7, 2026-12-21): the room in this tab (hostLink(), by
// default) or a server's tactics room (socketLink()), commander against commander; one code path.
//
// perf-probe.ts grants the game a pointer lock without taking the pointer (the pause menu stays
// shut) and counts the draw calls and vertices of each frame; the tactics view takes the browser's
// own lock on a click for its cursor (control.ts), which the hero's mouse look keeps. destroy()
// takes the probe's wraps off the page, a new mount puts them back.
import '../perf-probe';
import { installProbe, probe, realLock, removeProbe } from '../perf-probe';
import { boxOf, startOf } from './camera';
import type { Rts } from './camera';
import { createControl } from './control/control';
import { createCarPictures } from './vehicles/pictures';
import { valid } from '../../src/shared/tactics/force';
import type { Force } from '../../src/shared/tactics/force';
import { tacticalHud } from './hud';
import { createMarks, projector } from './marks';
import { createRadar } from './radar';
import { SIDEBAR_W } from './skin';
import type { TacticsOptions } from '../../src/shared/tactics/match';
import { hostLink } from './link/host';
import type { TacticsLink } from './link/types';
import { createNews } from './news';
import { createPage } from './page';
import { createPanels, createReadout } from './panels';
import { createRequisition } from './requisition';
import type { TacticsResult } from '../../src/shared/tactics/result';
import { drawTab, tabState } from './tab';
import { installView } from './view';
import { createVoices } from './voices';
import { overview } from '../../src/client/play/frame/overview';
import { tinyFps } from '../../src/client/play/entry';
import type { TinyFps } from '../../src/client/play/types';
import { loadClasses } from '../../src/client/classes/kit';
import { loadWeapons } from '../../src/client/weapons/kit';
import { decor } from '../../src/client/render/scenery/decor';
import { NO_CRESTS } from '../../src/client/emblem/crests';
import { MAP_LOST } from '../../src/shared/tactics/open';
import { SEATS_TAKEN } from '../../src/shared/tactics/seating';
import type { PlayerState } from '../../src/shared/types';

export type { TacticsOptions } from '../../src/shared/tactics/match';
export type { TacticsResult } from '../../src/shared/tactics/result';
export { meetRoom } from './link/meet';
export type { Met, RemoteOptions } from './link/meet';
export { socketLink } from './link/remote';

export interface TacticsMatch {
  /** `cb` is told the first match's end, once (a server's room tells each, the first alone here too). */
  on(ev: 'end', cb: (r: TacticsResult) => void): void;
  /** `cb` is told the player quit from the game's pause menu (TinyFps 'quit'), or the room refused him. */
  on(ev: 'quit', cb: () => void): void;
  /** `cb` is told the match could not start: its map or its models did not load. No defeat, no result. */
  on(ev: 'fail', cb: () => void): void;
  /** Resolves once the game draws and the requisition screen (or the match) is up. */
  ready: Promise<void>;
  /** Takes everything down: the room's ticks, the listeners, the lock, the elements, the game. */
  destroy(): void;
  /** For the picture script (scripts/shots/): the camera, the layers and where the players are. */
  debug: Record<string, unknown>;
}

/** The seconds the seats-taken word shows before the page leaves. */
const FULL_SHOWN = 4;

/**
 * Mounts a tactics match in `host` (its elements are fixed over the window), played through
 * `link`: the room in this tab by default (hostLink()), a server's with socketLink().
 */
/** The radar's draws a second. */
const RADAR_HZ = 15;

export const mountTactics = (
  host: HTMLElement,
  opts: TacticsOptions = {},
  link: TacticsLink = hostLink(opts),
): TacticsMatch => {
  // The probe's wraps, put back by an earlier destroy() (a page that mounts the tactics again).
  installProbe();
  const { side: tactics, map, send } = link;
  const aborter = new AbortController();
  const { signal } = aborter;
  const page = createPage(host);
  const box = boxOf(link.def);
  const cam: Rts = startOf(link.def);
  let view = !opts.hero;
  const timers: ReturnType<typeof setInterval>[] = [];
  /** Whether our requisition went: the word waits for the other commander while the room is held. */
  let deployed = false;
  /** Whether our seat is taken (begin()): the boards and the Tab button wait for it. */
  let seated = false;

  /** Puts the target on the hero (at the fights' level, so the zoom keeps its meaning). */
  const onHero = () => {
    const p = link.me();
    if (p) {
      cam.x = Math.max(box.x0, Math.min(box.x1, p.x));
      cam.z = Math.max(box.z0, Math.min(box.z1, p.z));
    }
  };

  /** The runners' teams by id, from the game's roster (refreshed each second). */
  const teams = new Map<number, number>();
  timers.push(
    setInterval(() => {
      for (const p of game?.players() ?? []) {
        teams.set(p.id, p.team);
      }
    }, 1000),
  );
  /** The last frame's runners, for the checks' crowd. */
  let runners: readonly PlayerState[] = [];
  const marks = createMarks(page.marks, id => teams.get(id));
  /** The consoles shown, CSS pixels (show()). */
  let covered: readonly DOMRect[] = [];
  /** Whether the player has switched views once: the Tab button pulses till then (tab.ts). */
  let switched = false;
  /** The player's switch (Tab, the Tab button): never into a hero with no body (takeover.ts). */
  const toggle = () => {
    if (view && tactics.heroStatus() !== 'up') {
      return;
    }
    switched = true;
    flip();
  };
  const flip = () => {
    view = !view;
    send({ t: 'possess', on: !view });
    // The game lets go of what it held (input.ts release()), so the hero stops.
    window.dispatchEvent(new Event('blur'));
    if (view) {
      onHero();
    }
    tacticalHud(page.game, view);
    // Our cursor shows in the tactics view (control.ts), the system's nowhere.
    document.body.style.cursor = view ? 'none' : '';
    if (!view) {
      marks.clear();
    }
    show();
  };
  /**
   * The requisition (requisition.ts), made before the controls so that its capture listeners come
   * first. The pointer lock is let go while it is open and taken back on Deploy (a key or a click,
   * a user gesture), as control.ts takes it (the browser's own, perf-probe.ts realLock).
   */
  /** Our vehicles' pictures, on a map that sells some. */
  const cars = link.shop.vehicles ? createCarPictures(link.def, () => tactics.team()) : undefined;
  const req = createRequisition({
    ...(cars ? { cars } : {}),
    host: page.root,
    shop: link.shop,
    signal,
    deploy: (force: Force, vehicles: number[]) => {
      // The room starts the match on our ready (tactics/hook.ts), on the other commander's too over
      // a server, then plays the hero by hand if we look through his eyes.
      deployed = true;
      send({ t: 'ready', force: [...force], ...(vehicles.length ? { vehicles } : {}) });
      send({ t: 'possess', on: !view });
      onHero();
      show();
    },
    shown: open => {
      if (open) {
        if (realLock.element() === document.body) {
          realLock.exit();
        }
        document.body.style.cursor = '';
      } else {
        document.body.style.cursor = view ? 'none' : '';
        Promise.resolve(realLock.request.call(document.body) as unknown).catch(() => {});
      }
    },
  });
  /** The game, once begin() mounts it: the squads speak through its sound (voices.ts). */
  let game: TinyFps | undefined;
  const voices = createVoices(() => game);
  const control = createControl({
    say: voices.say,
    changed: () => show(),
    cam,
    box,
    world: link.world,
    tactics,
    send,
    // Off while the game's pause menu shows (the game let its lock go, Escape in the conquest): its
    // buttons take the clicks.
    view: () => (probe.lock ? overview.at?.() : undefined),
    toggle,
    lock: realLock,
    signal,
    owns: req.owns,
  });
  const hooks = installView({
    link: {
      ...link,
      look: (all, me) => {
        runners = all;
        link.look(all, me);
      },
    },
    cam,
    on: () => view,
    control,
    marks,
    covered: () => covered,
    paused: () => !probe.lock,
  });
  const panels = createPanels({
    page,
    side: tactics,
    shop: link.shop,
    control,
    ...(cars ? { cars: cars.of } : {}),
    on: () => view,
    // Nothing of the match before our seat is taken (a server's roster seats us before the game draws).
    requisition: () => req.isOpen() || !seated,
    ...(opts.next === undefined ? {} : { next: opts.next }),
  });
  /** Draws the boards, and reads where the consoles stand (once a draw: a layout read). */
  const show = () => {
    panels();
    covered = [page.side.root, page.strip, page.bar]
      .filter(e => !e.hidden)
      .map(e => e.getBoundingClientRect());
    control.hover();
  };
  const radar = createRadar({
    canvas: page.side.radar,
    world: link.world,
    box,
    cam,
    side: tactics,
    // Not under the requisition: the sidebar waits for the match.
    view: () => (page.side.root.hidden ? undefined : overview.at?.()),
    selected: control.selected,
    motor: control.vehicles,
    covered: SIDEBAR_W,
  });
  timers.push(setInterval(radar.draw, 1000 / RADAR_HZ));
  /** Who hears the pause menu's Quit. */
  const quits: (() => void)[] = [];
  /** Who hears that the match could not start (begin()). */
  const fails: (() => void)[] = [];
  /** Why it could not, once it could not. */
  let lost: string | undefined;
  /**
   * Four times a second: the boards, the Tab button, and the hero's eyes left for the tactics view
   * once his death view is over (takeover.ts: the takeover waits for it).
   */
  const tick = () => {
    note();
    // The system's cursor over the game's pause menu, ours in the tactics view (control.ts).
    if (!req.isOpen() && game) {
      document.body.style.cursor = view && probe.lock ? 'none' : '';
    }
    const status = tactics.heroStatus();
    if (!view && (status === 'down' || status === 'none')) {
      flip();
    }
    show();
    const sq = tactics.squads().find(s => s.ids.includes(tactics.hero()!));
    drawTab(
      page.tab,
      tabState({
        shown: seated && tactics.hero() !== undefined && !req.isOpen() && !tactics.result(),
        tactics: view,
        switched,
        status,
        sinceTakeover: tactics.sinceTakeover(),
        squad: sq ? tactics.kindOf(sq).name : '',
      }),
    );
  };
  timers.push(setInterval(tick, 250));
  /** Leaves once, the room refused us (both seats taken). */
  let refused = false;
  const news = createNews();
  /** The word over the view: the seats taken, our requisition sent and the room still held, or a plane just come. */
  const note = () => {
    const why = lost ?? link.full();
    const wait = link.wait();
    const text = why
      ? `<h1>${why === SEATS_TAKEN ? 'NO SEAT' : 'NO MATCH'}</h1>${why}.`
      : deployed && link.held()
        ? `<h1>WAITING</h1>for the other commander${wait === undefined ? '' : ` · ${wait} s`}`
        : tactics.result()
          ? ''
          : news(tactics.chances(), tactics.team(), link.shop.kinds);
    if (page.note.innerHTML !== text) {
      page.note.innerHTML = text;
    }
    page.note.hidden = !text;
    if (why && !refused) {
      refused = true;
      setTimeout(() => (lost ? fails : quits).forEach(cb => cb()), FULL_SHOWN * 1000);
    }
  };
  const readout = createReadout(page.info, map, cam, () => view);
  page.info.hidden = opts.readout === false;
  timers.push(setInterval(readout.tick, 1000));

  // ---- The match, as demo/perf.ts starts one: the host's tab socket answers in a microtask.
  const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
  const begin = async () => {
    // The map's scenery too: the game draws a map bare when its chunk fails, and an open map's
    // floors are drawn by it alone.
    await Promise.all([loadClasses(), loadWeapons(), decor(link.def, NO_CRESTS)]);
    if (signal.aborted) {
      return;
    }
    link.open();
    game = tinyFps(page.game, {
      ...opts.game,
      name: opts.name ?? 'hero',
      map,
      // The room's definition, with the seed it was drawn from (a generated Highline carries the
      // buildings too, lot 3): the game collides with what the room does.
      def: link.def,
      ...(link.mapSeed === undefined ? {} : { seed: link.mapSeed }),
      mode: 'ctf',
      // The room plays capture the flag under the squads; the Game mode panel tells tactics.
      goal: 'tactics',
      cast: false,
      voices: false,
      socket: link.socket,
    });
    game.on('quit', () => quits.forEach(cb => cb()));
    // The lock (perf-probe's, granted at once) as soon as the game's canvas exists: no pause menu.
    const canvas = () => {
      for (const el of [page.game, ...page.game.querySelectorAll('*')]) {
        const c = el.shadowRoot?.querySelector('canvas');
        if (c) {
          return c;
        }
      }
      return undefined;
    };
    while (!canvas()) {
      await wait(50);
      if (signal.aborted) {
        return;
      }
    }
    canvas()!.requestPointerLock();
    while (!link.seated() || probe.drawn < 30) {
      await wait(100);
      if (signal.aborted || link.full()) {
        return;
      }
    }
    // The squads of today's force stand held under the screen; Deploy starts the match with the
    // force picked (the player's `force` skips the screen). A seat taken back mid-match (its
    // commander left) has no requisition: the match is on.
    link.seat();
    seated = true;
    send({ t: 'possess', on: !view });
    onHero();
    tacticalHud(page.game, view);
    document.body.style.cursor = view ? 'none' : '';
    const asked = opts.player?.force;
    if (!link.held()) {
      deployed = true;
    } else if (asked && valid(asked, link.shop)) {
      req.show(asked);
      req.deploy();
    } else {
      req.show();
    }
    show();
  };

  const debug = {
    cam,
    box,
    set: (c: Partial<Rts>) => Object.assign(cam, c),
    tactics: (on: boolean) => on !== view && flip(),
    /** The match as our seat sees it and the commander's input, for the picture script. */
    side: tactics,
    control,
    ...link.debug,
    /** Where a world point shows, CSS pixels, in the tactics view. */
    screen: (x: number, y: number, z: number) => {
      const v = overview.at?.();
      return v && projector(v)(x, y, z);
    },
    /** The densest spot of the last frame drawn: the runner with the most others within 12 m, and how many. */
    crowd: () => {
      const ps = runners.filter(p => !p.down);
      let best = { x: cam.x, z: cam.z, n: 0 };
      for (const a of ps) {
        const n = ps.filter(b => Math.hypot(a.x - b.x, a.z - b.z) < 12).length;
        if (n > best.n) {
          best = { x: a.x, z: a.z, n };
        }
      }
      return best;
    },
    stats: readout.stats,
  };

  const destroy = () => {
    if (signal.aborted) {
      return;
    }
    aborter.abort();
    timers.forEach(clearInterval);
    readout.stop();
    hooks.uninstall();
    link.destroy();
    game?.destroy();
    game = undefined;
    if (realLock.element() === document.body) {
      realLock.exit();
    }
    document.body.style.cursor = '';
    page.remove();
    // The rest of the page (the conquest's other matches) runs on the browser's own entry points.
    removeProbe();
  };
  const on: TacticsMatch['on'] = (ev: 'end' | 'quit' | 'fail', cb: (r: TacticsResult) => void) => {
    if (ev !== 'end') {
      (ev === 'quit' ? quits : fails).push(cb as () => void);
    } else {
      link.onEnd(cb);
    }
  };
  const ready = begin();
  ready.catch((e: unknown) => {
    console.error(e);
    lost = MAP_LOST;
  });
  return { on, ready, debug: { ...debug, destroy }, destroy };
};
