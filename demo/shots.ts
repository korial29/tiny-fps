// The page scripts/shots/ drives (never shipped): one renderer, one fixed-size canvas, and
// `window.shots` to place a camera and read the picture back. Built from the game's own renderer.
//
// Parameters:
//   cfg={...}   JSON: { map, role, body, color, set, w, h, move, kind }. `kind` (crawler, zombie)
//               draws the runner as survival draws that kind (src/client/survival/crawler/);
//               `latch` puts a crawler on his face from the reset, its lock running down; `feast`
//               a xenomorph on him, a metre on his right: the first-person cameras then look as
//               the victim's eyes do in a match (play/victim/). `role` puts one runner high over the map
//               (as turntable.html); without it the map is drawn empty. `set` is PlayerState fields.
//               `move` plays a pose-report move (src/client/pose/report/moves.ts) with the real
//               physics in its yard, which is then the map drawn: a vault, a slide, a climb.
//               `keys` plays a key script on the spot with the real weapon step (src/shared/gun.ts):
//               [[KEY name, from s, to s], ...] from the reset, held over that span, as a weapon's
//               cycle (["FIRE", 1, 2.5] draws a bow, holds it and looses at 2.5 s).
//               `zap` { foe }: a foe (another team's marine) that many metres ahead of the runner, and
//               while the runner's `zapping` is set his Tesla gun's bolt on him as a match draws it
//               `hits` instead fires the pistol (the laser rifle with `rifle`) at the foe: [second, metres to the right of his
//               middle as seen] each, with the flash, the splash, his jolt and the own kick
//               (the tracer, its lights, the hold growing over LINK_RAMP ticks, a branch's strike).
//               `pin` names a fixed pose laid over the runner (shots-pins.ts): a body posed for a
//               picture traced by scripts/art/.
//               `pixel` draws in the pixel-art mode (Renderer.pixel(), src/client/render/pixel/).
//
// window.shots:
//   reset(set?, speed?)       the runner back at his place; `speed` m/s makes him run on (0: on the spot)
//   fps(n)                    the fake clock's step, 1/n s (60 by default)
//   render(cam, steps)        `steps` frames of the clock's step on the fake clock, then the picture as a PNG data URL
//   cam is { orbit: { away, fov, deg, eye, at, zoom, level, aside } } round the runner (as the
//   turntable's views; `level` keeps the height of a played move's start; `aside` moves it and its
//   aim that many metres to his right),
//   or { eye: [x, y, z], at: [x, y, z], fov, turn } anywhere in the map; fov in degrees; `turn` plays
//   the first person's mouse script (TURNS) on that look;
//   or { fp: { pitch, fov, turn, sway, aim } }: his own eyes, his own body drawn as in a match (pitch in
//   radians). `turn` plays a fixed mouse script from the reset (TURNS: a flick left, one right, one
//   up, one down, each followed by a stop); `sway: false` draws the hands with no inertia on it;
//   `aim: [yaw, pitch]` (degrees, yaw positive to the left) turns the eye alone, his body posed on
//   the look still: a close-up on his hands as his own eyes see them.
//   `bare` leaves his own body out: the world alone, as a mask of the hands (scripts/shots/pops.mjs).
//   Any camera may add `fly: [right, up, ahead]`: a bomb tumbling in flight there, metres from the
//   runner's feet in his frame (as a ninja's in the air, beams/tracer.ts solids()), and
//   `then: [seconds, set]`: PlayerState fields set that long after the reset (a weapon switched),
//   `see` a vision on its frames and `fx` smoke bombs and explosions in a `zap` scene (shots-types.ts Fly).
// A fake clock (performance.now, Date.now) is advanced 1/60 s a frame by hand: every picture is the
// same from run to run, gaits never reset, and headless Chrome is not rushed by requestAnimationFrame.
import { PORTRAIT, createRenderer, decor } from '../src/client/render';
import type { Pieces } from '../src/client/render/store';
import type { Shot } from '../src/client/render';
import { RIFLE_CLIP } from '../src/shared/constants/guns';
import { warmHunter } from '../src/client/soldier/hunter';
import { MAPS, mapOf } from '../src/shared/maps';
import { loadGenerators } from '../src/shared/gen/load';
import { highlineOf } from '../src/shared/gen/highline';
import { moonOf } from '../src/shared/gen/moon';
import { beachOf } from '../src/shared/gen/beach';
import { seraphOf } from '../src/shared/gen/seraph';
import { build } from '../src/shared/world';
import { park } from '../src/shared/rover/park';
import { spawn, STILL } from '../src/shared/physics';
import { KITS, ROLE } from '../src/shared/kit';
import type { PlayerState } from '../src/shared/types';
import { loadClasses } from '../src/client/classes/kit';
import { arms, loadWeapons } from '../src/client/weapons/kit';
import { MOVES } from '../src/client/pose/report/moves';
import { yard } from '../src/client/pose/report/yard';
import { withKit } from './shots-kit';
import { SQUAD_COLORS, cutFor, squadOf } from './shots-squad';
import { DOM_SHOT, createChampion } from './shots-champion';
import { RANK_MAX } from '../src/shared/rank/data';
import { pinOf } from './shots-pins';
import { crown } from './shots-boss';
import { TICK_HZ } from '../src/shared/constants/core';
import { bargeSpot, phaseOf } from '../src/shared/assault';
import { createGunShots } from './shots-gun';
import { eyeHeight, move as physics } from '../src/shared/physics';
import { onWire } from '../src/shared/protocol/input';
import { step as weapon } from '../src/shared/gun';
import { KEY } from '../src/shared/types';
import { createSway } from '../src/client/play/sway/sway';
import { createEffects } from '../src/client/play/effects';
import { tumbling } from '../src/client/ninja/bomb/fuse';
import { createRocketFx } from '../src/client/rocket/fx';
import { createTracer } from '../src/client/beams';
import { basis } from '../src/client/mesh';
import type { Out } from '../src/client/verts';
import { beam } from '../src/shared/rail';
import { LINK_RAMP } from '../src/shared/tesla/link';
import { LEHMER, lehmer } from '../src/shared/maths/rng';
import { createKillCam } from '../src/client/play/killcam';
import { GLORY_TICKS } from '../src/shared/constants/health';

