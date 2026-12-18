// The page scripts/perf/ drives (never shipped): a real local match, as demo/main.ts starts one, whose
// room this page owns so that it can hold the own player at a fixed spot while the bots play on.
//
// Parameters: ?map=highline&bots=9 (CTF; 9 players: the own and one of each class a side, as the demo's 8 bots + 1: bots=8 would fill the room to 8 in all). Then `window.perf`:
//   begin()              starts the match; resolves when the world is drawn with the pointer locked
//   pin(spot)            holds the eye at `spot.eye` looking at `spot.at` (the game's own field of view),
//                        with `spot.runners` standing before it: [{ role, d, side, swing }] (d metres ahead
//                        of the eye, `side` metres to its right, running `swing` metres either way)
//   measure(secs)        a recording of the frames drawn in `secs`, as probe.ts's Rec
//   events()             a recording of the one-off events: a weapon switch, a kill and a death; in a
//                        survival room the creatures' (perf-horde.ts)
// `&mode=survival` is the room of the crawlers and the zombies: see perf-horde.ts.
// The own player is held by writing his state (and each runner's) into every snapshot the room is about
// to encode: the host is authoritative, so the client's view follows by the game's own prediction. His
// look is steered by the mouse events the game reads, to the spot's yaw and pitch.
import './perf-probe';
import { HORDE_BOTS, hordeEvents, loadHorde, muster } from './perf-horde';
import type { Runner } from './perf-horde';
import { newRec, probe, settled } from './perf-probe';
import type { Rec } from './perf-probe';
import { tinyFps } from '../src/client/play/entry';
import { loadClasses } from '../src/client/classes/kit';
import { loadWeapons } from '../src/client/weapons/kit';
import { MAX_PITCH } from '../src/shared/constants/core';
import { HP_MAX } from '../src/shared/constants/health';
import { rolesOf } from '../src/shared/kit';
import { MAPS, mapKey } from '../src/shared/maps';
import { eyeHeight } from '../src/shared/physics';
import { Room } from '../src/shared/room';
import { MODE } from '../src/shared/types';
import type { Conn, PlayerState, SocketLike } from '../src/shared/types';

type Vec3 = [number, number, number];
interface Spot {
  eye: Vec3;
  at: Vec3;
  runners?: Runner[];
}
interface Held {
  id: number;
  at: (t: number) => { x: number; y: number; z: number; vx: number; vz: number; yaw: number };
}
/** The room's mixed-in methods this page calls (src/shared/room/*.ts). */
interface Hacks {
  harm(foe: unknown, hp: number, by?: unknown): boolean;
  roster(): void;
  kit(p: unknown): unknown;
  place(id: number, team: number, others: PlayerState[], kit: unknown): PlayerState;
  players(): {
    info: { id: number; team: number; role: number };
    state: PlayerState;
    bot?: unknown;
  }[];
}

/** The mouse's radians a pixel (src/client/play/input.ts SENS, not exported). */
const SENS = 0.0025;
const q = new URLSearchParams(location.search);
const map = mapKey(q.get('map') ?? undefined);
const survival = q.get('mode') === 'survival';
const mode = survival ? 'survival' : 'ctf';
const bots = survival ? HORDE_BOTS : +(q.get('bots') ?? 9);
const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

let room: Room;
let me: Conn;
/** The own player's id once he is in. */
let mine = 0;
let spot: Spot | undefined;
let held: Held[] = [];
/** Ticks the own player is left to the game (his death plays out). */
let free = 0;
let steer = 0;
let glory = false;

const human = () => (room as unknown as Hacks).players().find(p => !p.bot);

