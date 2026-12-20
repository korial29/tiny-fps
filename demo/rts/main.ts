// A proof of concept (2026-12-19), never shipped: a Ground Control-like tactics view over a real
// local bot match, and a key (Tab) that drops into the hero's own eyes and back. Lot 1 adds the
// tactics layer (tactics.ts): 3 squads a side of 4 (assault marines, ninja scouts, hunter heavies),
// orders, 3 control points, no respawn, an enemy commander.
//
// ?map=highline|landfall|tranquility|seraphfall (Highline has its own points, the others get
// points between the bases) ?look=pixel|classic and ?art= as the game reads them (options/pixel.ts);
// P switches in play.
// Controls in the tactics view: the arrows or the window's edges pan, Q/E turn, the wheel zooms,
// the right button dragged turns and tilts (a squad selected: sets its move's facing), the middle
// one dragged pans. 1/2/3, a click on a marker or a box dragged with the left button select a
// squad; a right click on the ground moves it there (on a point: the point), on an enemy sends it
// at him; H holds, S stops, C takes cover, F cycles the formation (lot 1d: wedge, line, column,
// spread), V switches aggressive and defensive. The hero plays in his squad meanwhile, driven by
// a bot. Tab: the hero's eyes (his
// squad follows him), Tab again: back.
//
// perf-probe.ts grants the game a pointer lock without taking the pointer (the pause menu stays
// shut) and counts the draw calls and vertices of each frame; the tactics view takes the browser's
// own lock on a click for its cursor (control.ts), which the hero's mouse look keeps.
import '../perf-probe';
import { newRec, probe, realLock } from '../perf-probe';
import { eyeOf, pitchOf } from './camera';
import type { Box, Rts } from './camera';
import type { Overlay } from './marks';
import { createControl } from './control';
import { createVoices } from './voices';
import { createRequisition } from './requisition';
import { valid } from './force';
import type { Force } from './force';
import { tacticsOf } from './buildings/brushes';
import { drawBuildings } from './buildings/mesh';
import { createDropships } from './dropship/draw';
import type { Vec3 } from '../../src/client/mesh';
import { shipLanding } from './dropship/land';
import {
  BASES_MARGIN,
  FOG,
  FOV_ADD,
  MARGIN,
  MATCH_TIME,
  SHADOW_SPAN,
  MAX_SIZE,
  MAX_SQUADS,
  SQUAD_TYPES,
  START,
  WIN_HOLD,
} from './data';
import { endScreen, scoreBar } from './board';
import { panel, tacticalHud } from './hud';
import { createMarks, projector } from './marks';
import { createTactics } from './tactics';
import { SUN_AREA } from '../../src/client/render/constants';
import { tinyFps } from '../../src/client/play/entry';
import type { TinyFps } from '../../src/client/play/types';
import { overview } from '../../src/client/play/frame/overview';
import { loadClasses } from '../../src/client/classes/kit';
import { loadWeapons } from '../../src/client/weapons/kit';
import { MAPS, mapKey } from '../../src/shared/maps';
import { Room } from '../../src/shared/room';
import type { Conn, SocketLike } from '../../src/shared/types';

