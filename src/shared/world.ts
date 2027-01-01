// The brush world: solid axis-aligned boxes under an open sky, replacing the sector maps. Floors
// are box tops, walls box sides; boxes may float, so platforms, overhangs and ledges are free.
// No DOM, no Node API.

import type { PoolDef } from './water/pools';
import type { CavesDef } from './caves/types';
import type { FortDef } from './infiltration/types';
import type { OpenDef } from './gen/open/types';
import { raise, trace } from './relief';
import type { Leg } from './routes/legs';
import type { StationDef } from './station';
import type { Relief, ReliefDef } from './relief';
import type { Cove } from './beach/cove';
import type { Remains } from './seraph/constants';
import type { Crater } from './moon/crater';
import type { AssaultDef } from './assault/types';
import type { RevoltDef } from './uprising/types';
import { weakOf, withWeak } from './weak/state';
import type { WeakState } from './weak/state';
import { cavesOf } from './caves/state';
import type { CavesState } from './caves/state';

type Vec3 = [number, number, number];

/** One solid box. */
export interface Brush {
  /** Corners, metres, min < max on every axis. */
  min: Vec3;
  max: Vec3;
  /** TEX id of the top face, and of the sides and the bottom. */
  top: number;
  side: number;
  /** Colour of its ambient light, linear RGB 0 to 1. Absent: white. */
  tint?: Vec3;
  /** Collided with but not drawn: the shape under a drawn-only mesh (the moon's domes). */
  ghost?: boolean;
  /**
   * The ninja's chain does not hold on it (ninja/grapple.ts): a wall that closes the play area, or
   * a piece whose top is over the play space.
   */
  slick?: boolean;
  /**
   * A bound of the play area that no body gets over (the user, 2026-12-07: Landfall's forest and
   * the walls in its headlands): to a body (a player of any class, a rover) it rises to the sky, so
   * its top is no floor and nobody stands, lands or spawns on it; its sides give no hold (no ledge
   * caught, no wall run or wall jump, no cling, no chain). To a shot, a sight line and the drawing it
   * is its box (`max`): rockets and grenades fly over it. The bots' floors (nav) make none on it.
   */
  sheer?: boolean;
  /**
   * A piece of furniture a player stands at to use (a station's console with its button): never
   * vaulted over or onto (physics/vault.ts). The user, 2026-12-09: running at Landfall's console,
   * the automatic vault put the player on or past the desk instead of at its button.
   */
  fixture?: boolean;
  /** The ship's that lands (caves/land.ts settle()): off the grid until it has. */
  lands?: boolean;
  /** The rock's that comes down behind him in the caves (caves/rockfall.ts): off the grid as built, until it has. */
  falls?: boolean;
  /** A closed window (weak/): it stops bodies and shots; sight and light go through it (hidden() of a sight line). */
  pane?: boolean;
  /** A vehicles' way (Landfall's ramps): the bots on foot plan no way over its top (nav.ts), only round it. */
  road?: boolean;
}

/** The height of a brush's top to a body: a bound's (Brush.sheer) is the sky, so no body is ever over it. */
export const bodyTop = (b: Brush): number => (b.sheer ? Infinity : b.max[1]);

/** Feet x, y, z (standing on a top) and the yaw to face. */
export type Spawn = [x: number, y: number, z: number, yaw: number];

/** What one team owns on a map. */
export interface TeamDef {
  /** Where its flag stands (a point on a top, the foot of the pole) and where its carriers score. */
  base: Vec3;
  /** Where its players start, and come back to after a fall. */
  spawns: Spawn[];
  /** The gun rack near the spawns, a point on a top: walking within RACK_R gives the gun with AMMO_MAX shots. */
  rack?: Vec3;
  /** The katana rack, a point on a top: walking within RACK_R gives the katana. */
  blade?: Vec3;
  /** The rail gun rack: walking within RACK_R gives the rail gun with RAIL_MAX shots. */
  rail?: Vec3;
  /** The laser rifle rack: walking within RACK_R gives the rifle with RIFLE_MAX rounds. */
  rifle?: Vec3;
  /** The flak shotgun rack: walking within RACK_R gives the flak shotgun with FLAK_MAX shells. */
  flak?: Vec3;
  /** The rocket launcher's rack: walking within RACK_R gives it with ROCKET_MAX rockets. */
  rocket?: Vec3;
}

