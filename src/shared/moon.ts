// Tranquility, the moon level (docs/MOON.md): a capture the flag in a crater, half gravity.
// Red's half (z 140 to 280) is written and flipped across z = 140; the rille, which stands on the
// line, is written once, symmetric by hand. The crater floor is a relief, at(), out to an ellipse
// of 600 by 720 m: in the arena (x 0..160, z 0..280) it lies on the floor's slabs, never under
// them, flat where a base, a pack or a route's jump needs it; only the rille and the notches of
// its lips have none. Compact on purpose: the local bundle carries it (budget in scripts/size.mjs).
import { ORBIT } from './constants/core';
import { TEAM_TINT } from './map';
import { BASE, DOME, DOORS, MODULES, TUBES, box, bx } from './moonbase';
import type { Bx, Vec3 } from './moonbase';
import { ORANGE } from './moon/dome';
import {
  BACK,
  CORNERS,
  DAIS,
  DAIS_STEP,
  FRONT,
  MASTS,
  PADS,
  RACKS,
  ROW,
  SILLS,
  STATION_AT,
  WEST_GAP,
} from './moon/layout';
import { RIFT, floor, pylons, voids } from './moon/rift';
import type { Crater } from './moon/crater';
import { station } from './station';
import type { Brush, Spawn, WorldDef } from './world';
import { ZED, STONE, CONCRETE, METAL, STEEL, PAINT } from './moon/constants';
import {
  BOWLS,
  RAMPS,
  MOUNDS,
  MOUND,
  RISE,
  PILLARS,
  SPIRES,
  DISHES,
  WRECK,
  SITES,
  FLATS,
} from './moon/sites';
import { STRIPS, across, at } from './moon/ground';
import { CRAGS, ghosts, lump } from './moon/rocks';
export { ZED } from './moon/constants';
export { MOUNDS, MOUND, RISE, FLATS } from './moon/sites';
export { STRIPS } from './moon/ground';
export { rockMid, rockOf } from './moon/rocks';

export { CRACKS, CROSSINGS, HOLLOW, PYLONS, SINKS, KICKERS } from './moon/cracks';
export { LIP, hops } from './moon/rift';
export { DAIS, DAIS_STEP, WEST_GAP } from './moon/layout';

const [RED, BLUE] = TEAM_TINT;

/** The twin of a box across the centre line. */
const mirror = ({ min, max }: Bx): Bx =>
  bx(min[0], min[1], ZED - max[2], max[0], max[1], ZED - min[2]);

/** Red's flag: in the middle of the hall, at the dome's centre, on top of the command dais. */
const FLAG = DOME[1];
/** A tier of the dais round (x, z) as boxes, ghosts: they overlap. */
const tier = (x: number, z: number, i: number, tint: Vec3): Brush[] => {
  const [r, y0, y1] = [DAIS[i], i * DAIS_STEP, (i + 1) * DAIS_STEP];
  return CORNERS.map(([h, d]) =>
    box(x - r * h, y0, z - r * d, x + r * h, y1, z + r * d, PAINT, CONCRETE, tint),
  );
};

export const LAYOUT = {
  /** Outside the arena: the dishes, the ramps (the middle of the lip and the unit way up it), the wreck. */
  dishes: [...DISHES, ...DISHES.map(([x, z]) => [x, ZED - z])],
  // A ramp on the centre line is its own twin.
  ramps: RAMPS.flatMap(([x, z, ax, az]) =>
    (z ? [1, -1] : [1]).map(m => [x + 16 * ax, ZED / 2 + m * (z + 16 * az), ax, m * az + 0]),
  ),
  wreck: WRECK,
  /** The craters of the relief, both sides: x, z, radius, depth as a share of it. */
  bowls: BOWLS.flatMap(([x, z, r, k = 0.17]) =>
    (z ? [1, -1] : [1]).map(m => [x, ZED / 2 + m * z, r, k]),
  ),
  /** Red's boulders, in the field and outside: blue's are their mirrors. */
  crags: CRAGS,
  /** Where the boulders stood, red's side (x, z, radius): pebbles lie thickest there. */
  sites: SITES,
  pillars: PILLARS,
  spires: SPIRES,
  domes: [DOME, [DOME[0], ZED - DOME[1]]],
  pads: [...PADS, ...PADS.map(([x, z, r]) => [x, ZED - z, r])],
  modules: [...MODULES, ...MODULES.map(mirror)],
  tubes: [...TUBES, ...TUBES.map(mirror)],
  masts: [...MASTS, ...MASTS.map(([x, z]) => [x, ZED - z])],
};