const q = new URLSearchParams(location.search);
const map = mapKey(q.get('map') ?? undefined);
// Highline's control points are buildings on this page alone (buildings/, lot 2, 2026-12-20): a
// definition of their own, handed to the room and to the game, so the host and the prediction
// collide with the same brushes; Highline itself, every other page's, is left as it is.
const def = map === 'highline' ? tacticsOf(MAPS.highline) : MAPS[map];
/** The fights' level: the flags' mean height. */
const level = (def.teams[0].base[1] + def.teams[1].base[1]) / 2;
/** Where the target may go: the brushes' box within the bases' box widened (the sea and the street stay out). */
const box: Box = (() => {
  const b = { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity };
  for (const { min, max } of def.brushes) {
    b.x0 = Math.min(b.x0, min[0]);
    b.z0 = Math.min(b.z0, min[2]);
    b.x1 = Math.max(b.x1, max[0]);
    b.z1 = Math.max(b.z1, max[2]);
  }
  const [r, u] = [def.teams[0].base, def.teams[1].base];
  return {
    x0: Math.max(b.x0 - MARGIN, Math.min(r[0], u[0]) - BASES_MARGIN),
    z0: Math.max(b.z0 - MARGIN, Math.min(r[2], u[2]) - BASES_MARGIN),
    x1: Math.min(b.x1 + MARGIN, Math.max(r[0], u[0]) + BASES_MARGIN),
    z1: Math.min(b.z1 + MARGIN, Math.max(r[2], u[2]) + BASES_MARGIN),
  };
})();

const mid = def.teams.map(t => t.base).reduce((a, b) => [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2]);
const cam: Rts = { x: mid[0], y: level, z: mid[2], yaw: 0, h: START };
// ?view=hero starts in the hero's eyes.
let view = q.get('view') !== 'hero';

/**
 * Everyone: room for the biggest force a side may requisition, 4 squads of 4 (2026-12-20); the
 * fighters a smaller force leaves are benched (tactics.ts), out of the match and undrawn.
 */
const ALL = 2 * MAX_SQUADS * MAX_SIZE;
const room = new Room(
  {
    map,
    mode: 'ctf',
    bots: ALL,
    maxPlayers: ALL,
    botSkill: 4,
    scoreLimit: WIN_HOLD,
    timeLimit: MATCH_TIME,
  },
  def,
);
const human = () => room.players().find(p => !p.bot);
/** The enemy commander's requisition is drawn from this seed (?seed=), random by default. */
const seed = Number(q.get('seed') ?? Math.floor(Math.random() * 2 ** 31));
const tactics = createTactics(room, map, seed);
/** The room waits, frozen, while the requisition screen is open. */
let frozen = true;
// The tactics layer runs after each of the room's ticks.
const roomTick = room.tick.bind(room);
room.tick = () => {
  if (frozen) {
    return;
  }
  roomTick();
  tactics.after();
};
overview.at = () => {
  if (!view) {
    return undefined;
  }
  const { pov, yaw, pitch } = eyeOf(cam);
  const area = Math.max(SUN_AREA, SHADOW_SPAN * cam.h);
  return { pov, yaw, pitch, fov: FOV_ADD, at: [cam.x, cam.y, cam.z], area, fog: FOG };
};
// The buildings in either view, each point's lights in its holder's colour; and the dropships of
// the drops we see: ours always, the enemy's while the relay (A) shows us their side.
const ships = createDropships((spot, team) => shipLanding(room.world, spot, team));
overview.draw = v => {
  if (map === 'highline') {
    drawBuildings(
      v,
      tactics.points().map(p => p.owner),
    );
  }
  const me = human()?.state;
  const eye = overview.at?.()?.pov ?? (me ? [me.x, me.y + 1.6, me.z] : [0, 0, 0]);
  ships.draw(v, seenDrops(), performance.now() / 1000, eye as Vec3);
};
// While the tactics view is on, the hero plays in his squad, driven by its bot.
overview.drive = () => (view ? tactics.heroIntent() : undefined);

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
setInterval(() => {
  for (const p of room.players()) {
    teams.set(p.info.id, p.info.team);
  }
}, 1000);
const marks = createMarks(document.getElementById('marks') as HTMLCanvasElement, id =>
  teams.get(id),
);
const toggle = () => {
  view = !view;
  tactics.possess(!view);
  // The game lets go of what it held (input.ts release()), so the hero stops.
  window.dispatchEvent(new Event('blur'));
  if (view) {
    onHero();
  }
  tacticalHud(document.getElementById('game')!, view);
  // Our cursor shows in the tactics view (control.ts), the system's nowhere.
  document.body.style.cursor = view ? 'none' : '';
  if (!view) {
    marks.clear();
  }
  showPanel();
};
/**
 * The requisition (requisition.ts), made before the controls so that its capture listeners come
 * first. The pointer lock is let go while it is open and taken back on Deploy (a key or a click,
 * a user gesture), as control.ts takes it (the browser's own, perf-probe.ts realLock).
 */