/** A sliding door (doors.ts): the box its two panels fill when shut, in a doorway of the brushes. */
export interface Door {
  min: Vec3;
  max: Vec3;
}

export interface WorldDef {
  /** Shown on the title screen. */
  name?: string;
  /** What kind of place it is, in a few words, and its story in two or three sentences: the title screen and the demo's map cards. */
  tag?: string;
  lore?: string;
  brushes: Brush[];
  /** Tints its drawn-only props use on textures, first in the shader's palette after white (tints()). */
  tints?: Vec3[];
  /** The red team, then the blue one (TEAM). */
  teams: [red: TeamDef, blue: TeamDef];
  /** Feet below this height have fallen off the roofs: the player is put back at a spawn of the team. */
  floor: number;
  /** A generated map's look, `variant:palette index` (gen/): conquest never plays the same one twice in a row in a region (the user, 2026-12-18). */
  look?: string;
  /** An open map of the tactics mode (gen/open/, the user, 2026-12-22): its plan, for its drawing, and where its buildings stand. */
  open?: OpenDef;
  /** Bots' path search takes the preferred route's cheaper links into its estimate (nav/path.ts): set on generated Landfall (gen/beach/), not on the other maps for now (the user, 2026-12-19; #934). */
  routed?: boolean;
  /** Height of the water's surface, when the map has a sea (Landfall): feet that sink SWIM_DEPTH under it swim (MODE.SWIM) instead of walking the bed. Absent: no water. */
  water?: number;
  /** Water that lies in a place alone, on a map with no sea: the caves' drowned tunnel (the user, 2026-12-29). He swims in it as in the sea. */
  pools?: readonly PoolDef[];
  /** Health packs, points on tops (with the ammo packs and the rail cells at most PACK_BITS): walking within PACK_R gives PACK_HP, then it is gone PACK_BACK seconds. */
  packs?: Vec3[];
  /** Ammo packs, points on tops (with the health packs and the rail cells at most PACK_BITS): within PACK_R a player with the gun and fewer than AMMO_MAX shots takes AMMO_PACK, then it is gone AMMO_BACK seconds. */
  ammo?: Vec3[];
  /** Rail cells, points on tops (with the health and ammo packs at most PACK_BITS): within PACK_R a player with the rail gun and less than RAIL_MAX of lightning takes RAIL_CELL, then it is gone PACK_BACK seconds. */
  cells?: Vec3[];
  /** Armours, points on tops (with the packs and the cells at most PACK_BITS): within PACK_R a player short of ARMOR_MAX is filled to it, then it is gone ARMOR_BACK seconds. */
  vests?: Vec3[];
  /** Double damages (with the packs at most PACK_BITS), one a map where it is seen but hard to reach: within PACK_R a player doubles the damage he deals for FURY_TICKS, then it is gone BOON_BACK seconds. */
  furies?: Vec3[];
  /** Super armours (with the packs at most PACK_BITS), one a map as the double damage: within PACK_R a player of a class with armour, short of SUPER_ARMOR, is filled to it, then it is gone BOON_BACK seconds. */
  plates?: Vec3[];
  /**
   * Super armours a ranked room (World.ranked, conquest) lays too, after `plates` (with the packs at
   * most PACK_BITS): where a rack gave a weapon the rank gives there (Seraphfall's forge islets, the
   * user, 2026-12-16). Absent: none.
   */
  rankPlates?: Vec3[];
  /** Unit direction toward the sun, and its colour (linear RGB, may exceed 1). */
  sun: { dir: Vec3; color: Vec3 };
  /** Sky colours at the zenith and the horizon, linear RGB. */
  sky: [zenith: Vec3, horizon: Vec3];
  /** Fog colour and density per metre. Absent: none. */
  fog?: [r: number, g: number, b: number, density: number];
  /** The share of GRAVITY that pulls the players down. Absent: 1. */
  gravity?: number;
  /** What is drawn around the play area: the city (street, towers, parks, traffic) the moon (crater rim, base, stars, the Earth), the beach (sand, sea, forest, wreck) the Dictator's palace (its stands, crowd and volcano) or the night fort (its rocks, pines and lamps) or the caves (their rock and glows) or the insurgent city (its lamps and masts). Absent: the city. */
  scenery?: 'city' | 'moon' | 'beach' | 'seraph' | 'palace' | 'fort' | 'caves' | 'revolt';
  /** Whether the runners wear space helmets, with the pack on the back, its hose and the breath. */
  helmets?: boolean;
  /** Whether the runners wear armour over a grey suit: white with space helmets, else in the team's colour. */
  armor?: boolean;
  /** Ground that is not flat (relief.ts), round the brushes: the moon's crater floor. Absent: none. */
  relief?: ReliefDef;
  /** Where the rovers (rover.ts) are parked, each as a spawn: the middle of its wheels on the ground and the yaw of its nose. Absent: none. */
  rovers?: Spawn[];
  /**
   * The roads a bot drives a rover along (valet.ts), each from one camp to the other, points on the
   * ground in order: Landfall's goes over the wreck by a wing, the ramps and the other wing. A bot at
   * the wheel near one, whose goal is by its end, follows it instead of its way on foot. Absent:
   * none.
   */
  drives?: Vec3[][];
  /** Where the spaceships (ship.ts) stand on their pads: the floor under the skids and the yaw of the nose. Absent: none. */
  ships?: Spawn[];
  /** The automatic doors (doors.ts). Absent: none. */
  doors?: Door[];
  /** The height of the edge of space (ORBIT.SEAM): a shot that crosses it either way bursts there. Absent: none. */
  seam?: number;
  /** Flames that burn whoever's body is in them (FIRE_HP each FIRE_TICKS): the foot's middle x, y, z, their radius and height, a cylinder. Absent: none. */
  fires?: [x: number, y: number, z: number, r: number, h: number][];
  /** The orbital station's command post and inside (station.ts), its brushes among the others. Absent: none. */
  station?: StationDef;
  /**
   * The jumps of a generated map (gen/), each a run-up point and its legs: the bots' mesh links
   * them (nav/build.ts) as it links a hand-made map's routes, and the tests fly them. Absent: none.
   */
  jumps?: { from: Vec3; legs: Leg[] }[];
  /**
   * Where each side comes back in capture the flag, on a map whose two halves are not mirrored: places as far, on the
   * mean, from both flags for each (respawn/camp.ts). Absent: every haven round its flag.
   */
  camps?: [Vec3[], Vec3[]];
  /**
   * The ways its bots spread over, where a map names no routes: for each, the boxes [x0, x1, y0, y1, z0, z1] it crosses
   * the map's middle by. A bot that prefers another pays for it (nav/build.ts). Absent: none.
   */
  lanes?: [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number][][];
  /**
   * As `jumps`, the xeno's alone: up to the narrow tops a man can stand on and no wall leads to, so that survival
   * leaves no place out of the xenos' reach (the insurgent city's lamps and signs, revolt/perches.ts). Absent: none.
   */
  perches?: { from: Vec3; legs: Leg[]; top: Vec3 }[];
  /**
   * The hand-made map this one is, with pieces added to its brushes: the tactics demo's buildings
   * on Highline's control points (demo/rts/buildings/, 2026-12-20). The bots' routes (nav/build.ts)
   * and Highline's dressing (client/highline/) take it as that map (ownOf()). Absent: its own.
   */
  of?: WorldDef;
  /**
   * The routes of a generated map (gen/), as Highline's (routes/highline.ts): by route, chains of
   * legs from a point, both teams' and both ways. The bots' mesh links each as its route's
   * (nav/build.ts), so a team's bots spread over them. Absent: none.
   */
  routes?: { from: Vec3; legs: Leg[] }[][];
  /**
   * A generated moon's crater as its scenery draws it (moon/crater.ts): its rift, boulders,
   * craters and stones. Absent: the hand-made Tranquility's (moon.ts CRATER).
   */
  crater?: Crater;
  /**
   * A generated beach's field as its scenery draws it (beach/cove.ts): its debris, boulders, palms
   * and islets, and its palette. Absent: the hand-made Landfall's, wreck and all.
   */
  cove?: Cove;
  /**
   * A generated Seraphfall's pieces as its sculpture draws them (seraph/constants.ts Remains): no
   * angel's body then, its lanes, floors and chains instead. Absent: the hand-made body.
   */
  remains?: Remains;
  /**
   * The Jarl's den (den/level.ts, maps.ts DENS): the hand-made Landfall with blue's camp fenced in for
   * his fight, whose scenery draws the den in the camp's place (client/den/). Absent: every other map.
   */
  den?: boolean;
  /**
   * The Dreadnought's yard (yard/level.ts, maps.ts DENS): the hand-made Highline with its plaza walled in
   * for its fight, whose look draws the hangar and the covers there (client/yard/). Absent: every other map.
   */
  yard?: boolean;
  /** Kazehime's arena (altar/level.ts, maps.ts DENS): the hand-made Seraphfall with a closed nave across its back, which client/altar/ draws. Absent: every other map. */
  altar?: boolean;
  /**
   * The landing's places (assault/types.ts): barges, bunkers, summit, rear, shell band. Only the
   * map built for the mode 'assault' has them. Absent: a map the landing is not played on.
   */
  assault?: AssaultDef;
  /**
   * The night fort's places (infiltration/types.ts): its entries, rounds and officer's posts. Only the
   * map built for the infiltration has them. Absent: every other map.
   */
  fort?: FortDef;
  /** The insurgent city's garrison, relays and leader's hall (uprising/types.ts, docs/UPRISING.md): that map alone. */
  revolt?: RevoltDef;
  /**
   * Radio masts that stand lit as scenery, from the height `foot` to `top`, over ghost brushes of the map's: the
   * insurgent city's where no uprising is played (revolt/arena.ts). Absent: none.
   */
  masts?: { foot: number; top: Vec3 }[];
  /** The caves' parts, finds, ambushes and scenes (caves/types.ts, docs/CAVES.md): that map alone. */
  caves?: CavesDef;
}

