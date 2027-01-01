// The page scripts/perf/ drives (never shipped): a real local match, as demo/main.ts starts one, whose
// room this page owns so that it can hold the own player at a fixed spot while the bots play on.
//
// Parameters: ?map=highline&bots=9 (CTF; 9 players: the own and one of each class a side, as the demo's 8 bots + 1: bots=8 would fill the room to 8 in all). Then `window.perf`:
//   begin()              starts the match; resolves when the world is drawn with the pointer locked
//   pin(spot)            holds the eye at `spot.eye` looking at `spot.at` (the game's own field of view),
//                        with `spot.runners` standing before it: [{ role, d, side, swing }] (d metres ahead
//                        of the eye, `side` metres to its right, running `swing` metres either way; with
//                        `attack: 'saber'` facing the eye and cutting with the katana on and on); with
//                        `spot.ship`, the own player at a ship's stick, the ship hovering at the eye
//   measure(secs)        a recording of the frames drawn in `secs`, as probe.ts's Rec
//   events()             a recording of the one-off events: a weapon switch, a kill and a death; in a
//                        survival room the creatures' (perf-horde.ts)
//   monkey(o), monkeyPoll(), monkeyShot(), monkeyEnd()   the monkey test (perf-monkey.ts): seeded inputs, frame drops
//   count(frames)        with &counters=1 only: the GPU work of the next `frames` frames, summed
// `&counters=1` freezes the page (perf-freeze.ts): a fixed seed, a clock that moves a frame per step,
// the room ticked in step with it, so that a spot's draws, vertices, programs and uploads are the
// same at every run (scripts/perf/counters.mjs). Its settling frames are counted but not drawn.
// `&mode=survival` is the room of the crawlers and the zombies: see perf-horde.ts.
// The own player is held by writing his state (and each runner's) into every snapshot the room is about
// to encode: the host is authoritative, so the client's view follows by the game's own prediction. His
// look is steered by the mouse events the game reads, to the spot's yaw and pitch.
import './perf-freeze';
import './perf-probe';
import { escapeOf, guide } from './perf-caves';
import { infiltrationOf, keeper } from './perf-fort';
import { monkey } from './perf-monkey';
import { poseAt } from './perf-tour';
import type { Moving } from './perf-tour';
import { breathe, frozen, step, wait } from './perf-freeze';
import { HORDE_BOTS, hordeEvents, loadHorde, muster } from './perf-horde';
import type { Runner } from './perf-horde';
import { newRec, probe, settled } from './perf-probe';
import type { Rec } from './perf-probe';
import { tinyFps } from '../src/client/play/entry';
import type { ClassKey } from '../src/client/catalog';
import { loadClasses } from '../src/client/classes/kit';
import { loadGlory } from '../src/client/glory/kit';
import { loadWeapons } from '../src/client/weapons/kit';
import { MAX_PITCH, TICK_HZ } from '../src/shared/constants/core';
import { HP_MAX } from '../src/shared/constants/health';
import { rolesOf } from '../src/shared/kit';
import { VEHICLE } from '../src/shared/constants/core';
import { BOSSES, BOSS_KINDS } from '../src/shared/boss/kinds';
import { CAVES_MAP } from '../src/shared/caves/data';
import { loadRevolt } from '../src/shared/revolt/load';
import { REVOLT_MAP } from '../src/shared/uprising/data';
import { loadCavesHost } from '../src/shared/room/caves/load';
import { ARENAS, MAPS, mapKey, mapOf } from '../src/shared/maps';
import { loadGenerators } from '../src/shared/gen/load';
import type { WorldDef } from '../src/shared/world';
import { CHAMPION_RANKS } from '../src/client/conquest/data';
import { PROFILE_KEY } from '../src/client/profile/data';
import { RANK_MAX, XP_RANKS } from '../src/shared/rank/data';
import { modeOf } from '../src/shared/mode';
import { eyeHeight } from '../src/shared/physics';
import { Room } from '../src/shared/room';
import { board } from '../src/shared/rover/seats';
import { SHIP } from '../src/shared/ship/constants';
import { KEY, MODE, NOBODY } from '../src/shared/types';
import type { Conn, Input, PlayerState, Rover, SocketLike } from '../src/shared/types';

type Vec3 = [number, number, number];
interface Spot extends Moving {
  eye: Vec3;
  at: Vec3;
  runners?: Runner[];
  /** The own player at a ship's stick, the ship's centre held at `eye`, its nose toward `at`. */
  ship?: boolean;
}
/** A bot's mind (src/shared/bot/): the one method this page wraps for a runner that attacks. */
interface Mind {
  think(...a: unknown[]): Input;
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
  rovers: Rover[];
}

