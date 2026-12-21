// The tactics mounted in a page (2026-12-20; main.ts's body until then): the match (match.ts), the
// game in the hero's eyes, the tactics view's camera and controls, the requisition screen, the
// boards and the squads' voices. destroy() takes it all down, so that a page may mount it again.
//
// perf-probe.ts grants the game a pointer lock without taking the pointer (the pause menu stays
// shut) and counts the draw calls and vertices of each frame; the tactics view takes the browser's
// own lock on a click for its cursor (control.ts), which the hero's mouse look keeps. destroy()
// takes the probe's wraps off the page, a new mount puts them back.
import '../perf-probe';
import { installProbe, probe, realLock, removeProbe } from '../perf-probe';
import { boxOf, startOf } from './camera';
import type { Rts } from './camera';
import { createControl } from './control';
import { valid } from '../../src/shared/tactics/force';
import type { Force } from '../../src/shared/tactics/force';
import { tacticalHud } from './hud';
import { createMarks, projector } from './marks';
import { createMatch } from '../../src/shared/tactics/match';
import type { TacticsOptions } from '../../src/shared/tactics/match';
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
import type { Conn, SocketLike } from '../../src/shared/types';
import { MSG_TACTICS } from '../../src/shared/protocol/constants';
import { decodeTactics } from '../../src/shared/protocol/tactics';
import type { TacticsFrame, TacticsText } from '../../src/shared/protocol/tactics';

export type { TacticsOptions } from '../../src/shared/tactics/match';
export type { TacticsResult } from '../../src/shared/tactics/result';

export interface TacticsMatch {
  /** `cb` is told the first match's end, once. */
  on(ev: 'end', cb: (r: TacticsResult) => void): void;
  /** `cb` is told the player quit from the game's pause menu (TinyFps 'quit'). */
  on(ev: 'quit', cb: () => void): void;
  /** Resolves once the game draws and the requisition screen (or the match) is up. */
  ready: Promise<void>;
  /** Takes everything down: the room's ticks, the listeners, the lock, the elements, the game. */
  destroy(): void;
  /** For the picture script (scripts/shots/): the camera, the layers and where the players are. */
  debug: Record<string, unknown>;
}