/** A world ready for physics and drawing: the definition and a grid of brushes on the floor plane. */
export interface World {
  def: WorldDef;
  /** Metres per grid cell. */
  cell: number;
  /** Cell key (see key()) to the indices of the brushes overlapping it. */
  grid: Map<number, number[]>;
  /** The lattice of WorldDef.relief. */
  relief?: Relief;
  /**
   * The state of each of WorldDef.doors: how far it is open, 0 shut to 1, and the ticks it stays
   * open with nobody near. The host's doors.ts moves it, the client copies it from the snapshot:
   * ray() stops at a door less than half open, a body never does.
   */
  doors?: { open: number; wait: number }[];
  /**
   * The state of each of WorldDef.fort's weak spots (weak/), or of WorldDef.caves.wall's eggs, their brushes the last of `def`'s: a
   * closed one's is in the grid, an open one's is not (setSolid()). Absent: none.
   */
  weak?: WeakState[];
  /** How far he is in the caves (WorldDef.caves, caves/state.ts). Absent: every other map. */
  caves?: CavesState;
  /**
   * A ranked room's world (Rules.ranked, conquest; the user, 2026-12-16): the rank gives the
   * weapons, so no rack is drawn, taken or sought by a bot, and WorldDef.rankPlates are laid.
   * Absent: every other room's, racks and all.
   */
  ranked?: boolean;
  /**
   * Capture the flag's (respawn/): a player put down stops at his last tick lying, and the host
   * alone brings him back, at a point of his camp far from the flag. Absent: a spawn of his team.
   */
  camps?: boolean;
}

