// A proof of concept (2026-12-19), never shipped: a Ground Control-like tactics view over a real
// local bot match, and a key (Tab) that drops into the hero's own eyes and back. No orders, no
// selection, no dropship: it only shows how the engine draws a match from 15 to 70 m up.
//
// ?map=highline|landfall|tranquility|seraphfall  ?bots=24 (bots besides the hero, every class)
// ?look=pixel|classic and ?art= as the game reads them (options/pixel.ts); P switches in play.
// ?fog=<k> scales the map's fog density (below).
// Controls in the tactics view: WASD or the arrows or the window's edges pan, Q/E turn, the wheel
// zooms, the right button dragged turns and tilts, the left one dragged pans. The hero stands
// still meanwhile (his keys and mouse go to the camera). Tab: the hero's eyes, Tab again: back.
//
// perf-probe.ts grants the pointer lock without taking the pointer (the pause menu stays shut and
// the cursor is free for the edges) and counts the draw calls and vertices of each frame.
import '../perf-probe';
import { newRec, probe } from '../perf-probe';
import { eyeOf, pan, pitchOf, tilt, zoom } from './camera';
import { tacticalHud } from './hud';
import { createMarks } from './marks';
import type { Box, Rts } from './camera';
import {
  BASES_MARGIN,
  DRAG_TURN,
  EDGE,
  FOV_ADD,
  MARGIN,
  PAN,
  SHADOW_SPAN,
  START,
  SWITCH,
  TURN,
  ZOOM,
} from './data';
import { SUN_AREA } from '../../src/client/render/constants';
import { tinyFps } from '../../src/client/play/entry';
import { overview } from '../../src/client/play/frame/overview';
import { loadClasses } from '../../src/client/classes/kit';
import { loadWeapons } from '../../src/client/weapons/kit';
import { MAPS, mapKey } from '../../src/shared/maps';
import { Room } from '../../src/shared/room';
import type { Conn, SocketLike } from '../../src/shared/types';

const q = new URLSearchParams(location.search);
const map = mapKey(q.get('map') ?? undefined);
const bots = Math.max(0, Math.floor(+(q.get('bots') ?? 24)));
const def = MAPS[map];
// ?fog=0.4 scales the map's fog density for the visit (the renderer reads it once, at its start):
// seen from 40 to 70 m up through the whole of Highline's haze the city washes out. The room never
// reads the fog. The hero's eyes get the thinner fog too.
const fogScale = +(q.get('fog') ?? 1);
if (def.fog && fogScale !== 1) {
  def.fog = [def.fog[0], def.fog[1], def.fog[2], def.fog[3] * fogScale];
}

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
let tactics = true;

const room = new Room({ map, mode: 'ctf', bots: bots + 1, maxPlayers: bots + 1, botSkill: 4 });
const human = () => room.players().find(p => !p.bot);

overview.at = () => {
  if (!tactics) {
    return undefined;
  }
  const { pov, yaw, pitch } = eyeOf(cam);
  const area = Math.max(SUN_AREA, SHADOW_SPAN * cam.h);
  return { pov, yaw, pitch, fov: FOV_ADD, at: [cam.x, cam.y, cam.z], area };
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
overview.seen = (others, me) => marks.draw(overview.at!()!, others, me);

/** Puts the target on the hero (at the fights' level, so the zoom keeps its meaning). */
const onHero = () => {
  const p = human();
  if (p) {
    cam.x = Math.max(box.x0, Math.min(box.x1, p.state.x));
    cam.z = Math.max(box.z0, Math.min(box.z1, p.state.z));
  }
};

// ---- Input: taken at the window's capture, before the game's listeners on the document.
const held = new Set<string>();
/** Keys the game keeps in the tactics view: mute and the render switch. */
const PASS = new Set(['KeyM', 'KeyP']);
let buttons = 0;
let mouse: [number, number] | undefined;
const swallow = (e: Event) => {
  e.stopImmediatePropagation();
  e.preventDefault();
};
const toggle = () => {
  tactics = !tactics;
  held.clear();
  // The game lets go of what it held (input.ts release()), so the hero stops.
  window.dispatchEvent(new Event('blur'));
  if (tactics) {
    onHero();
  }
  tacticalHud(document.getElementById('game')!, tactics);
  if (!tactics) {
    marks.clear();
  }
};
window.addEventListener(
  'keydown',
  e => {
    if (e.code === SWITCH) {
      swallow(e);
      if (!e.repeat) {
        toggle();
      }
    } else if (tactics && !PASS.has(e.code)) {
      held.add(e.code);
      swallow(e);
    }
  },
  { capture: true },
);
window.addEventListener(
  'keyup',
  e => {
    held.delete(e.code);
    if (tactics && !PASS.has(e.code)) {
      swallow(e);
    }
  },
  { capture: true },
);
for (const type of ['mousedown', 'mouseup', 'click', 'contextmenu', 'dblclick']) {
  window.addEventListener(
    type,
    e => {
      const m = e as MouseEvent;
      if (type === 'mousedown' || type === 'mouseup') {
        buttons = m.buttons;
      }
      if (tactics || type === 'contextmenu') {
        swallow(e);
      }
    },
    { capture: true },
  );
}
window.addEventListener(
  'mousemove',
  e => {
    mouse = [e.clientX, e.clientY];
    if (!tactics) {
      return;
    }
    swallow(e);
    if (buttons & 2) {
      cam.yaw += e.movementX * DRAG_TURN;
      tilt(cam, e.movementY * DRAG_TURN);
    } else if (buttons & 1) {
      // The ground follows the cursor, about: a pixel is the height over the window's height.
      const k = (cam.h * 1.6) / innerHeight;
      pan(cam, -e.movementX * k, e.movementY * k, box);
    }
  },
  { capture: true },
);
window.addEventListener(
  'wheel',
  e => {
    if (tactics) {
      swallow(e);
      zoom(cam, Math.pow(ZOOM, e.deltaY / 100));
    }
  },
  { capture: true, passive: false },
);
document.addEventListener('mouseleave', () => (mouse = undefined));

let last = performance.now();
const tick = (now: number) => {
  requestAnimationFrame(tick);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!tactics) {
    return;
  }
  const on = (...codes: string[]) => (codes.some(c => held.has(c)) ? 1 : 0);
  let right = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft');
  let ahead = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown');
  if (mouse && !buttons) {
    right += (mouse[0] >= innerWidth - EDGE ? 1 : 0) - (mouse[0] <= EDGE ? 1 : 0);
    ahead += (mouse[1] <= EDGE ? 1 : 0) - (mouse[1] >= innerHeight - EDGE ? 1 : 0);
  }
  const step = PAN * cam.h * dt;
  if (right || ahead) {
    pan(cam, right * step, ahead * step, box);
  }
  cam.yaw += (on('KeyQ') - on('KeyE')) * TURN * dt;
};
requestAnimationFrame(tick);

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
  info.textContent = tactics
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
  tinyFps(box, { name: 'hero', map, mode: 'ctf', cast: false, voices: false, socket: sock });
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
  onHero();
  tacticalHud(box, tactics);
  document.title = 'READY';
};

/** For the picture script: the camera, the mode and where the players are. */
(window as unknown as { rts: unknown }).rts = {
  cam,
  box,
  set: (c: Partial<Rts>) => Object.assign(cam, c),
  tactics: (on: boolean) => on !== tactics && toggle(),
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