/** Writes the held players into the state the snapshot is about to encode. */
const pin = () => {
  const all = (room as unknown as Hacks).players();
  const t = room.ticks / 60;
  if (spot) {
    const p = human();
    if (p && free-- <= 0) {
      const [ex, ey, ez] = spot.eye;
      const s = p.state;
      Object.assign(s, {
        x: ex,
        y: ey - eyeHeight({ mode: MODE.GROUND }),
        z: ez,
        vx: 0,
        vy: 0,
        vz: 0,
      });
      Object.assign(s, { mode: MODE.GROUND, ground: true, hp: HP_MAX, down: false, stun: 0 });
    }
  }
  for (const h of held) {
    const p = all.find(a => a.info.id === h.id);
    if (p) {
      const r = h.at(t);
      Object.assign(p.state, r, {
        vy: 0,
        pitch: 0,
        mode: MODE.GROUND,
        ground: true,
        hp: HP_MAX,
        down: false,
        stun: 0,
      });
    }
  }
  // A glory kill under way (src/shared/types.ts `exec`): noted, for the report's catch.
  if (!glory && all.some(p => p.state.exec)) {
    glory = true;
    probe.mark('glory');
  }
};

const forward = (yaw: number): [number, number] => [-Math.sin(yaw), -Math.cos(yaw)];
const lookOf = (s: Spot) => {
  const [dx, dy, dz] = [s.at[0] - s.eye[0], s.at[1] - s.eye[1], s.at[2] - s.eye[2]];
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
};

/** One bot made a `role` (his kit and place as a new match gives them) and held where `r` puts him. */
const hold = (id: number, r: Runner, eye: Vec3, yaw: number): Held => {
  const [fx, fz] = forward(yaw);
  const [rx, rz] = [-fz, fx];
  const foot = eye[1] - eyeHeight({ mode: MODE.GROUND });
  const w = (2 * Math.PI) / 4;
  return {
    id,
    at: t => {
      const lateral = r.side + r.swing * Math.sin(w * t + id);
      const v = r.swing * w * Math.cos(w * t + id);
      // Facing the way he runs.
      return {
        x: eye[0] + fx * r.d + rx * lateral,
        y: foot,
        z: eye[2] + fz * r.d + rz * lateral,
        vx: rx * v,
        vz: rz * v,
        yaw: v ? Math.atan2(-rx * v, -rz * v) : yaw,
      };
    },
  };
};

const arrange = (s: Spot) => {
  const hacks = room as unknown as Hacks;
  const def = MAPS[map];
  const { yaw } = lookOf(s);
  const roles = rolesOf(def);
  const runners = s.runners ?? [];
  const crew = survival ? muster(room, runners) : hacks.players().filter(p => p.bot);
  held = runners.map((r, i) => {
    const p = crew[i];
    const role = r.role ?? roles[i % roles.length];
    if (p.info.role !== role) {
      p.info = { ...p.info, role };
      const { shots, hits } = p.state;
      p.state = { ...hacks.place(p.info.id, p.info.team, [], hacks.kit(p)), shots, hits };
    }
    return hold(p.info.id, r, s.eye, yaw);
  });
  hacks.roster();
};

/** The game's canvas: tinyFps() mounts it in a shadow root of an element inside the container. */
const canvasOf = () => {
  const box = document.getElementById('game')!;
  for (const el of [box, ...box.querySelectorAll('*')]) {
    const c = el.shadowRoot?.querySelector('canvas');
    if (c) {
      return c;
    }
  }
  return undefined;
};

const settle = (ms: number) => new Promise(r => setTimeout(r, ms));

const begin = async () => {
  await Promise.all([loadClasses(), loadWeapons(), survival && loadHorde()]);
  room = new Room({ map, mode, bots, botSkill: 4 });
  // The host's tab socket as src/local/index.ts makes it: the room answers in a microtask.
  const deliver = (data: string | ArrayBuffer) => sock.onmessage?.({ data });
  me = { send: data => queueMicrotask(() => deliver(data)) };
  const sock: SocketLike = {
    binaryType: 'arraybuffer',
    onopen: null,
    onclose: null,
    onmessage: null,
    send: data => room.receive(me, data),
    close: () => room.stop(),
  };
  room.connect(me);
  // The room's own snapshot builds ctf.wire() after taking the players by reference: the hook is the
  // last place to write them before they are encoded.
  const wire = room.ctf.wire.bind(room.ctf);
  room.ctf.wire = () => {
    pin();
    return wire();
  };
  room.start();
  const t0 = performance.now();
  tinyFps(document.getElementById('game')!, {
    name: 'perf',
    map,
    mode,
    cast: false,
    voices: false,
    socket: sock,
    // Chrome runs uncapped (scripts/perf/run.mjs): its frames have no refresh period to pace on, and
    // the game's fall-back to 60 fps after missed frames held Fine at ~24 ms a frame for 15 s at a
    // time, the "two regimes" (2026-12-18).
    pacing: false,
  });
  // Open, asynchronously like a WebSocket (src/local/index.ts).
  setTimeout(() => sock.onopen?.());
  // The lock is granted as soon as the game's canvas exists: no pause menu.
  while (!canvasOf()) {
    await settle(50);
  }
  canvasOf()!.requestPointerLock();
  // The game is on when the room has the player and a hundred frames have been drawn under the lock.
  while (!human() || probe.drawn < 100) {
    await settle(100);
  }
  mine = human()!.info.id;
  steer = window.setInterval(look, 8);
  return { ms: probe.firstDraw - t0, timer: probe.timer, map, id: mine };
};