/** Metres per grid cell: about the size of the player's reach, so a query touches 1 to 4 cells. */
const CELL = 4;
/** Cell coordinates run from -OFF to OFF - 1: a 8 km square at 4 m, far more than any map. */
const OFF = 1024;

/** The key of the cell with integer coordinates (cx, cz). */
export const key = (cx: number, cz: number): number => (cx + OFF) * (2 * OFF) + cz + OFF;

/** Integer cell coordinate of a metre value, clamped to the keyed range. */
const at = (v: number, cell: number): number =>
  Math.min(Math.max(Math.floor(v / cell), -OFF), OFF - 1);

const EMPTY: readonly number[] = [];
/** Brush candidates in the one cell containing a point; the returned list is read-only. */
export const atPoint = (w: World, x: number, z: number): readonly number[] =>
  w.grid.get(key(at(x, w.cell), at(z, w.cell))) ?? EMPTY;

/** Builds the grid: each brush is listed in every cell its footprint covers. */
/** The tints of a world's textures, white first and each once: its props' (at slots that the brushes added round it never move), then its brushes'. The shader's palette (MAX_TINTS at most). */
export const tints = (def: Pick<WorldDef, 'brushes' | 'tints'>): Vec3[] => [
  ...new Map<string, Vec3>([
    ['1,1,1', [1, 1, 1]],
    ...(def.tints ?? []).map((t): [string, Vec3] => [`${t}`, t]),
    ...def.brushes.flatMap(({ tint }): [string, Vec3][] => (tint ? [[`${tint}`, tint]] : [])),
  ]).values(),
];