import type { Cam, Config, Fly, Vec3 } from './shots-types';
import {
  KIND,
  LATCH_NEAR,
  RISE,
  RISE_STEP,
  ZOMBIE_RISE,
  createDeathCam,
  killerOf,
  loadBrood,
  setKin,
  victimShot,
  zombieKit,
} from './shots-survival';

await Promise.all([loadClasses(), loadWeapons(), loadBrood?.()]);

const cfg: Config = JSON.parse(new URLSearchParams(location.search).get('cfg') ?? '{}');
if (!KIND) {
  // A tree from before the crawlers draws the runner alone.
  cfg.kind = cfg.latch = cfg.rise = undefined;
}
let now = 50_000;
performance.now = () => now;
Date.now = () => now;

const ROLES: Record<string, number> = {
  marine: ROLE.MARINE,
  ninja: ROLE.NINJA,
  astro: ROLE.ASTRONAUT,
  xeno: ROLE.XENO,
  hunter: ROLE.HUNTER,
};
/** The `zap` foe's class. */
const foeRole = ROLES[cfg.zap?.role ?? ''] ?? ROLE.MARINE;
let role = cfg.role === undefined ? undefined : (ROLES[cfg.role] ?? ROLE.MARINE);
const mapKey = cfg.map ?? (role === ROLE.ASTRONAUT ? 'tranquility' : 'highline');
let body = cfg.body ?? 0;
const color = cfg.color ?? '#e23b3b';
const [w, h] = [cfg.w ?? 800, cfg.h ?? 450];
let dt = 1 / 60;

const canvas = document.getElementById('gl') as HTMLCanvasElement;
canvas.width = w;
canvas.height = h;
canvas.style.width = `${w}px`;
canvas.style.height = `${h}px`;
const played = cfg.move === undefined ? undefined : MOVES[cfg.move];
if (cfg.move !== undefined && !played) {
  throw new Error(`unknown move ${cfg.move}`);
}
// A played move runs in the pose-report yard, dressed as the chosen map dresses its runners: the
// armour, kit and helmets are the world's flags (fill.ts), so without them a move draws a bare suit.
// A map drawn from a seed: the generators' chunk first (shared/gen/registry.ts).
if (cfg.seed !== undefined) {
  await loadGenerators();
}
const mapDef =
  cfg.palette !== undefined && cfg.seed !== undefined && mapKey === 'highline'
    ? highlineOf(cfg.seed, cfg.palette)!
    : cfg.palette !== undefined && cfg.seed !== undefined && mapKey === 'tranquility'
      ? moonOf(cfg.seed, cfg.palette)!
      : cfg.palette !== undefined && cfg.seed !== undefined && mapKey === 'landfall'
        ? beachOf(cfg.seed, cfg.palette)!
        : cfg.palette !== undefined && cfg.seed !== undefined && mapKey === 'seraphfall'
          ? seraphOf(cfg.seed, cfg.palette)!
          : cfg.mode || cfg.seed !== undefined
            ? mapOf(mapKey, cfg.mode, cfg.seed)
            : MAPS[mapKey];
/**
 * The tactics demo's buildings (demo/rts/buildings/), with `rts` on Highline, where the tree has
 * them (a ref from before draws the bare roofs): Highline's definition with them, of its own.
 */
const [rtsBrushes] = Object.values(
  import.meta.glob<{ withBuildings: (def: typeof mapDef) => typeof mapDef }>(
    './rts/buildings/brushes.ts',
    { eager: true },
  ),
);
const [rtsMesh] = Object.values(
  import.meta.glob<{
    drawBuildings: (v: Out, owners: readonly number[], site?: unknown) => void;
  }>('./rts/buildings/mesh.ts', { eager: true }),
);
/**
 * A generated Highline with the buildings where its layout has room for them (lot 3, 2026-12-20,
 * demo/rts/buildings/site/), and since lot 4 Tranquility's own and generated, on their slabs, where
 * the tree has it; a ref from before draws Highline's where they stand on Highline.
 */