/** Mounts a tactics match in `host` (its elements are fixed over the window). */
export const mountTactics = (host: HTMLElement, opts: TacticsOptions = {}): TacticsMatch => {
  // The probe's wraps, put back by an earlier destroy() (a page that mounts the tactics again).
  installProbe();
  const m = createMatch(opts);
  const { room, tactics, map } = m;
  const aborter = new AbortController();
  const { signal } = aborter;
  const page = createPage(host);
  const box = boxOf(m.def);
  const cam: Rts = startOf(m.def);
  let view = !opts.hero;
  const timers: ReturnType<typeof setInterval>[] = [];
  const human = m.human;

  // The host tab's socket (multiplayer lot 5): the game's inputs and our tactics messages go to the
  // room as a remote page's do, and the room's frames come back in a microtask. Our team's
  // MSG_TACTICS frame stops here (the game has no use of it), kept for the remote page's boards.
  let frame: TacticsFrame | undefined;
  const deliver = (data: string | ArrayBuffer) => {
    if (typeof data !== 'string' && new Uint8Array(data)[0] === MSG_TACTICS) {
      frame = decodeTactics(data) ?? frame;
      return;
    }
    sock.onmessage?.({ data });
  };
  const me: Conn = { send: data => queueMicrotask(() => deliver(data)) };
  const sock: SocketLike = {
    binaryType: 'arraybuffer',
    onopen: null,
    onclose: null,
    onmessage: null,
    send: data => room.receive(me, data),
    close: () => room.stop(),
  };
  /** A tactics message of ours to the room (tactics/hook.ts reads it for our seat). */
  const send = (msg: TacticsText) => sock.send(JSON.stringify(msg));

  /** Puts the target on the hero (at the fights' level, so the zoom keeps its meaning). */
  const onHero = () => {
    const p = human();
    if (p) {
      cam.x = Math.max(box.x0, Math.min(box.x1, p.state.x));
      cam.z = Math.max(box.z0, Math.min(box.z1, p.state.z));
    }
  };

  /** The runners' teams by id, from the room's roster (refreshed each second). */
  const teams = new Map<number, number>();
  timers.push(
    setInterval(() => {
      for (const p of room.players()) {
        teams.set(p.info.id, p.info.team);
      }
    }, 1000),
  );
  const marks = createMarks(page.marks, id => teams.get(id));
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
  const req = createRequisition({
    host: page.root,
    shop: m.player,
    signal,
    deploy: (force: Force) => {
      // The room starts the match on our ready (tactics/hook.ts), then plays the hero by hand if we look through his eyes.
      send({ t: 'ready', force: [...force] });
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
    cam,
    box,
    world: room.world,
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
  const hooks = installView({ m, cam, on: () => view, control, marks });
  const show = createPanels({
    page,
    m,
    control,
    on: () => view,
    requisition: req.isOpen,
    ...(opts.next === undefined ? {} : { next: opts.next }),
  });
  /** Who hears the pause menu's Quit. */
  const quits: (() => void)[] = [];
  /**
   * Four times a second: the boards, the Tab button, and the hero's eyes left for the tactics view
   * once his death view is over (takeover.ts: the takeover waits for it).
   */
  const tick = () => {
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
        shown: tactics.hero() !== undefined && !req.isOpen() && !tactics.result(),
        tactics: view,
        switched,
        status,
        sinceTakeover: tactics.sinceTakeover(),
        squad: sq ? tactics.kindOf(sq).name : '',
      }),
    );
  };
  timers.push(setInterval(tick, 250));
  const readout = createReadout(page.info, map, cam, () => view);
  page.info.hidden = opts.readout === false;
  timers.push(setInterval(readout.tick, 1000));

  // ---- The match, as demo/perf.ts starts one: the host's tab socket answers in a microtask.
  const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
  const begin = async () => {
    await Promise.all([loadClasses(), loadWeapons()]);
    if (signal.aborted) {
      return;
    }
    room.connect(me);
    m.start();
    game = tinyFps(page.game, {
      ...opts.game,
      name: 'hero',
      map,
      // The room's definition, with the seed it was drawn from (a generated Highline carries the
      // buildings too, lot 3): the game collides with what the room does.
      def: m.def,
      ...(opts.mapSeed === undefined ? {} : { seed: opts.mapSeed }),
      mode: 'ctf',
      // The room plays capture the flag under the squads; the Game mode panel tells tactics.
      goal: 'tactics',
      cast: false,
      voices: false,
      socket: sock,
    });
    game.on('quit', () => quits.forEach(cb => cb()));
    setTimeout(() => sock.onopen?.());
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
    while (!human() || probe.drawn < 30) {
      await wait(100);
      if (signal.aborted) {
        return;
      }
    }
    // The squads of today's force stand held under the screen; Deploy starts the match with the
    // force picked (the player's `force` skips the screen).
    m.seat();
    tactics.setup(human()!.info.id);
    send({ t: 'possess', on: !view });
    onHero();
    tacticalHud(page.game, view);
    document.body.style.cursor = view ? 'none' : '';
    const asked = opts.player?.force;
    if (asked && valid(asked, m.player)) {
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
    /** The tactics layer and the commander's input, for the picture script. */
    layer: tactics,
    control,
    room,
    /** Where a world point shows, CSS pixels, in the tactics view. */
    screen: (x: number, y: number, z: number) => {
      const v = overview.at?.();
      return v && projector(v)(x, y, z);
    },
    /** The densest spot: the player with the most others within 12 m, and how many. */
    crowd: () => {
      const ps = room.players().filter(p => !p.state.down);
      let best = { x: cam.x, z: cam.z, n: 0 };
      for (const a of ps) {
        const n = ps.filter(
          b => Math.hypot(a.state.x - b.state.x, a.state.z - b.state.z) < 12,
        ).length;
        if (n > best.n) {
          best = { x: a.state.x, z: a.state.z, n };
        }
      }
      return best;
    },
    players: () => room.players().length,
    /** Our team's last MSG_TACTICS frame from the room. */
    frame: () => frame,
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
    m.destroy();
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
  const on: TacticsMatch['on'] = (ev: 'end' | 'quit', cb: (r: TacticsResult) => void) => {
    if (ev === 'quit') {
      quits.push(cb as () => void);
    } else {
      m.on(ev, cb);
    }
  };
  return { on, ready: begin(), debug: { ...debug, destroy }, destroy };
};