/** The hand-made crater as the scenery draws it (moon/crater.ts). */
export const CRATER: Crater = {
  rift: RIFT,
  crags: CRAGS,
  sites: SITES,
  bowls: LAYOUT.bowls,
  pillars: PILLARS,
  spires: SPIRES,
  flats: FLATS,
  strips: STRIPS,
};

/** The crater a moon map's scenery draws: a generated one's own, else the hand-made one. */
export const craterOf = (def: WorldDef): Crater => def.crater ?? CRATER;

/** The twin of a brush, a point or a spawn across the centre line. */
const flip = (b: Brush): Brush => ({
  ...b,
  min: [b.min[0], b.min[1], ZED - b.max[2]],
  max: [b.max[0], b.max[1], ZED - b.min[2]],
  tint: b.tint === RED ? BLUE : b.tint,
});
const flipPoint = ([x, y, z]: Vec3): Vec3 => [x, y, ZED - z];
/** The list and its twins, then the pieces by the rille. */
const both = (l: Vec3[], ...mid: Vec3[]) => [...l, ...l.map(flipPoint), ...mid];

/** Red's base, as a generated moon keeps it too (gen/moon/). */
export const HOME: Brush[] = [
  // The base: the dome's ghosts, the modules, the tubes and their stairs.
  ...BASE,
  // The flag's dais in the hall, four tiers up to 2 m, ghosts as all in the hall, drawn by
  // client/moonbase/dais.ts.
  ...DAIS.flatMap((_, i) => tier(DOME[0], FLAG, i, RED)).map(b => ({ ...b, ghost: true })),
  // The landing pads, their spaceships' (ship.ts: a solid body, not a brush), and masts by the tubes.
  // The pads are ghosts: client/moonscape/pad.ts draws the plate round its disc, not under it, where the
  // two flickered from high up (the user, 2027-01-02).
  ...PADS.map(([x, z, r]) => ({ ...box(x - r, 0, z - r, x + r, 0.25, z + r, METAL), ghost: true })),
  ...MASTS.map(([x, z]) => box(x - 0.2, 0, z - 0.2, x + 0.2, 10, z + 0.2, STEEL)),
];

/** Red's half: z from 140 to 280. */
const half: Brush[] = [
  // The crater floor, regolith, from the rille to the rim: ghosts, the scenery draws the relief
  // over them and the rille's rock. Out to 76 m from the centre line, the rift's grid: the lips,
  // the cracks, the sinkholes (moon/rift.ts).
  ...floor(),
  ...pylons(),
  ...[
    // Behind the rift's grid, out to the rim.
    box(0, -30, 216, 160, 0, 280, STONE),
    // A sill under each mound's lip, half a metre thick and as high as the ground behind it: a body
    // flying in under the crest meets rock. Past it the ground would lift it for free.
    ...MOUNDS.flatMap(x =>
      SILLS.map(a => [a, a + (a === -4 ? 8 : 2)])
        .map(([a, b]) => [
          x + a,
          x + b,
          MOUND * Math.min(across(x, x + a), across(x, x + b)) * (1 - 0.5 / RISE) - 0.12,
        ])
        .filter(r => r[2] > 0.3)
        .map(([a, b, y]) => box(a, 0, 148, b, y, 148.5, STONE)),
    ),
  ].map(b => ({ ...b, ghost: true })),
  ...HOME,
  // The west long jump: a spur of the lip into the rille, orange.
  box(12, -30, 148 - (16 - WEST_GAP) / 2, 24, 0, 148, PAINT, STONE, ORANGE),
  // The few boulders: each some forty boxes that follow its outline, drawn as one rock by the scenery.
  ...ghosts(CRAGS),
  ...DISHES.map(([x, z]) => lump(x, z, 0.4, 6)),
];