const [rtsSite] = Object.values(
  import.meta.glob<{
    tacticsFor: (map: string, def: typeof mapDef) => typeof mapDef;
    siteIn: (def: typeof mapDef) => unknown;
  }>('./rts/buildings/site/brushes.ts', { eager: true }),
);
const shotDef =
  cfg.rts && mapDef === MAPS.highline && rtsBrushes
    ? rtsBrushes.withBuildings(mapDef)
    : cfg.rts && rtsSite
      ? rtsSite.tacticsFor(mapKey, mapDef)
      : mapDef;
const shotSite = rtsSite?.siteIn(shotDef);
const [rtsShips] = Object.values(
  import.meta.glob<{
    drawShip: (
      v: Out,
      f: { team: number; spot: Vec3; yaw: number; lands: number },
      t: number,
      eye: Vec3,
    ) => void;
  }>('./rts/dropship/draw.ts', { eager: true }),
);
/** The tactics demo's requisition screen over the picture (cfg.req), where the tree has it. */
const [rtsReq] = Object.values(
  import.meta.glob<{
    createRequisition: (o: { deploy: () => void }) => { show: (force: number[]) => void };
  }>('./rts/requisition.ts', { eager: true }),
);
const reqShown = cfg.rts && cfg.req && rtsReq;
if (reqShown) {
  rtsReq.createRequisition({ deploy: () => {} }).show(cfg.req!);
}
/** The camera's eye this frame, for the dropships' level of detail. */
let shotEye: Vec3 = [0, 0, 0];
/**
 * The clock when the dropships' `t` holds: each still (a render of more than one step) and each
 * reset starts it again, so a still's ship does not depend on the cameras rendered before it.
 */
let shipFrom = 50_000;
const rtsDraw =
  cfg.rts && rtsMesh
    ? (v: Out) => {
        rtsMesh.drawBuildings(v, cfg.owners ?? [0, -1, 1], shotSite);
        for (const s of rtsShips ? (cfg.ships ?? []) : []) {
          const t = s.t + (now - shipFrom) / 1000;
          rtsShips.drawShip(v, { team: s.team, spot: s.at, yaw: s.yaw, lands: 0 }, t, shotEye);
        }
      }
    : undefined;
const world = played ? withKit(yard, shotDef) : build(shotDef);
/** The fighters standing in the map (Config.squad, shots-squad.ts). */
const squad = squadOf(world, cfg.squad);
const rd = createRenderer(canvas, world, await decor(world.def));
/** The landing's bunker guns (Fly.gun), on a map with its places. */
const guns = world.def.assault && createGunShots(world);
if (cfg.pixel) {
  // In place before the page says it is ready. A tree from before the mode has no such call.
  await (rd as Partial<typeof rd>).pixel?.(true);
}
if (cfg.aa) {
  // A tree from before the option has no such call: it draws its own.
  await (rd as Partial<typeof rd>).aa?.(cfg.aa);
}
if (role === ROLE.HUNTER) {
  warmHunter();
}

/** The runner's kit: his class's, or a zombie's (the xenomorph's claws, as a match gives it). */
const kitOf = () => (cfg.kind === 'zombie' && zombieKit ? zombieKit(KITS[ROLE.XENO]) : KITS[role!]);
const id = 2;
if (cfg.boss !== undefined) {
  crown(rd, id, cfg.boss);
}
/** The `zap` foe as a capital's champion (cfg.zap.champion): in gold, his tag and bar over him. */
const champ = cfg.zap?.champion;
const champion = champ && createChampion(canvas, rd, world, id + 3, champ.rank, '#3b6be2');
/** A fixed pose laid over the runner (cfg.pin, shots-pins.ts). */
const pin = cfg.pin === undefined ? undefined : pinOf(cfg.pin);
let me: PlayerState | undefined;
/** The physics' ticks a played move has run, and the frames drawn of it. */
let [tick, frames] = [0, 0];
/**
 * The fixed mouse script of a turning first-person camera: [from, to, yaw rad/s, pitch rad/s], in
 * seconds from the reset, once the weapon is drawn. Still between the flicks, so the swing back past
 * the look shows.
 */
const TURNS = [
  [1.3, 1.65, 2.5, 0],
  [2.1, 2.45, -2.5, 0],
  [2.9, 3.15, 0, 1.2],
  [3.6, 3.85, 0, -1.2],
];
/** The look turned by the script so far, the seconds since the reset, and the hands' inertia on it. */
let [turnedYaw, turnedPitch, since] = [0, 0, 0];
/** One frame of the mouse script (TURNS): the look turned by it so far, in turnedYaw and turnedPitch. */
const turning = () => {
  since += dt;
  for (const [a, b, yr, pr] of TURNS) {
    const on = Math.max(0, Math.min(since, b) - Math.max(since - dt, a));
    turnedYaw += yr * on;
    turnedPitch += pr * on;
  }
};
/** Seconds since the reset, for a camera's `then`. */
let elapsed = 0;
/** When the crowd's wave started (Fly.crowd), s on the fake clock. */
let ola: number | undefined;
let sway = createSway();
/** The camera's feel (play/effects.ts) for an fp camera with `feel`, and the stumble it last saw. */
let feel = createEffects();
let stunned = 0;
/** His own body, for a first-person camera, made at the first. */
let own: ReturnType<typeof arms.createBody> | undefined;
/** The `zap` scene's foe, the tracer that draws the bolt, and the seconds the bolt has been out. */
// Past the survival pages' two, id + 1 and id + 2 (LEECH, RISER).
const foeId = id + 3;
let foe: PlayerState | undefined;
let tracer = createTracer();
let zapped = 0;
/**
 * The branch's strike (tesla/strike.ts) where the tree has it: a reference built from before it
 * has none, and draws the bolt without.
 */