/** The mouse's radians a pixel (src/client/play/input.ts SENS, not exported). */
const SENS = 0.0025;
const q = new URLSearchParams(location.search);
const map = mapKey(q.get('map') ?? undefined);
const survival = q.get('mode') === 'survival';
// `&mode=escort` plays escort's VIP (shared/vip/), for its pictures.
// `&mode=<any GameMode>` plays that mode (--game); `&champion=1` sets Rules.champion as conquest does (--champion).
const mode = survival ? 'survival' : modeOf(q.get('mode'));
// `&rank=<n>` plays a ranked room (Rules.ranked, as conquest does) where the player and every bot are
// rank n: each wears its armour (--rank). The player's rank is read from the profile's XP at the join.
const rank = Math.min(RANK_MAX, Math.max(0, Math.floor(+(q.get('rank') ?? 0))));
// The night infiltration (perf-fort.ts): ranked as conquest's, so its player is set to rank 1 without --rank,
// whatever XP an earlier play of the same Chrome profile left.
const fort = infiltrationOf(map, mode, {
  holder: q.get('holder'),
  role: q.get('role'),
  seed: +(q.get('seed') ?? 0),
});
// The caves, the conquest's first level (perf-caves.ts): ranked too, from rank 1.
const escape = escapeOf(map, mode, q.get('role'));
/** Leads the player through the caves' six parts. */
let course: ReturnType<typeof guide> | undefined;
if (rank || fort || escape) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify({ xp: XP_RANKS[(rank || 1) - 1] }));
}
// `&generated=<seed>` plays the map drawn from that seed, as conquest's lesser territories do (Rules.seed,
// TinyFpsOptions.seed; --generated): the generators' chunk loads first, derive() makes the spots.
const seedText = q.get('generated');
const seed = seedText === null ? undefined : Math.floor(+seedText);
/** Keeps the infiltration going, and its player in the yard. */
const keep = fort && keeper(+(q.get('seed') ?? 0));
/** The world played: the hand-made one, or the generated one once begin() has drawn it. */
let def: WorldDef = MAPS[map] ?? ARENAS[map];
const bots = survival ? HORDE_BOTS : +(q.get('bots') ?? 9);
// `--maps landfall --game boss` plays the Jarl in his den, `--maps highline` the Dreadnought in its
// yard; the Dictator's fight is the palace's.
const boss =
  mode == 'boss' ? BOSS_KINDS.find(k => k != 'dictator' && BOSSES[k].map == map) : undefined;
const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

let room: Room;
let me: Conn;
/** The own player's id once he is in. */
let mine = 0;
let spot: Spot | undefined;
/** The room's tick when the spot was pinned: its motion (perf-tour.ts) counts from there. */
let since = 0;
/** The spot's pose now. */
const now = () => poseAt(spot!, (room.ticks - since) / 60);
let held: Held[] = [];
/** Ticks the own player is left to the game (his death plays out). */
let free = 0;
let steer = 0;
let glory = false;
/** The ship the own player is held in at a `ship` spot. */
let craft: Rover | undefined;
/** The minds this page wrapped for an attack, to give back their own think() at the next spot. */
let minds: [Mind, Mind['think']][] = [];

const human = () => (room as unknown as Hacks).players().find(p => !p.bot);