/** What stands on the centre line round the arena, symmetric as written, as a generated moon keeps it too: the rille's plugs, the wreck and the ramps' lamps. */
export const AROUND: Brush[] = [
  // The rille ends in the relief: a ghost plug under the ground at each end keeps a player in it.
  { ...box(-10, -30, 132, 0, 0, 148, STONE), ghost: true },
  { ...box(160, -30, 132, 170, 0, 148, STONE), ghost: true },
  // The wrecked lander's hull, wide enough to take in its beacon's mast (3.4 m west, 2.6 m south).
  {
    ...box(
      WRECK[0] - 3.6,
      -30,
      WRECK[1] - 3.6,
      WRECK[0] + 3.6,
      at(WRECK[0], WRECK[1]) + 3.5,
      WRECK[1] + 3.6,
      STONE,
    ),
    ghost: true,
  },
  // The orange lamps each side of a ramp's lip.
  ...LAYOUT.ramps.flatMap(([x, z, ax, az]) =>
    [-8, 8].map(c => lump(x + c * az, z - c * ax, 0.2, 2.2)),
  ),
];

/** What stands on the centre line, symmetric as written: the bridge, the stones, the spires, then AROUND. */
const centre: Brush[] = [
  // The bridge: a deck level with the floor and a low wall on each side.
  box(74, -1.5, 132, 86, 0, 148, METAL, STEEL),
  box(74, 0, 132, 74.4, 1.1, 148, CONCRETE),
  box(85.6, 0, 132, 86, 1.1, 148, CONCRETE),
  // The east stones, 1.2 m, 2.4 m, 1.2 m high: ghosts, the scenery draws a rock pillar round each.
  ...PILLARS.map(([x0, z0, x1, z1, y]) => ({ ...box(x0, -30, z0, x1, y, z1, STONE), ghost: true })),
  // The two spires with the power-ups, drawn as the stones are.
  ...SPIRES.map(([x0, z0, x1, z1, y]) => ({ ...box(x0, -30, z0, x1, y, z1, STONE), ghost: true })),
  ...AROUND,
];

/** Red's spawns behind the dome facing blue (yaw 0 looks toward -z): five in a row, three in front. */
const SPAWNS: Spawn[] = [
  ...FRONT.map((x): Spawn => [x, 0, ROW[0], 0]),
  ...BACK.map((x): Spawn => [x, 0, ROW[1], 0]),
];
const team = (z: number, s: Spawn[]) => {
  const side = (p: Vec3) => (z > ZED / 2 ? p : flipPoint(p));
  return {
    base: [80, DAIS.length * DAIS_STEP, z] as Vec3,
    spawns: s,
    rack: side(RACKS.rack),
    blade: side(RACKS.blade),
    rifle: side(RACKS.rifle),
    rail: side(RACKS.rail),
    flak: side(RACKS.flak),
    rocket: side(RACKS.rocket),
  };
};

/** The orbital station (station.ts): over the rille, between the edge of space and the ceiling. */
const [STATION_BRUSHES, STATION_DEF, STATION_DOOR] = station(STATION_AT[0], STATION_AT[1], ZED / 2);