type Strike = (w: typeof world, a: Vec3, b: Vec3, rnd: () => number) => unknown;
const striking = Object.values(
  import.meta.glob<{ strike: Strike }>('../src/client/tesla/strike.ts', { eager: true }),
)[0]?.strike;
/** A pistol ball's jolt (combat/pistol.ts) and how hard its shot kicks, where the tree has them. */
const pistol = Object.values(
  import.meta.glob<{
    ROUND?: { jolt: number };
    joltOf: (p: PlayerState, at: Vec3, d: Vec3, k?: number) => [number, number];
    PUNCH: number;
  }>('../src/client/combat/pistol.ts', { eager: true }),
)[0];
const strikeNext = lehmer(11);
const strikeRnd = () => (strikeNext() / LEHMER) * 2 - 1;
/** The last reset's fields and speed: a camera that dresses another character (Fly.as) resets again. */
let last: [Record<string, number | boolean>, number] = [{}, 0];
/** The landing's round tick a camera draws the barges at: its own, run on by the clock with `sail`. */
const landingOf = (cam: Fly) =>
  cam.landing === undefined ? undefined : cam.landing + (cam.sail ? elapsed * TICK_HZ : 0);

const reset = (set: Record<string, number | boolean> = {}, speed = 0) => {
  shipFrom = now;
  last = [set, speed];
  [turnedYaw, turnedPitch, since, sway, elapsed, ola] = [0, 0, 0, createSway(), 0, undefined];
  [feel, stunned] = [createEffects(), 0];
  if (role === undefined) {
    return;
  }
  // High over the map, as the menu's pictures: the sky behind him and no roof to clip the camera.
  me = {
    ...STILL,
    ...spawn(id, world, 0, 0, kitOf()),
    id,
    y: 500,
    yaw: 0,
    pitch: 0,
    ...{ vx: 0, vy: 0, vz: -speed, ammo: -1, wield: false, railed: false, blade: false },
    ...(speed ? { ground: true } : {}),
    // Down on his spawn's floor, which his body falls onto.
    ...(cfg.rise ? { down: 400, hp: 0, y: spawn(id, world, 0, 0, kitOf()).y, ground: true } : {}),
    ...(cfg.floor ? { y: spawn(id, world, 0, 0, kitOf()).y, ground: true } : {}),
    ...set,
  } as PlayerState;
  if (played) {
    // At the move's start in the yard, at its own speed along its way.
    const [x, y, z] = played.at;
    Object.assign(me, { x, y, z, yaw: played.yaw, ground: true, vy: 0 });
    me.vx = Math.fround(-Math.sin(played.yaw) * played.speed);
    me.vz = Math.fround(-Math.cos(played.yaw) * played.speed);
    [tick, frames] = [0, 0];
  }
  if (cfg.keys) {
    [tick, frames] = [0, 0];
  }
  [tracer, zapped] = [createTracer(), 0];
  foe = cfg.zap
    ? ({
        ...STILL,
        ...spawn(foeId, world, 1, 0, KITS[foeRole]),
        id: foeId,
        x: me.x - Math.sin(me.yaw) * cfg.zap.foe,
        y: me.y,
        z: me.z - Math.cos(me.yaw) * cfg.zap.foe,
        yaw: me.yaw + Math.PI,
        pitch: 0,
        ...{ vx: 0, vy: 0, vz: 0, ammo: -1, wield: false, railed: false, blade: false },
        ground: true,
        ...(champion && { hp: Math.round(champion.max * champ!.hp) }),
      } as PlayerState)
    : undefined;
  dress();
};
/** The rank the runner wears the armour of (Fly.rank): absent, the map's armour. */
let rank: number | undefined;
/** The runner's and the others' looks, and his own body, as a match's roster wears them. */
const dress = () => {
  rd.wear(
    new Map([
      [id, body],
      [foeId, 0],
      [RISER, body],
      ...squad.map((p): [number, number] => [p.id, 0]),
    ]),
    new Map([
      [
        id,
        // The Dictator wears the whole armour, whatever the camera's rank (net.ts armourRank()).
        {
          role,
          body,
          ...(cfg.boss !== undefined ? { rank: RANK_MAX } : rank !== undefined && { rank }),
        },
      ],
      [
        foeId,
        {
          role: foeRole,
          body: 0, // Wearing all his armour, as a match's gilded runner does (armourRank(), net.ts).
          ...(champ && { rank: RANK_MAX }),
        },
      ],
      [RISER, { role, body }],
      // The crawler a xenomorph, as a match's roster has it (shared/survival/crawler/zombie.ts).
      ...(cfg.feast || cfg.latch ? [[id + 1, { role: ROLE.XENO, body: 0 }] as const] : []),
      ...squad.map((p): [number, { role: number; body: number }] => [
        p.id,
        { role: ROLE.MARINE, body: 0 },
      ]),
    ]),
  );
  // A fresh body per reset, worn as net.ts wears the player's own (his build, ninja, xeno, hunter):
  // otherwise a first-person view draws the marine's hands and gun whatever the role and set ask.
  own = arms.createBody(world);
  own.wear(body, undefined, role === ROLE.NINJA, role === ROLE.XENO, role === ROLE.HUNTER, rank);
};
/** The zombie rising from his body's id (cfg.rise). */
const RISER = id + 2;
reset(cfg.set);
/** The latched crawler's id (cfg.latch). */
const LEECH = id + 1;
setKin?.([
  ...(cfg.rise ? [{ id: RISER, kind: KIND?.ZOMBIE, of: id }] : []),
  ...(cfg.kind ? [{ id, kind: cfg.kind === 'zombie' ? KIND?.ZOMBIE : KIND?.CRAWLER }] : []),
  ...(cfg.latch ? [{ id: LEECH, kind: KIND?.CRAWLER }] : []),
] as never);
/** The lock of the crawler or the xenomorph on him, counted down since the reset. */
const locked = () => Math.max(1, GLORY_TICKS - Math.round(elapsed * TICK_HZ));
/** The crawler on his face this frame, or the xenomorph feasting on him, him locked with it. */
const leech = (): PlayerState[] => {
  if (cfg.feast && me) {
    Object.assign(me, { lock: locked(), foe: LEECH });
    // A metre on his right (his look at yaw 0 is -z), facing him.
    return [
      {
        ...STILL,
        ...spawn(LEECH, world, 0, 0, KITS[ROLE.XENO]),
        id: LEECH,
        x: me.x + 1,
        y: me.y,
        z: me.z,
        yaw: -Math.PI / 2,
        pitch: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        ground: true,
        lock: locked(),
        foe: id,
      } as PlayerState,
    ];
  }
  if (cfg.latch && me) {
    // Locked with it, as a match locks the two (shared/survival/crawler/latch.ts).
    Object.assign(me, { lock: locked(), foe: LEECH });
  }
  // LATCH_NEAR before his face and turned to him, where a match puts it: his body turns to its
  // feet as a feast's prey does (xeno/feast/xeno.ts clutched()), and his face with it.
  return cfg.latch && me
    ? [
        {
          ...me,
          id: LEECH,
          x: me.x - Math.sin(me.yaw) * LATCH_NEAR,
          z: me.z - Math.cos(me.yaw) * LATCH_NEAR,
          yaw: me.yaw + Math.PI,
          lock: locked(),
          foe: id,
        } as PlayerState,
      ]
    : [];
};
/**
 * The zombie lying in his body's place from ZOMBIE_RISE seconds on, its rise counted down as a
 * snapshot sends it (rounded up to RISE_STEP ticks), then up (cfg.rise).
 */