/** The super armours `w` lays: the map's, and in a ranked room its rankPlates after them. */
export const platesOf = (w: World): Vec3[] => [
  ...(w.def.plates ?? []),
  ...((w.ranked && w.def.rankPlates) || []),
];

/** The armour pickups `w` lays: the map's, none in a ranked room, where the rank gives the armour. */
export const vestsOf = (w: World): Vec3[] => (w.ranked ? [] : (w.def.vests ?? []));

/** The teams' racks of `w`, as TeamDef has them: none in a ranked room. */
export const racksOf = (w: World): readonly TeamDef[] => (w.ranked ? [] : w.def.teams);

/** The hand-made map a definition is (WorldDef.of), else the definition itself. */
export const ownOf = <D extends Pick<WorldDef, 'of'>>(def: D): D | WorldDef => def.of ?? def;

export const build = (from: WorldDef, cell = CELL): World => {
  const def = withWeak(from);
  const weak = weakOf(def);
  const grid = new Map<number, number[]>();
  def.brushes.forEach(({ min, max, falls }, i) => {
    if (falls) {
      return;
    }
    for (let cx = at(min[0], cell); cx <= at(max[0], cell); cx++) {
      for (let cz = at(min[2], cell); cz <= at(max[2], cell); cz++) {
        const k = key(cx, cz);
        const list = grid.get(k);
        if (list) {
          list.push(i);
        } else {
          grid.set(k, [i]);
        }
      }
    }
  });
  return {
    def,
    cell,
    grid,
    ...(def.relief ? { relief: raise(def.relief) } : {}),
    ...(def.doors ? { doors: def.doors.map(() => ({ open: 0, wait: 0 })) } : {}),
    ...(weak ? { weak } : {}),
    ...(def.caves ? { caves: cavesOf(def, weak) } : {}),
  };
};

/**
 * Puts the brush `i` in the grid or takes it off (weak/): off it, no body, ray or probe meets it. The lists
 * keep the order of the brushes, which the push out of two of them goes by, so a world opened and closed again is as built.
 */
export const setSolid = (w: World, i: number, solid: boolean): void => {
  const { min, max } = w.def.brushes[i];
  for (let cx = at(min[0], w.cell); cx <= at(max[0], w.cell); cx++) {
    for (let cz = at(min[2], w.cell); cz <= at(max[2], w.cell); cz++) {
      const k = key(cx, cz);
      const rest = (w.grid.get(k) ?? []).filter(j => j !== i);
      w.grid.set(k, solid ? [...rest, i].sort((a, b) => a - b) : rest);
    }
  }
};

/** The call of near() that last listed each brush, so a brush in several cells is listed once (the bots' mesh asks for hundreds). */
let marks = new Uint32Array(0);
let mark = 0;

/**
 * Indices of the brushes whose footprint may overlap the square of half side r around (x, z): every
 * brush listed in a cell the square touches, once each. A candidate list, not an exact overlap.
 */
export const near = (w: World, x: number, z: number, r: number): number[] => {
  const out: number[] = [];
  if (marks.length < w.def.brushes.length) {
    marks = new Uint32Array(w.def.brushes.length);
  }
  mark = (mark + 1) >>> 0 || (marks.fill(0), 1);
  for (let cx = at(x - r, w.cell); cx <= at(x + r, w.cell); cx++) {
    for (let cz = at(z - r, w.cell); cz <= at(z + r, w.cell); cz++) {
      for (const i of w.grid.get(key(cx, cz)) ?? []) {
        if (marks[i] !== mark) {
          marks[i] = mark;
          out.push(i);
        }
      }
    }
  }
  return out;
};