export const MOON: WorldDef = {
  name: 'Tranquility',
  tag: 'Moon · half gravity',
  lore: 'A mining base left in a lunar crater, its domes still lit. Two crews fight for it in space helmets, under the Earth and a black sky. Jumps float twice as high, and a rille cuts the base in two.',
  brushes: [...half, ...half.map(flip), ...centre, ...STATION_BRUSHES],
  teams: [
    team(FLAG, SPAWNS),
    team(
      ZED - FLAG,
      SPAWNS.map(([x, y, z]): Spawn => [x, y, ZED - z, Math.PI]),
    ),
  ],
  // Health 4 (one in the dome), ammo 3 and rail cells 2 in a half, and by the rille two of each pack and one cell.
  packs: both(
    [
      [90, 0, 210],
      [118, 5, 226],
      [30, 0, 185],
      // In the dome, on the mezzanine's north balcony.
      [80, 3.5, 253.5],
    ],
    [45, 0, 162],
    [45, 0, 118],
  ),
  ammo: both(
    [
      [50, 0, 246],
      [103, 5, 200],
      [131, 0, 188],
    ],
    [103, 0, 164.5],
    [103, 0, 115.5],
  ),
  cells: both(
    [
      [106.5, 3.5, 226],
      [35, 0, 244],
    ],
    [80, 0, 140],
  ),
  // The armours: one on the module roof in each half, the nearer the rille, and one on the high
  // middle stone of the east crossing, which only its hops reach.
  vests: both([[107, 5, 200]], [132.5, 2.4, ZED / 2]),
  // The power-ups (the user, 2026-11-28): one on each spire in the rille.
  furies: [[(SPIRES[0][0] + SPIRES[0][2]) / 2, SPIRES[0][4], ZED / 2]],
  plates: [[(SPIRES[1][0] + SPIRES[1][2]) / 2, SPIRES[1][4], ZED / 2]],
  // Over the rille's bottom.
  floor: -26,
  // The crater floor, out to an ellipse of 600 by 720 m nobody crosses: none in the rille and the notches of its lips.
  relief: {
    hole: [0, 132, 160, 148],
    // The lips' notches, the cracks and the sinkholes.
    pits: voids(),
    bound: [80, ZED / 2, 300, 360],
    cell: 4,
    at,
  },
  // Low from the east, white and hard; a near black sky.
  sun: { dir: [0.87996, 0.40998, 0.23999], color: [3, 2.95, 2.85] },
  sky: [
    [0.002, 0.002, 0.006],
    [0.02, 0.02, 0.035],
  ],
  gravity: 0.5,
  // Three rovers a base, parked in sight before it, their noses toward the other base: in front of
  // the dome by the middle jump over the front crack, and one facing each two-way ramp over the
  // front crack (moon/rift.ts).
  rovers: [
    [90, 0, 208, 0],
    // Its nose toward the west ramp, off the way from it to the dome's door.
    [57, 0, 219, -0.33],
    [154, 0, 218, 0],
    [90, 0, ZED - 208, Math.PI],
    [57, 0, ZED - 219, Math.PI + 0.33],
    [154, 0, ZED - 218, Math.PI],
  ],
  // A combat ship on each landing pad, its nose toward the other base: red's, then blue's (homeOf()).
  ships: [
    ...PADS.map(([x, z]): Spawn => [x, 0.25, z, 0]),
    ...PADS.map(([x, z]): Spawn => [x, 0.25, ZED - z, Math.PI]),
  ],
  // The dome's door and the two airlocks of each base, and the station's command room door.
  doors: [...DOORS, ...DOORS.map(mirror), STATION_DOOR],
  scenery: 'moon',
  helmets: true,
  armor: true,
  seam: ORBIT.SEAM,
  station: STATION_DEF,
};

/**
 * Tranquility in survival (the user, 2026-12-11): no spaceships and no orbital station, its brushes,
 * its mission and its command room's door gone; the landing pads stay, as scenery. Built once, here,
 * and picked by mapOf() for host and client alike, so both build the same world.
 */
export const MOON_SURVIVAL: WorldDef = (() => {
  const def: WorldDef = {
    ...MOON,
    brushes: MOON.brushes.filter(b => !STATION_BRUSHES.includes(b)),
    doors: MOON.doors!.filter(d => d !== STATION_DOOR),
  };
  delete def.ships;
  delete def.station;
  return def;
})();