const riser = (): PlayerState[] => {
  const t = elapsed - ZOMBIE_RISE;
  if (!cfg.rise || !me || t < 0) {
    return [];
  }
  const left = Math.max(0, RISE * TICK_HZ - Math.floor(t * TICK_HZ));
  return [
    {
      ...STILL,
      ...spawn(RISER, world, 0, 0, KITS[role!]),
      id: RISER,
      x: me.x,
      y: me.y,
      z: me.z,
      yaw: me.yaw,
      pitch: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      ground: true,
      ammo: -1,
      rise: Math.ceil(left / RISE_STEP) * RISE_STEP,
    } as PlayerState,
  ];
};
/** The tracer of a survival page: its sparks and its blood. */
const sparks = cfg.kind || cfg.rise ? createTracer() : undefined;
/** The kill camera a glory kill's victim watches it with (play/victim/, camera.ts in a match). */
const killcam = createKillCam(world);
const deathcam = createDeathCam?.(world);

const colors = new Map([
  [id, color],
  [foeId, '#3b6be2'],
  [RISER, color],
  [LEECH, '#ff3d4f'],
  ...squad.map((p, i): [number, string] => [p.id, SQUAD_COLORS[cfg.squad![i][3]]]),
]);
/**
 * The `zap` scene's frame: the bolt from the muzzle `a` to where beam() ends on the foe, held
 * harder over LINK_RAMP ticks from its start, his shock, and the hold told to the own body and
 * the camera's feel as a match tells them.
 */