/**
 * Distance along the ray from o in the unit direction d to the first brush face or to the ground of
 * the relief, at most max. A ray that starts inside a brush hits at 0; one that starts on a face
 * and moves away from it does not hit it.
 * With `grow`, every brush is that much bigger on each side: the path of a sphere of that radius
 * (its corners square, and a brush is only found in the cells the ray crosses). With `sight`, it goes
 * through the closed windows (Brush.pane).
 */
export const ray = (w: World, o: Vec3, d: Vec3, max: number, grow = 0, sight = false): number => {
  let hit = faces(w, o, d, max, grow, sight);
  // A door less than half open is a wall to a shot and to the eye.
  w.doors?.forEach(({ open }, i) => {
    if (open < 0.5) {
      const { min, max } = w.def.doors![i];
      let [lo, hi] = [0, hit];
      for (let a = 0; a < 3; a++) {
        const [t0, t1] = d[a]
          ? [(min[a] - grow - o[a]) / d[a], (max[a] + grow - o[a]) / d[a]]
          : o[a] < min[a] - grow || o[a] > max[a] + grow
            ? [1, -1]
            : [-Infinity, Infinity];
        lo = Math.max(lo, Math.min(t0, t1));
        hi = Math.min(hi, Math.max(t0, t1));
      }
      if (lo <= hi && hi > 0) {
        hit = lo;
      }
    }
  });
  return w.relief ? trace(w, o, d, hit, grow) : hit;
};

/**
 * The brushes' share of ray(). Walks the grid cells the ray crosses (Amanatides and Woo), testing
 * the brushes of each against the exact slab test, and stops once the next cell starts beyond the
 * best hit or max. A brush spanning several cells is tested in each: the hit is the same, and
 * lists are short.
 */
const faces = (w: World, o: Vec3, d: Vec3, max: number, grow: number, sight: boolean): number => {
  const { cell, def } = w;
  let best = max;
  // Cell of the origin, step direction, distance to the next boundary and between boundaries.
  let cx = at(o[0], cell);
  let cz = at(o[2], cell);
  const sx = Math.sign(d[0]);
  const sz = Math.sign(d[2]);
  const nx = sx ? ((cx + (sx > 0 ? 1 : 0)) * cell - o[0]) / d[0] : Infinity;
  const nz = sz ? ((cz + (sz > 0 ? 1 : 0)) * cell - o[2]) / d[2] : Infinity;
  let tx = nx;
  let tz = nz;
  const dx = sx ? cell / Math.abs(d[0]) : Infinity;
  const dz = sz ? cell / Math.abs(d[2]) : Infinity;
  for (;;) {
    for (const i of w.grid.get(key(cx, cz)) ?? []) {
      const b = def.brushes[i];
      if (sight && b.pane) {
        continue;
      }
      let [lo, hi] = [0, best];
      for (let a = 0; a < 3 && lo <= hi; a++) {
        if (!d[a]) {
          // Parallel to the slab: inside it for the whole ray, or never.
          if (o[a] < b.min[a] - grow || o[a] > b.max[a] + grow) {
            hi = -1;
          }
          continue;
        }
        const t0 = (b.min[a] - grow - o[a]) / d[a];
        const t1 = (b.max[a] + grow - o[a]) / d[a];
        lo = Math.max(lo, Math.min(t0, t1));
        hi = Math.min(hi, Math.max(t0, t1));
      }
      // hi > 0: a ray on a face and leaving the box has hi = 0 and misses it.
      if (lo <= hi && hi > 0 && lo < best) {
        best = lo;
      }
    }
    const next = Math.min(tx, tz);
    // Past the keyed range nothing is listed: stop, whatever max is.
    if (next >= best || Math.abs(cx) > OFF || Math.abs(cz) > OFF) {
      return best;
    }
    if (tx < tz) {
      cx += sx;
      tx += dx;
    } else {
      cz += sz;
      tz += dz;
    }
  }
};

/** Whether a brush hides b from a; to a line of `sight`, a closed window does not. */
export const hidden = (w: World, a: Vec3, b: Vec3, sight = false): boolean => {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(dx, dy, dz);
  // A point on a face is not behind it: 0.1 mm of slack for rounding.
  return len > 0 && ray(w, a, [dx / len, dy / len, dz / len], len, 0, sight) < len - 1e-4;
};