/** Turns the own look toward the spot's with the mouse events the game reads. */
const look = () => {
  const p = human();
  if (!spot || !p) {
    return;
  }
  const want = lookOf(spot);
  const dy = wrapPi(want.yaw - p.state.yaw);
  const dp = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, want.pitch)) - p.state.pitch;
  if (Math.abs(dy) < 0.002 && Math.abs(dp) < 0.002) {
    return;
  }
  document.dispatchEvent(
    new MouseEvent('mousemove', { movementX: (-dy / SENS) * 0.5, movementY: (-dp / SENS) * 0.5 }),
  );
};

const recording = async (secs: number, run?: () => Promise<void>): Promise<Rec> => {
  glory = false;
  const rec = newRec();
  probe.rec = rec;
  await (run ? run() : settle(secs * 1000));
  probe.rec = undefined;
  await settled();
  return rec;
};

/** At `s` seconds into the recording, calls `fn` and marks it. */
const at = async (since: number, s: number, name: string, fn: () => void) => {
  await settle(Math.max(0, s * 1000 - (performance.now() - since)));
  probe.mark(name);
  fn();
};

const creatureEvents = (): Promise<Rec> => {
  const { eye, at } = spot!;
  const { yaw } = lookOf(spot!);
  return recording(0, () =>
    hordeEvents({
      room,
      arrange: runners => {
        arrange({ eye, at, runners });
        return held.map(h => room.players().find(p => p.info.id === h.id)!);
      },
      stand: (id, r) => held.push(hold(id, r, eye, yaw)),
      release: id => (held = held.filter(h => h.id !== id)),
    }),
  );
};

const events = (): Promise<Rec> =>
  recording(7, async () => {
    const since = performance.now();
    const hacks = room as unknown as Hacks;
    const canvas = canvasOf()!;
    // The wheel turns to the next weapon he has (input.ts), fists included.
    await at(since, 1.5, 'switch', () =>
      canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true, composed: true })),
    );
    // The own player puts down a bot that is not held before the camera.
    await at(since, 3, 'kill', () => {
      const me = human()!;
      const prey = hacks
        .players()
        .find(p => p.bot && !held.some(h => h.id === p.info.id) && !p.state.down);
      if (prey) {
        hacks.harm(prey, Infinity, me);
      }
    });
    // His own death: left to the game for two seconds (the kill camera, the fall), then held again.
    await at(since, 4.5, 'death', () => {
      free = 120;
      hacks.harm(human(), Infinity);
    });
    await settle(Math.max(0, 7000 - (performance.now() - since)));
  });

(window as unknown as { perf: unknown }).perf = {
  begin,
  pin: (s: Spot) => {
    spot = s;
    arrange(s);
    return settle(1500);
  },
  measure: (secs: number) => recording(secs),
  /** Where the start stands (for a hang): the canvas, the lock, the frames drawn, the room's players. */
  state: () => ({
    canvas: !!canvasOf(),
    lock: !!probe.lock,
    drawn: probe.drawn,
    timer: probe.timer,
    players: room ? (room as unknown as Hacks).players().length : -1,
    human: !!(room && human()),
    ticks: room?.ticks ?? -1,
  }),
  events: survival ? creatureEvents : events,
  stop: () => {
    clearInterval(steer);
    room?.stop();
  },
};
document.title = 'READY';