const zapFrame = (a: Vec3, first: boolean) => {
  if (!me || !foe) {
    return;
  }
  tracer.update(dt);
  for (const [t, x] of cfg.zap?.hits ?? []) {
    if (elapsed - dt < t && t <= elapsed) {
      const at: Vec3 = [foe.x + x, foe.y + 1.35, foe.z + 0.36];
      me.shots = (me.shots + 1) & 255;
      const red = !!cfg.zap?.rifle;
      tracer.flash(a, own !== undefined && first, red ? -1 : 0);
      tracer.burst(at, red);
      // A tree from before the rifle's rounds jolted draws its splash alone.
      if (pistol && (!red || pistol.ROUND)) {
        const way = pistol.joltOf(foe, at, [0, 0, -1], red ? pistol.ROUND!.jolt : 1);
        tracer.jolt(foe.id, way, at, red);
      }
      feel.fire(red ? 1 : pistol?.PUNCH);
    }
  }
  zapped = me.zapping ? zapped + dt : 0;
  const k = Math.min(1, (zapped * TICK_HZ) / LINK_RAMP);
  const r = beam(world, me, [foe]) as { o: Vec3; d: Vec3; t: number; at?: Vec3 };
  const b = r.at ?? ([0, 1, 2].map(i => r.o[i] + r.d[i] * r.t) as Vec3);
  const zaps = me.zapping
    ? [{ a, b, k, on: foeId, id, strike: striking?.(world, a, b, strikeRnd) as never }]
    : [];
  tracer.lightning(zaps);
  tracer.electrify(arms.victims([foe], zaps));
  (own as { grip?: (k: number) => void } | undefined)?.grip?.(me.zapping ? k : 0);
  (feel as { held?: number }).held = me.zapping ? k : 0;
};
/** The runner a frame on: a played move by the physics' ticks up to the frame's time, else straight on. */
const advance = () => {
  if (!me) {
    return;
  }
  if (cfg.keys && !played) {
    // The key script by the game's ticks, on the spot: the weapon's own state (charge, loose,
    // nock), the runner held where he hangs over the map.
    frames++;
    let ev = 0;
    for (; tick < frames * TICK_HZ * dt - 1e-9; tick++) {
      const t = tick / TICK_HZ;
      const keys = cfg.keys.reduce((k, [name, a, b]) => (t >= a && t < b ? k | KEY[name] : k), 0);
      const [x, y, z] = [me.x, me.y, me.z];
      weapon(me, onWire({ keys, yaw: me.yaw, pitch: 0, seq: tick }), world, 0, true, [], kitOf());
      Object.assign(me, { x, y, z, vx: 0, vy: 0, vz: 0, ground: true });
      ev |= me.ev;
    }
    me.ev = ev;
    return;
  }
  if (!played) {
    me.x += me.vx * dt;
    me.z += me.vz * dt;
    return;
  }
  frames++;
  let ev = 0;
  for (; tick < frames * TICK_HZ * dt - 1e-9; tick++) {
    const keys = played.keys(tick);
    physics(me, onWire({ keys, yaw: played.yaw, pitch: 0, seq: 0 }), world, 0, [], kitOf());
    played.host?.(tick, me);
    ev |= me.ev;
  }
  me.ev = ev;
};

/** A tracer with only a bomb in flight at `fly` (the runner's frame), tumbling on the page's clock. */
const flying = (fly: Vec3) => ({
  solids: (out: number[]) => {
    const [c, s] = [Math.cos(me!.yaw), Math.sin(me!.yaw)];
    const p: Vec3 = [
      me!.x + c * fly[0] - s * fly[2],
      me!.y + fly[1],
      me!.z - s * fly[0] - c * fly[2],
    ];
    tumbling(out, p, false, now / 1000, 10);
  },
  draw: () => {},
  chain: () => undefined,
  pulled: () => false,
  shock: () => {},
  spit: () => {},
  rockets: createRocketFx(),
});