const req = createRequisition({
  deploy: (force: Force) => {
    tactics.setup(human()!.info.id, force);
    tactics.possess(!view);
    onHero();
    frozen = false;
    showPanel();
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
  view: () => overview.at?.(),
  toggle,
  lock: realLock,
});

/** The last order's acknowledgement where it shows: the spot, or the target while he is up. */
const ackOf = (): Overlay['ack'] => {
  const a = control.ack();
  if (a?.kind === 'move') {
    return { kind: 'move', at: a.at, t: a.t };
  }
  const p = a && tactics.alive(a.id);
  return a && p ? { kind: 'attack', at: [p.x, p.y, p.z], t: a.t } : undefined;
};

/** The drops whose ships we see: ours always, the enemy's while the relay (A) shows us their side. */
const seenDrops = () =>
  tactics.drops().filter(d => d.team === tactics.team() || tactics.holds(tactics.team(), 'relay'));

/** The selected squad's fighters, and a number over the first one up of each of the hero's squads. */
const overlay = (): Overlay => {
  const sel = control.selected();
  const labels = new Map<number, number>();
  for (const sq of tactics.squads().filter(s => s.team === tactics.team())) {
    const first = sq.ids.find(id => tactics.alive(id));
    if (first !== undefined) {
      labels.set(first, sq.n);
    }
  }
  return {
    points: tactics.points(),
    selected: new Set(sel?.ids ?? []),
    labels,
    ack: ackOf(),
    box: control.drag(),
    face: control.face(),
    places: sel?.ids.flatMap(id => {
      const o = tactics.alive(id) && room.orders.get(id);
      return o ? [o.to] : [];
    }),
    cursor: control.cursor(),
  };
};
// The fog of war (fog.ts): an enemy is drawn, model and marker, only once our side sees him or
// holds the relay; his shots and sounds still give a fight away.
overview.hide = id => tactics.benched(id) || !tactics.sees(tactics.team(), id);
overview.seen = (others, me) => marks.draw(overview.at!()!, others, me, overlay());

const panelEl = document.getElementById('panel')!;
const barEl = document.getElementById('score')!;
const endEl = document.getElementById('end')!;
/** When the end screen came up (performance.now()), for its countdown. */
let endSince = 0;
const showPanel = () => {
  const team = tactics.team();
  const sel = control.selected();
  const what = { move: 'move', attack: 'attack', hold: 'hold', follow: 'follow' } as const;
  const on = tactics.hero() !== undefined;
  const result = tactics.result();
  if (!result) {
    endSince = 0;
  } else if (!endSince) {
    endSince = performance.now();
  }
  panel(
    panelEl,
    on && view && !result && !req.isOpen()
      ? {
          squads: tactics
            .squads()
            .filter(s => s.team === team)
            .map(s => ({
              name: SQUAD_TYPES[s.type].name,
              up: tactics.up(s),
              of: s.ids.length,
              doing: s.command.kind === 'hold' ? (s.command.why ?? 'hold') : what[s.command.kind],
              formation: s.formation,
              aggressive: s.aggressive,
              selected: s === sel,
              cost: tactics.priceOf(s),
              coming: tactics.drops().find(d => d.team === team && d.n === s.n)?.left,
              high: tactics.high(s),
            })),
          bank: tactics.bank()[team],
        }
      : undefined,
  );
  scoreBar(
    barEl,
    on && !result && !req.isOpen()
      ? {
          owners: tactics.points().map(p => p.owner),
          held: tactics.held(),
          goal: WIN_HOLD,
          up: tactics.sides(),
          of: [0, 1].map(t =>
            tactics
              .squads()
              .filter(s => s.team === t)
              .reduce((n, s) => n + s.ids.length, 0),
          ),
          bank: tactics.bank(),
          income: [0, 1].map(t => tactics.income(t)),
        }
      : undefined,
  );
  endScreen(endEl, result, team, endSince);
};
setInterval(showPanel, 250);

// ---- The readout: the view, and the draws and vertices of the last frame drawn.
// perf-probe.ts opens a GPU timer query for each frame it records: headless Chrome never resolves
// them, and a page recording every frame died after 25 s. So it records 8 frames a second only.
const info = document.getElementById('info')!;
let rec = newRec();
let last8 = { draws: 0, verts: 0, cpu: 0 };
setInterval(() => {
  const n = rec.draws.length;
  if (n) {
    const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
    last8 = { draws: rec.draws[n - 1], verts: rec.verts[n - 1], cpu: avg(rec.cpu) };
  }
  rec = newRec();
  probe.rec = rec;
  setTimeout(() => (probe.rec = undefined), 130);
  const { draws, verts, cpu } = last8;
  const stats = `${draws} draws · ${(verts / 1000).toFixed(0)}k verts · ${cpu.toFixed(1)} ms js`;
  info.textContent = view
    ? `${map} · tactics · ${cam.h.toFixed(0)} m up · pitch ${((pitchOf(cam) * 180) / Math.PI).toFixed(0)}° · ${stats} · Tab: hero`
    : `${map} · hero · ${stats} · Tab: tactics`;
}, 1000);

// ---- The match, as demo/perf.ts starts one: the host's tab socket answers in a microtask.
const begin = async () => {
  await Promise.all([loadClasses(), loadWeapons()]);
  const deliver = (data: string | ArrayBuffer) => sock.onmessage?.({ data });
  const me: Conn = { send: data => queueMicrotask(() => deliver(data)) };
  const sock: SocketLike = {
    binaryType: 'arraybuffer',
    onopen: null,
    onclose: null,
    onmessage: null,
    send: data => room.receive(me, data),
    close: () => room.stop(),
  };
  room.connect(me);
  room.start();
  const box = document.getElementById('game')!;
  game = tinyFps(box, {
    name: 'hero',
    map,
    def,
    mode: 'ctf',
    cast: false,
    voices: false,
    socket: sock,
  });
  setTimeout(() => sock.onopen?.());
  // The lock (perf-probe's, granted at once) as soon as the game's canvas exists: no pause menu.
  const canvas = () => {
    for (const el of [box, ...box.querySelectorAll('*')]) {
      const c = el.shadowRoot?.querySelector('canvas');
      if (c) {
        return c;
      }
    }
    return undefined;
  };
  while (!canvas()) {
    await new Promise(r => setTimeout(r, 50));
  }
  canvas()!.requestPointerLock();
  while (!human() || probe.drawn < 30) {
    await new Promise(r => setTimeout(r, 100));
  }
  // The squads of today's force stand frozen under the screen; Deploy starts the match with the
  // force picked (?force=0,1,2 skips the screen: the types' indexes).
  tactics.setup(human()!.info.id);
  tactics.possess(!view);
  onHero();
  tacticalHud(box, view);
  document.body.style.cursor = view ? 'none' : '';
  const asked = q.get('force')?.split(',').map(Number);
  if (asked && valid(asked)) {
    req.show(asked);
    req.deploy();
  } else {
    req.show();
  }
  showPanel();
  document.title = 'READY';
};

/** For the picture script: the camera, the mode and where the players are. */
(window as unknown as { rts: unknown }).rts = {
  cam,
  box,
  set: (c: Partial<Rts>) => Object.assign(cam, c),
  tactics: (on: boolean) => on !== view && toggle(),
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
  stats: () => last8,
};

void begin();