/** Writes the held players into the state the snapshot is about to encode. */
const pin = () => {
  const all = (room as unknown as Hacks).players();
  const t = room.ticks / 60;
  if (spot) {
    const p = human();
    const pinned = !!p && free-- <= 0;
    if (pinned && craft) {
      fly(p.state, craft);
    } else if (pinned) {
      const { eye, v } = now();
      const s = p.state;
      Object.assign(s, {
        x: eye[0],
        y: eye[1] - eyeHeight({ mode: MODE.GROUND }),
        z: eye[2],
        vx: v[0],
        vy: 0,
        vz: v[2],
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

/**
 * The own player at the ship's stick, the ship at the spot's eye (moving along its path, perf-tour.ts)
 * with its nose on the look (pitch within the ship's), so that each run flies the same: between two
 * snapshots the stick's input with no key held lets it hover (pilot()).
 */
const fly = (s: PlayerState, r: Rover) => {
  const pose = now();
  const { yaw, pitch } = lookOf(pose);
  const [x, y, z] = pose.eye;
  const [vx, vy, vz] = pose.v;
  Object.assign(r, { x, y, z, vx, vy, vz, roll: 0, wy: 0, wp: 0, wr: 0, steer: 0 });
  Object.assign(r, { yaw: turn(yaw), pitch: Math.max(-SHIP.PMAX, Math.min(SHIP.PMAX, pitch)) });
  Object.assign(r, { hp: VEHICLE.HP, wreck: 0, rider: NOBODY });
  if (r.driver !== s.id || s.mode !== MODE.RIDE) {
    // A bot that took the seat is put off it by the room's own seats() next step.
    r.driver = NOBODY;
    board(s, r, 0);
  }
  Object.assign(s, { hp: HP_MAX, down: false, stun: 0, vx, vy, vz });
};

/** An angle in [0, 2π), as a yaw is kept. */
const turn = (a: number) => a - 2 * Math.PI * Math.floor(a / (2 * Math.PI));
const forward = (yaw: number): [number, number] => [-Math.sin(yaw), -Math.cos(yaw)];
const lookOf = (s: { eye: Vec3; at: Vec3 }) => {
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
        // One who attacks faces the eye.
        yaw: v ? Math.atan2(-rx * v, -rz * v) : r.attack ? turn(yaw + Math.PI) : yaw,
      };
    },
  };
};

/**
 * The cut a bot that attacks starts each time his katana is ready: across from the left, from the
 * right, then down from above (no key), in turn (src/shared/types.ts CUT: the keys held as FIRE starts it).
 */
const CUT_KEYS = [KEY.LEFT, KEY.RIGHT, 0];

/** Wraps `p`'s mind so that, whatever it thinks, he faces `face` and attacks as `how` says (Runner.attack). */
const attack = (p: { state: PlayerState; bot?: unknown }, face: number, how: 'saber' | 'fire') => {
  const mind = p.bot as Mind;
  const own = mind.think;
  minds.push([mind, own]);
  let n = 0;
  let tick = 0;
  mind.think = (...a: unknown[]) => {
    const i = own.apply(mind, a);
    // The katana: FIRE pressed for one step when the last cut is over, a fresh cut, never a charge
    // held at its top. Else FIRE held 20 ticks of 30.
    const ready = !p.state.swing;
    const keys =
      how === 'saber'
        ? KEY.BLADE | (ready ? KEY.FIRE | CUT_KEYS[n++ % CUT_KEYS.length] : 0)
        : tick++ % 30 < 20
          ? KEY.FIRE
          : 0;
    return { ...i, keys, yaw: face, pitch: 0 };
  };
};

const arrange = (s: Spot) => {
  const hacks = room as unknown as Hacks;
  const { yaw } = lookOf(s);
  const roles = rolesOf(def);
  const runners = s.runners ?? [];
  for (const [mind, own] of minds) {
    mind.think = own;
  }
  minds = [];
  if (craft && !s.ship) {
    // Off the ship: the room's seats() puts him back on foot, and pin() on the spot.
    craft.driver = NOBODY;
  }
  craft = s.ship ? hacks.rovers.find(r => r.ship) : undefined;
  const bots = survival ? muster(room, runners) : hacks.players().filter(p => p.bot);
  // One who attacks is a foe of the own player's, so his cuts land as a fight's do.
  const mine = human()?.info.team;
  const crew = runners.some(r => r.attack)
    ? [...bots.filter(p => p.info.team !== mine), ...bots.filter(p => p.info.team === mine)]
    : bots;
  held = runners.map((r, i) => {
    const p = crew[i];
    const role = r.role ?? roles[i % roles.length];
    if (p.info.role !== role) {
      p.info = { ...p.info, role };
      const { shots, hits } = p.state;
      p.state = { ...hacks.place(p.info.id, p.info.team, [], hacks.kit(p)), shots, hits };
    }
    if (r.attack && p.bot) {
      attack(p, turn(yaw + Math.PI), r.attack);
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

const settle = (ms: number) => wait(ms);

/** Host ticks run by the frozen page's steps, and the steps taken. */
let ticked = 0;
let steps = 0;
/** One frame of the frozen page, with the host's ticks due by its clock. */
const frame = () =>
  step(() => {
    steps++;
    for (; ticked < Math.floor((steps * TICK_HZ) / 60); ticked++) {
      room.tick();
    }
  });
/** Waits `ms` real milliseconds, or one frame when the page is frozen. */
const pause = (ms: number) => (frozen ? frame() : settle(ms));

/**
 * The lazy chunks a match imports, loaded before it starts when the page is frozen: one that arrived a
 * frame later on one run than on another would change what the next frames draw. A lazy glob, not
 * import(): a reference tree without one of them still builds (as had.ts).
 */
const CHUNKS = import.meta.glob([
  '../src/client/render/pixel/pixel.ts',
  '../src/client/vehicle/targeting.ts',
  '../src/client/profile/hud.ts',
  '../src/client/marks/index.ts',
]);
/** Each map's own scenery chunk (its scenery.ts load()). */
const SCENERY = import.meta.glob([
  '../src/client/highline/highline.ts',
  '../src/client/moonscape/tranquility.ts',
  '../src/client/landfall/landfall.ts',
  '../src/client/seraph/seraphfall.ts',
  '../src/client/palace/palace.ts',
  '../src/client/fort/fort.ts',
  '../src/client/caves/caves.ts',
  '../src/client/revolt/revolt.ts',
]);
const OWN: Record<string, string> = {
  highline: 'highline/highline',
  tranquility: 'moonscape/tranquility',
  landfall: 'landfall/landfall',
  seraphfall: 'seraph/seraphfall',
  palace: 'palace/palace',
  fort: 'fort/fort',
  caves: 'caves/caves',
  revolt: 'revolt/revolt',
};
const preload = (key: string) =>
  Promise.all(
    [...Object.values(CHUNKS), SCENERY[`../src/client/${OWN[key]}.ts`]]
      .filter(Boolean)
      .map(load => load()),
  );

/**
 * The spots of a generated map (--generated), from its world: `over` a high view of the middle between
 * the flags, `busy` the middle itself, where the bots meet; each goes out and back (perf-tour.ts) so no
 * camera holds a wall.
 */
const derive = (
  w: WorldDef,
): Record<string, { eye: Vec3; at: Vec3; move: { eye: Vec3; at: Vec3 } }> => {
  const [r, b] = w.teams.map(t => t.base);
  const cx = (r[0] + b[0]) / 2;
  const cz = (r[2] + b[2]) / 2;
  const under = w.brushes.filter(
    k => k.min[0] <= cx && cx <= k.max[0] && k.min[2] <= cz && cz <= k.max[2],
  );
  const ground = under.length ? Math.max(...under.map(k => k.max[1])) : (r[1] + b[1]) / 2;
  const roof = Math.max(...w.brushes.map(k => k.max[1]), ground);
  const axis = Math.hypot(b[0] - r[0], b[2] - r[2]) || 1;
  const ux = (b[0] - r[0]) / axis;
  const uz = (b[2] - r[2]) / axis;
  const reach = Math.min(20, axis / 4);
  const high = roof + 30;
  return {
    over: {
      eye: [cx, high, cz + 45],
      at: [cx, ground, cz],
      move: { eye: [cx + 45, high, cz], at: [cx, ground, cz] },
    },
    busy: {
      eye: [cx - ux * reach, ground + 2, cz - uz * reach],
      at: [cx + ux * reach, ground + 1, cz + uz * reach],
      move: {
        eye: [cx + ux * reach, ground + 2, cz + uz * reach],
        at: [cx - ux * reach, ground + 1, cz - uz * reach],
      },
    },
  };
};

const begin = async () => {
  await Promise.all([
    loadClasses(),
    loadWeapons(),
    loadGlory(),
    survival && loadHorde(),
    frozen && preload(map),
  ]);
  probe.dry = frozen;
  if (seed !== undefined) {
    await loadGenerators();
    def = mapOf(map, mode, seed);
    if (def === MAPS[map]) {
      throw new Error(`no generated ${map} for seed ${seed}`);
    }
  } else {
    if (map === CAVES_MAP) {
      await loadCavesHost();
    }
    if (map === REVOLT_MAP) {
      await loadRevolt();
    }
    // The map's variant in this mode (Landfall in 'assault' is the BEACHHEAD), as the room and the client build it.
    def = mapOf(map, mode, undefined, boss);
  }
  room = new Room(
    {
      map,
      mode,
      bots,
      ...(seed === undefined ? {} : { seed }),
      boss,
      botSkill: 4,
      ...(q.get('champion') === '1' ? { champion: CHAMPION_RANKS } : {}),
      ...fort?.rules,
      ...escape?.rules,
      ...(rank ? { ranked: true, botRankSpread: [0] } : {}),
    },
    def,
  );
  // `&defend=1` (--defend): the own team, red, defends the landing's first round, behind the bunkers.
  if (room.ctf.assault && q.get('defend') === '1') {
    Object.assign(room.ctf.assault, { first: 1, attack: 1 });
  }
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
    keep?.(room, human()?.state);
    pin();
    return wire();
  };
  course = escape && guide(room);
  if (!frozen) {
    room.start();
  }
  const t0 = performance.now();
  tinyFps(document.getElementById('game')!, {
    name: 'perf',
    map,
    // `&role=<class>`: the class the own player joins as (--role).
    ...(q.get('role') ? { role: q.get('role') as ClassKey } : {}),
    ...(seed === undefined ? {} : { seed }),
    mode,
    boss,
    ...fort?.client,
    ...escape?.client,
    cast: false,
    voices: false,
    socket: sock,
    // ?pacing=1 (the monkey's default, under vsync, as players play) leaves it on. Else Chrome runs
    // uncapped (scripts/perf/run.mjs): its frames have no refresh period to pace on, and
    // the game's fall-back to 60 fps after missed frames held Fine at ~24 ms a frame for 15 s at a
    // time, the "two regimes" (2026-12-18).
    pacing: q.get('pacing') === '1',
  });
  // Open, asynchronously like a WebSocket (src/local/index.ts).
  setTimeout(() => sock.onopen?.());
  // The lock is granted as soon as the game's canvas exists: no pause menu.
  while (!canvasOf()) {
    await pause(50);
  }
  // Frozen, the clock stands still until the match's own import() of its chunks have settled, before each
  // frame up to the first drawn: they settle on real tasks even once loaded, and the loading bar waits for
  // them. An import added elsewhere opened it a frame earlier, and every count moved (2026-12-29).
  while (frozen && !probe.drawn) {
    canvasOf()!.requestPointerLock();
    await preload(map);
    await breathe();
    await frame();
  }
  canvasOf()!.requestPointerLock();
  // The game is on when the room has the player and a hundred frames have been drawn under the lock.
  while (!human() || probe.drawn < (frozen ? SETTLE : 100)) {
    await pause(100);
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
  const want = lookOf(now());
  const dy = wrapPi(want.yaw - p.state.yaw);
  const dp = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, want.pitch)) - p.state.pitch;
  if (Math.abs(dy) < 0.002 && Math.abs(dp) < 0.002) {
    return;
  }
  document.dispatchEvent(
    new MouseEvent('mousemove', { movementX: (-dy / SENS) * 0.5, movementY: (-dp / SENS) * 0.5 }),
  );
};

/** Frames the frozen page plays after the start and after each pin before it counts (1 s). */
const SETTLE = 60;

/** The GPU work of the next `frames` frames, summed: the frozen page's counters (scripts/perf/counters.mjs). */
const count = async (frames: number) => {
  if (!frozen) {
    throw new Error('count() needs &counters=1');
  }
  const rec = newRec();
  probe.dry = false;
  probe.rec = rec;
  for (let i = 0; i < frames; i++) {
    await frame();
  }
  probe.rec = undefined;
  probe.dry = true;
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  return {
    frames: rec.draws.length,
    draws: sum(rec.draws),
    verts: sum(rec.verts),
    programs: sum(rec.programs),
    bytes: sum(rec.bytes),
    textures: sum(rec.textures),
  };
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

const monkeyRun = monkey({
  room: () => room,
  human,
  canvas: canvasOf,
  goal: () => course?.goal(),
});

(window as unknown as { perf: unknown }).perf = {
  begin,
  /**
   * The monkey test (perf-monkey.ts): monkey({ seed, secs, from?, to? }), then poll(), shot() and end().
   * `length`: the whole play's seconds, of which a replay plays the first `secs` (perf-caves.ts).
   */
  monkey: (o: Parameters<typeof monkeyRun.monkey>[0] & { length?: number }) => {
    course?.start(o.length ?? o.secs);
    return monkeyRun.monkey(o);
  },
  monkeyPoll: monkeyRun.poll,
  monkeyShot: monkeyRun.shot,
  monkeyEnd: monkeyRun.end,
  pin: async (s: Spot) => {
    spot = s;
    since = room.ticks;
    arrange(s);
    if (!frozen) {
      return settle(1500);
    }
    for (let i = 0; i < SETTLE; i++) {
      await frame();
    }
  },
  derive: () => derive(def),
  measure: (secs: number) => recording(secs),
  count,
  /** Where the start stands (for a hang): the canvas, the lock, the frames drawn, the room's players. */
  state: () => ({
    canvas: !!canvasOf(),
    lock: !!probe.lock,
    drawn: probe.drawn,
    timer: probe.timer,
    players: room ? (room as unknown as Hacks).players().length : -1,
    human: !!(room && human()),
    at: room && human()?.state,
    sneak: room && { ...room.ctf.sneak?.wire(room.world.weak) },
    roles: room && (room as unknown as Hacks).players().map(p => p.info.role),
    ticks: room?.ticks ?? -1,
  }),
  events: survival ? creatureEvents : events,
  stop: () => {
    clearInterval(steer);
    room?.stop();
  },
};
document.title = 'READY';