const step = (cam: Cam & Fly) => {
  now += 1000 * dt;
  const was = elapsed;
  elapsed += dt;
  sparks?.update(dt);
  if (cam.then && me && was < cam.then[0] && elapsed >= cam.then[0]) {
    Object.assign(me, cam.then[1]);
  }
  for (const [t, kind, p] of cam.fx ?? []) {
    if (was < t && elapsed >= t) {
      if (kind === 'smoke') {
        tracer.smoke(p);
      } else {
        tracer.rockets.explode(p);
      }
    }
  }
  for (const [t, excite, wave] of cam.crowd ?? []) {
    if (was < t && elapsed >= t) {
      ola = wave ? now / 1000 : ola;
      // A tree from before has no setCrowd().
      (rd as Partial<typeof rd>).setCrowd?.(excite, ola);
    }
  }
  let eye: Vec3;
  let look: number;
  let pitch: number;
  let fov: number;
  let hand: [number, number, number] = [0, 0, 0];
  let roll = 0;
  /** The look his own body is posed on, in first person (before `aim` turns the eye alone). */
  let posed: [number, number] = [0, 0];
  let outside = false;
  if ('orbit' in cam) {
    if (!me) {
      throw new Error('an orbit camera needs a role');
    }
    advance();
    const { away, deg, eye: up = 1, at = 1, zoom = 1, level, aside = 0 } = cam.orbit;
    const a = me.yaw + (deg * Math.PI) / 180;
    // `level`: at the played move's start height, not his feet's (which a vault lifts at once).
    const y = level && played ? played.at[1] : me.y;
    // `aside`: the camera and what it looks at moved that far to his right, the way kept.
    const [rx, rz] = [Math.cos(me.yaw) * aside, -Math.sin(me.yaw) * aside];
    eye = [me.x + rx - Math.sin(a) * away, y + up, me.z + rz - Math.cos(a) * away];
    look = a + Math.PI;
    // The camera at `eye` metres looks up or down to `at` metres over his feet.
    pitch = Math.atan2(at - up, away);
    fov = cam.orbit.fov / zoom;
  } else if ('fp' in cam) {
    if (!me) {
      throw new Error('a first-person camera needs a role');
    }
    advance();
    if (!own) {
      throw new Error('reset() makes his body');
    }
    // Manning a bunker's gun (Fly.gun): his body round it, his eye behind its slot.
    const manned = cam.gun?.man && guns ? cam.gun : undefined;
    if (manned) {
      guns!.seat(me, manned);
    }
    own.update(manned ? guns!.drawn(me, manned) : me, dt, feel.kick, w / h);
    eye = [me.x, me.y + eyeHeight(me), me.z];
    if (cam.fp.turn) {
      turning();
    }
    look = me.yaw + turnedYaw;
    pitch = cam.fp.pitch + turnedPitch;
    if (manned) {
      [eye, look, pitch] = guns!.eye(manned);
    }
    fov = cam.fp.fov;
    // The hands' inertia as a match draws it (Effects.hand), unless turned off for a still reference.
    if (cam.fp.sway !== false) {
      sway.update(dt, look, pitch);
    }
    // With the feel on, the hands are its own (its sway, and a bump's dip).
    hand = cam.fp.feel ? feel.hand : sway.hand;
    if (cam.fp.feel) {
      // The camera's feel as a match runs it (play/frame/feel.ts), and the jolt net.ts gives the
      // own player at a tackle's beat: a stumble that starts (a bump's is the feel's own).
      if (me.stun > stunned && !me.bump) {
        feel.jolt();
      }
      stunned = me.stun;
      feel.update(me, 0, dt, undefined, own.phase, [look, pitch]);
      eye[1] += feel.dy;
      [look, pitch, roll] = [look + feel.yaw, pitch + feel.pitch, feel.roll];
      fov += feel.fov;
    }
    // The eye turned alone: the body is drawn at the look plus `hand`, so it takes the turn back.
    const [ay, ap] = (cam.fp.aim ?? [0, 0]).map(d => (d * Math.PI) / 180);
    posed = [look, pitch];
    [look, pitch, hand] = [look + ay, pitch + ap, [hand[0] - ay, hand[1] - ap, hand[2]]];
  } else if ('victim' in cam) {
    // The victim's screen as a match draws it (play/frame/camera.ts): out of his eyes to the kill
    // camera while the crawler or the xenomorph on him (cfg.latch, cfg.feast) kills him.
    if (!me || !own) {
      throw new Error('a victim camera needs a role');
    }
    advance();
    leech();
    own.update(me, dt, 0, w / h);
    const head: Vec3 = [me.x, me.y + eyeHeight(me), me.z];
    const shot = victimShot?.(
      me,
      killerOf?.(me, leech(), q => q === LEECH),
    );
    const kill =
      deathcam?.frame(me, leech(), rd, dt) ??
      killcam.frame(shot?.pair, shot?.yaw ?? me.yaw, head, dt);
    const swing = Math.atan2(Math.sin(kill.yaw - me.yaw), Math.cos(kill.yaw - me.yaw));
    [eye, look, pitch, fov] = [
      kill.at,
      me.yaw + swing * kill.k,
      kill.pitch * kill.k,
      cam.victim.fov,
    ];
    outside = kill.k > 0.2;
  } else if ('eye' in cam) {
    if (cam.gun?.man && me && guns) {
      guns.seat(me, cam.gun);
    }
    // Aboard a barge (Fly.ride): the eye goes with its slot, `eye` and `at` as at its round tick.
    const rode = cam.ride ? landingOf(cam) : undefined;
    const deck = rode !== undefined && world.def.assault;
    const on = deck && bargeSpot(deck.barges[cam.ride![0]], cam.ride![1], phaseOf(rode!));
    const by =
      on && cam.landing !== undefined
        ? (() => {
            const was = bargeSpot(deck.barges[cam.ride![0]], cam.ride![1], phaseOf(cam.landing));
            return [on.x - was.x, on.y - was.y, on.z - was.z];
          })()
        : [0, 0, 0];
    eye = [cam.eye[0] + by[0], cam.eye[1] + by[1], cam.eye[2] + by[2]];
    const [dx, dy, dz] = [
      cam.at[0] + by[0] - eye[0],
      cam.at[1] + by[1] - eye[1],
      cam.at[2] + by[2] - eye[2],
    ];
    look = Math.atan2(-dx, -dz);
    pitch = Math.atan2(dy, Math.hypot(dx, dz));
    fov = cam.fov;
    if (cam.turn) {
      turning();
      [look, pitch] = [look + turnedYaw, pitch + turnedPitch];
    }
  } else {
    throw new Error('a portrait is drawn by render()');
  }
  const first = 'fp' in cam || ('victim' in cam && !outside);
  if (cfg.zap && me) {
    // The own muzzle as the match has it (combat/events.ts muzzleOf()): from the camera's space in
    // first person; the drawn runner's gun's tip in third (the last frame's, as a match reads it).
    let a: Vec3 = [me.x, me.y + eyeHeight(me), me.z];
    if (first && own) {
      // On the look his body is posed on, not the eye turned alone (`aim`).
      const [r, u, f] = basis(...posed);
      const m = own.muzzle();
      a = [0, 1, 2].map(i => eye[i] + r[i] * m[0] + u[i] * m[1] + f[i] * m[2]) as Vec3;
    } else {
      const d = rd.muzzle(id);
      a = d ? [me.x + d[0], me.y + d[1], me.z + d[2]] : a;
    }
    zapFrame(a, first);
  }
  // A vision on this camera's frames, off on the others' (a tree from before has no `see`: none).
  rd.vision(cam.see === 'xeno');
  rd.hunterVision(typeof cam.see === 'number' ? cam.see : 0, foe ? [foe] : []);
  // Each frame: the runner is made on the first one drawn. A tree from before has no pin().
  if (pin) {
    (rd as Partial<typeof rd>).pin?.(id, pin);
  }
  // The overhead view's cut-away round the fighters (Fly.cut): none on a camera without one.
  cutFor(squad, 'at' in cam ? cam.at : eye, cam.cut);
  rd.frame(
    eye,
    look,
    pitch,
    [
      ...squad,
      ...(me && !first ? [cam.gun?.man && guns ? guns.drawn(me, cam.gun) : me] : []),
      ...(foe ? [foe] : []),
      ...leech(),
      ...riser(),
    ],
    colors,
    { fov: fov - 70, roll, lines: 0, hand } as never,
    cfg.zap ? tracer.lights() : [],
    first && !('fp' in cam && cam.fp.bare) ? own : undefined,
    // The landing's barges at the camera's round tick (Fly.landing): none without it.
    cam.landing === undefined ? undefined : { bases: [], flags: [], landing: landingOf(cam) },
    cam.fly && me ? (flying(cam.fly) as never) : cfg.zap ? tracer : sparks,
    cfg.park ? park(world) : undefined,
    undefined,
    cam.gun && guns
      ? (gun => (v: Out, pieces: Pieces) => {
          guns.more(gun, () => eye, me)(v, pieces);
          shotEye = eye;
          rtsDraw?.(v);
        })(cam.gun)
      : rtsDraw && ((v: Out) => ((shotEye = eye), rtsDraw(v))),
    { width: w, height: h, now },
  );
  if (champion && foe) {
    champion.frame(me, foe, eye);
  }
};

/**
 * The character screen's frame and each class's weapon in it (hud/lobby.ts), where the tree
 * exports them; a tree from before has them as numbers of its own, the marine's copied here.
 */
const menu = Object.values(
  import.meta.glob<{ MENU_SHOT?: Shot; MENU_ARMS?: Partial<Record<number, Partial<Shot>>> }>(
    '../src/client/hud/lobby.ts',
    { eager: true },
  ),
)[0];
const MENU_SHOT = menu?.MENU_SHOT ?? { ...PORTRAIT, eye: 0.95, away: 3.9, turn: -0.35, fov: 30 };
const MENU_ARMS = menu?.MENU_ARMS ?? {
  [ROLE.MARINE]: {
    hold: { rifle: RIFLE_CLIP, clip: RIFLE_CLIP, rifled: true, pitch: -0.2 },
    spin: 0.35,
  },
};

const shots = {
  reset,
  fps: (n: number) => {
    dt = 1 / n;
  },
  render: (cam: Cam & Fly, steps = 30) => {
    if (steps > 1) {
      shipFrom = now;
    }
    // Another character for this camera (Fly.as): the page's own when absent.
    const [as, his] = [
      cam.as?.role === undefined
        ? cfg.role === undefined
          ? undefined
          : (ROLES[cfg.role] ?? ROLE.MARINE)
        : ROLES[cam.as.role],
      cam.as?.body ?? cfg.body ?? 0,
    ];
    if (as !== role || his !== body) {
      [role, body, rank] = [as, his, cam.rank];
      if (role === ROLE.HUNTER) {
        warmHunter();
      }
      reset(...last);
    } else if (cam.rank !== rank) {
      rank = cam.rank;
      dress();
    }
    if ('portrait' in cam) {
      // The character screen's picture (hud/lobby.ts), drawn as it draws it: its frame and weapon.
      const into = document.createElement('canvas');
      [into.width, into.height] = [w, h];
      const look = { role, body, ...(rank !== undefined && { rank }) };
      for (let i = 0; i < steps * 4 && me; i++) {
        now += 1000 * dt;
        if (
          i >= steps &&
          rd.portrait(into, me, body, color, look, { ...MENU_SHOT, ...MENU_ARMS[role!] })
        ) {
          break;
        }
      }
      return into.toDataURL('image/png');
    }
    for (let i = 0; i < steps; i++) {
      step(cam);
    }
    return champion || reqShown ? DOM_SHOT : canvas.toDataURL('image/png');
  },
};
(window as unknown as { shots: typeof shots }).shots = shots;
// The page is ready (the harness waits for this title) once the renderer is built and warm.
document.title = 'READY';
