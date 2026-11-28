// Tranquility, the moon level (docs/MOON.md): a capture the flag in a crater, half gravity.
// Red's half (z 140 to 280) is written and flipped across z = 140; the rille, which stands on the
// line, is written once, symmetric by hand. The crater floor is a relief, at(), out to an ellipse
// of 600 by 720 m: in the arena (x 0..160, z 0..280) it lies on the floor's slabs, never under
// them, flat where a base, a pack or a route's jump needs it; only the rille and the notches of
// its lips have none. Compact on purpose: the local bundle carries it (budget in scripts/size.mjs).
import { ORBIT, PLAYER_H, STEP_H } from './constants';
import { TEAM_TINT } from './map';
import { BASE, DOME, DOORS, MODULES, TUBES, box, bx } from './moonbase';
import type { Bx, Vec3 } from './moonbase';
import { hash, noise } from './relief';
import { HOLLOW, KICKER_RECTS, LIP, c1, floor, pylons, ramped, voids } from './moon/rift';
import { station } from './station';
import { TEX } from './types';
import type { Brush, Spawn, WorldDef } from './world';

/** The crater is 280 m long: a point at z has its twin at ZED - z. */
export const ZED = 280;
export { CRACKS, CROSSINGS, HOLLOW, LIP, PYLONS, SINKS, KICKERS, hops } from './moon/rift';
const [RED, BLUE] = TEAM_TINT;
const { STONE, CONCRETE, METAL, STEEL, PAINT } = TEX;

/**
 * The west long jump: the rille is 16 m wide, the spurs of the lip leave this much open. At half
 * gravity (GRAVITY 20 becomes 10) a jump of 7 m/s rises 2.45 m and hangs 1.4 s: a run flies 8.4 m,
 * a sprint 12.6 m, a dash adds about 1.2 m and more. At full gravity those are 4.2 and 6.3 m.
 */
export const WEST_GAP = 13.5;

/** The twin of a box across the centre line. */
const mirror = ({ min, max }: Bx): Bx =>
  bx(min[0], min[1], ZED - max[2], max[0], max[1], ZED - min[2]);

/** The domes' centres, the landing pads (x, z, radius), the modules, the tubes and the masts (centres), red's then blue's: what the scenery draws on. */
/** Two a base (the user, 2026-11-20: a second ship a team), the second west of the first. */
const PADS = [
  [40, 220, 13],
  [13.5, 220, 13],
];
/** By the tubes. The four at the pad's corners went (the user, 2026-11-14): a ship hit them for nothing. */
const MASTS = [
  [106.2, 230.4],
  [103.2, 212.4],
];

/** Red's flag: in the middle of the hall, at the dome's centre, on top of the command dais. */
const FLAG = DOME[1];
/**
 * The flag's dais (the user, 2026-11-27, round on 2026-11-28): four round tiers of a step each
 * (STEP_H), their radii bottom first, round the flag at 2 m: the top takes the flag's whole reach,
 * the bottom leaves 1.1 m before the mezzanine's stairs. Each tier collides as crossed boxes (see
 * `tier()`); client/moonbase/dais.ts draws the true circles.
 */
export const DAIS = [4.3, 3.55, 2.8, 2.05];
export const DAIS_STEP = STEP_H;
/**
 * The crossed boxes of a tier, their half sides along x and z over its radius: corners every 10
 * degrees from 5 (45 among them, the box under the flag's reach), pushed out so the union is as
 * much out of the circle at a corner as it is in at the notch between two (4.7 % of the radius).
 * Written out, not computed: Math.cos is not the same on every engine and the room must agree.
 */
const HALF = [
  [1.043, 0.091],
  [1.011, 0.271],
  [0.949, 0.442],
  [0.858, 0.6],
];
const CORNERS = [...HALF, [0.74, 0.74], ...HALF.map(([h, d]) => [d, h]).reverse()];
/** A tier of the dais round (x, z) as boxes, ghosts: they overlap. */
const tier = (x: number, z: number, i: number, tint: Vec3): Brush[] => {
  const [r, y0, y1] = [DAIS[i], i * DAIS_STEP, (i + 1) * DAIS_STEP];
  return CORNERS.map(([h, d]) =>
    box(x - r * h, y0, z - r * d, x + r * h, y1, z + r * d, PAINT, CONCRETE, tint),
  );
};

const sm = (t: number) => c1(t) * c1(t) * (3 - 2 * c1(t));
const far = (a: number, b: number) => Math.sqrt(a * a + b * b);

// The relief's pieces, x and the distance from the centre line (so blue's half is red's mirror).
/**
 * Craters, x, z, radius and how deep as a share of the radius: a bowl under a rim, both wandering
 * with the bearing (the rim is 0.03 to 0.075 of the radius high and up to 10 % nearer or further),
 * flat for 4 m. The first is the Bowl; the small ones by a big one's rim are its secondaries.
 */
const BOWLS = [
  [-100, 0, 46, 0.13],
  [-4, 224, 36, 0.12],
  [110, 236, 16],
  [-112, 108, 14],
  [236, 170, 13],
  [-52, 230, 10],
  [80, 184, 14],
  [150, 250, 13],
  [-36, 168, 10],
  [200, 152, 12],
  [262, 134, 14],
  [240, 150, 9],
  [-140, 60, 12],
  [-66, 60, 9],
  [40, 262, 10],
  [118, 200, 11],
];
/** Jump ramps, where the rise starts and the unit way up: 16 m long, 5.6 m high (19 degrees), 12 m wide, the lip flat for 4 m (no knife edge under a rover). */
const RAMPS = [
  [-20, 0, -1, 0],
  [192, 124, 0, -1],
  [64, 236, 1, 0],
  [-60, 100, 0, 1],
];
/** The ridge east of the arena (x, the z its crest ends at) and the antennas' hill south-east (x, z). */
const [RIDGE, HILL] = [
  [248, 64],
  [180, 200],
];
/**
 * The mounds by the rille, their middle x: a ramp up to the lip, RISE m long and MOUND m high (21
 * degrees), 8 m wide with 8 m of flank each side. A rover at speed flies the 16 m to the twin
 * across and lands on its back.
 */
export const MOUNDS = [48, 144];
export const [MOUND, RISE] = [3, 8];
/**
 * Where the field stays flat at y 0, x0, z0, x1, z1 with z from the centre line: the landing pad,
 * the dome and the spawns, the modules and tubes, the two rovers, the packs on the
 * floor, the run-up to each mound. The relief is 0 for 6 m round each (so the lattice's
 * triangles are level over it) and back to itself 6 m further. The lips need none: the field
 * starts 12 m behind them.
 */
export const FLATS = [
  [27, 67, 53, 93],
  [0.5, 67, 26.5, 93],
  [56, 74, 104, 133],
  [96, 56, 125, 90],
  [88, 66, 92, 70],
  // Where the field's rover stood: still level, by the rock beside it.
  [98, 36, 102, 40],
  [55, 77, 59, 81],
  [152, 76, 156, 80],
  [30, 45, 30, 45],
  [131, 48, 131, 48],
  [50, 106, 50, 106],
  [35, 104, 35, 104],
  [103, 24.5, 103, 24.5],
  [45, 20, 51, 54],
  // The hollow's middle: the field is level round it, the bowl goes down from there.
  [114, 36, 114, 36],
  [141, 20, 147, 54],
];
/** The boulder field south-west: x, z, radius. */
const FIELD = [
  [0, 0, 4.5],
  [-14, 6, 3],
  [10, -12, 3.5],
  [16, 10, 2.5],
  [-8, -16, 2.2],
  [-20, -8, 3.8],
  [6, 18, 3],
  [22, -4, 2],
  [-12, 20, 2.4],
].map(([x, z, r]) => [x - 50, z + 330, r]);
/** The east stepping stones in the rille, x0, z0, x1, z1 and the top. */
const PILLARS = [
  [126, 143, 131, 147, 1.2],
  [130, 138.5, 135, 141.5, 2.4],
  [126, 133, 131, 137, 1.2],
];
/**
 * Two rock spires in the middle of the rille on the centre line, a power-up on each (the user,
 * 2026-11-28): x0, z0, x1, z1 and the top, drawn as the stones are. 7 to 8 m from either lip and
 * over 2 m up: a sprint, a double jump and a pull up, over the void. The double damage on the
 * west one, the super armour on the east one, in sight of the bridge.
 */
const SPIRES = [
  [49.1, 139.1, 50.9, 140.9, 2.6],
  [115.1, 139.1, 116.9, 140.9, 2.3],
];
/** The three dishes on the hill and the lander wrecked in the Bowl. */
const DISHES = [
  [180, 340],
  [173, 346],
  [186, 347],
];
const WRECK = [BOWLS[0][0] - 4.5, ZED / 2];
/** Where the boulders stood, red's (x, z, radius): the field's six stones, those along the three walls of the half, and the boulder field's. No rock there now, no box: the scenery scatters pebbles thickest round each. */
const SITES = [
  [8, 184, 2.5],
  [36, 156.5, 3.1],
  [72, 159.5, 1.9],
  [100, 167, 2.8],
  [128, 177.5, 3.4],
  [14, 164, 2.2],
  ...Array.from({ length: 36 }, (_, i) => {
    const h = (k: number) => hash(i, k, 41);
    const b = Math.floor(h(1) * 3);
    const [x, z0] =
      b < 2 ? [(b ? 151 : 0) + h(2) * 9, 150 + h(3) * 122] : [5 + h(2) * 150, 273 + h(3) * 7];
    return [x, z0 + (b === 0 && Math.abs(z0 - 174) < 8 ? 16 : 0), 0.6 + 2.4 * h(4) * h(4)];
  }),
  ...FIELD,
];

/** What the craters dig and raise at (x, z from the centre line). */
const bowls = (x: number, z: number) => {
  let h = 0;
  for (const [cx, cz, r, k = 0.17] of BOWLS) {
    const d = far(x - cx, z - cz);
    // The bearing, as a point on a circle: the noises of the rim's radius and height turn with it.
    const [ux, uz] = d ? [(x - cx) / d, (z - cz) / d] : [1, 0];
    const q = (d / r) * (0.9 + 0.2 * noise(2.5 * ux + 0.37 * cx, 2.5 * uz + 0.21 * cz, 9));
    const rim = 0.03 + 0.045 * noise(4 * ux - 0.1 * cz, 4 * uz + 0.1 * cx, 10);
    // The rim is flat for 4 m: a rover's belly clears it.
    const s = 1 - c1((q - 1 - 4 / r) / 0.6);
    h += r * (q < 1 ? (k + rim) * q * q - k : rim * s * s);
  }
  return h;
};

/**
 * How much of a mound's height there is at x, across it: all of it for 4 m each side of its
 * middle cx, none 8 m further, and none over the spurs that close the rille's east end. Straight
 * between the lattice's lines, so the ground between two nodes is what at() says.
 */
const across = (cx: number, x: number) => {
  const f = (u: number) => c1((12 - Math.abs(u - cx)) / 8) * c1((152 - u) / 4);
  const x0 = 4 * Math.floor(x / 4);
  return f(x0) + ((f(x0 + 4) - f(x0)) * (x - x0)) / 4;
};

/**
 * Where the small relief stays out, besides FLATS: the strips whose jumps are measured, x0, z0, x1,
 * z1 with z from the centre line. The west long jump's take-off and landing, the bridge's ends,
 * the east stones' approaches, and the two mounds a rover flies the rille from with their flanks
 * (their run-ups are in FLATS). All to 16 m from the centre line, where the field's mounds begin
 * at the nearest: what was level there stays level.
 */
export const STRIPS = [
  [8, 0, 28, 16],
  [70, 0, 90, 16],
  [122, 0, 139, 16],
  [36, 0, 60, 16],
  [132, 0, 156, 16],
];
/**
 * The small relief, laid over everything: the moon is rugged, no ground is dead flat for long.
 * `out` is how far out of the arena (under 0: in it). The lattice is 4 m: it carries hummocks and
 * pans from 8 m across, no less (what is finer is drawn only), and a patch is exactly level only
 * if every node within 5.7 m of it is, so a level patch costs 6 m of margin whatever its size. In
 * the arena, over the slabs, only hummocks (up to 0.45 m, nothing under the floor), gentle;
 * outside, hummocks, shallow pans and a slow swell, -0.45 to 0.55 m, on every 10 m or so. It is
 * exactly 0 on the arena's edge (the slabs end there), on the lips, on
 * STRIPS, on FLATS (a base, a rover's place; 1.8 m round a pack or a spawn), and stays off
 * the jump ramps outside with their run-ups and landings, the craters and the dishes' hill.
 */
const rough = (x: number, z: number, out: number) => {
  const gap = (l: number[][], by: number, over: number) =>
    l.reduce(
      (m, [x0, z0, x1, z1]) =>
        m * sm((far(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0)) - by) / over),
      1,
    );
  if (out < 0) {
    // The lip here and 6 m each way, as deep as it gets.
    const i = Math.min(Math.max(Math.floor(x), 6), LIP.length - 7);
    const lip = Math.max(...LIP.slice(i - 6, i + 7), 0);
    return (
      (0.6 * Math.max(noise(x / 5, z / 5, 61) - 0.42, 0) +
        0.25 * Math.max(noise(x / 9, z / 9, 67) - 0.5, 0)) *
      sm(-out / 4) *
      sm((z - 14 - lip) / 3) *
      // A point (a pack, a spawn) is level for 1.8 m round it; a base's rectangle to its edge.
      gap(
        FLATS.filter(f => f[0] === f[2]),
        7.5,
        2,
      ) *
      gap(
        FLATS.filter(f => f[0] < f[2]),
        5.7,
        2,
      ) *
      gap(STRIPS, 5.7, 2)
    );
  }
  let m = sm(out / 4) * (Math.abs(x - 80) < 96 ? sm((z - 10) / 6) : 1);
  for (const [rx, rz, ax, az] of RAMPS) {
    const [p, q] = [x - rx, z - rz];
    const a = p * ax + q * az;
    m *= sm(
      (far(Math.max(-22 - a, a - 38, 0), Math.max(Math.abs(p * az - q * ax) - 10, 0)) - 2) / 4,
    );
  }
  // Nor on a crater and its rim (the rim of a small one is no higher than a hummock), nor on the dishes' hill, as steep as a body stands on.
  for (const [cx, cz, r] of BOWLS) {
    m *= sm((far(x - cx, z - cz) / r - 1.3) / 0.25);
  }
  m *= sm((far(x - HILL[0], z - HILL[1]) - 40) / 20);
  return (
    (0.75 * Math.max(noise(x / 5, z / 5, 61) - 0.42, 0) -
      0.8 * Math.max(noise(x / 7, z / 7, 63) - 0.6, 0) +
      0.25 * (noise(x / 11, z / 11, 65) - 0.5)) *
    m
  );
};

/**
 * The height of the crater floor round the arena. Only + - * /, Math.sqrt, Math.abs, min, max, floor
 * and the integer hash: every engine builds the same lattice. In the arena, the field (see FLATS)
 * and the mounds; exactly 0 for 12 m round it (a rectangle on lattice lines, so between the nodes
 * too); then rolling hills, the pieces above, then the crater wall: it starts 0.78 of the way to the bound,
 * is 20 m high on it and, past it where nobody goes, rounds off under a crest of 28 to 48 m that
 * rolls slowly and falls to the plain at 1.65 of the bound. Lower than the ranges drawn far behind it.
 */
const at = (x: number, z: number): number => {
  z = Math.abs(z - ZED / 2);
  const k = far((x - 80) / 300, z / 360);
  const t = Math.max((k - 0.78) / 0.22, 0);
  const dug = bowls(x, z);
  // How far out of the arena (under 0: in it).
  const out = Math.max(Math.abs(x - 80) - 80, z - 140);
  let h =
    sm((out - 12) / 48) *
    (1 - 0.7 * sm(t)) *
    (16 * noise(x / 96, z / 96, 1) +
      6 * noise(x / 52, z / 52, 4) +
      5 * noise(x / 36, z / 36, 2) +
      1.4 * noise(x / 22, z / 22, 3) -
      14.2);
  if (out < 0) {
    // The field: swells and mounds over the slabs, never under them, flat by the lips, the edge and the FLATS.
    // It starts 16 to 26 m from the centre line, not along a ruled line.
    let m = sm((z - 16 - 10 * noise(x / 19, 0.5, 37)) / 8) * sm(-out / 10);
    for (const [x0, z0, x1, z1] of FLATS) {
      // (A point is level for 1.8 m round it as it is walked on: every node within 7.5 m.)
      m *= sm(
        (far(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0)) - (x0 < x1 ? 6 : 7.5)) / 6,
      );
    }
    // Under the rovers' ramps: level, the field back 6 m past them.
    for (const [x0, z0, x1, z1] of KICKER_RECTS) {
      m *= sm(far(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0)) / 6);
    }
    h =
      m *
      Math.min(
        Math.max(4.8 * noise(x / 15, z / 15, 21) - 0.9, 0) +
          Math.max(3 * noise(x / 31, z / 31, 23) - 0.6, 0),
        2.6,
      );
    // The hollow: the field gives way to a bowl, back to 0 by the edge of its square.
    const s = sm((10 - far(x - HOLLOW[0], z - (HOLLOW[1] - ZED / 2))) / 8);
    h = h * (1 - s) - HOLLOW[2] * s;
    for (const cx of MOUNDS) {
      h += MOUND * c1((8 + RISE - z) / RISE) * across(cx, x);
    }
    // The rovers' ramps over the cracks (moon/rift.ts).
    h += ramped(x, z);
    // No relief in the rille: its nodes are the lips'.
    h = z < 8 ? 0 : h;
  }
  h += dug + rough(x, z, out) * (1 - sm(t));
  for (const [rx, rz, ax, az] of RAMPS) {
    const [p, q] = [x - rx, z - rz];
    const a = p * ax + q * az;
    h += 5.6 * c1(Math.min(a / 16, (32 - a) / 12)) * c1((18 - Math.abs(p * az - q * ax)) / 12);
  }
  const d = c1(far(x - RIDGE[0], Math.max(z - RIDGE[1], 0)) / 36);
  h += 12 * (1 - d * d) * (1 - d * d) + 8 * sm((36 - far(x - HILL[0], z - HILL[1])) / 24);
  let w = 10 * t * (1 + t);
  if (k > 1) {
    // Past the bound the wall rounds off under a crest that rolls slowly (170 m and 70 m to a wave: no tooth on the skyline), then falls to the plain.
    const crest = 28 + 14 * noise(x / 170, z / 170, 5) + 6 * noise(x / 70, z / 70, 7);
    const soft = 10 * sm((k - 1) / 0.1);
    w =
      ((w + crest - Math.sqrt((w - crest) * (w - crest) + soft * soft)) / 2) *
      (1 - sm((k - 1.3) / 0.35));
  }
  // Soften the ridge where rovers can now cross behind the dome.
  h *= 1 - 0.55 * sm((16 - far(x - 44, z - 122)) / 10);
  // The Bowl's floor stays 5 m over the kill floor.
  return Math.max(h, -14.5) + w;
};

type V3 = [number, number, number];
/** How high a rock's middle is over the ground: three tenths of its height, and 0.6 m or half its height if less. Its widest is there, its flank steep down to the ground: a body is stopped at its foot. */
export const rockMid = (H: number) => Math.max(0.3 * H, Math.min(0.5 * H, 0.8));
/**
 * The form of a boulder of radius R and height H from a seed: how far it reaches from its middle
 * (rockMid() over the ground) along a unit vector. A rounded solid, no plane in it:
 * an ellipsoid stretched unevenly on its three axes and turned by the seed, upright under its
 * middle (it stands in the regolith, as wide at the ground as at its middle) and a dome over it, swollen and shrunk by two low octaves
 * of noise with the bearing (large soft lobes), with one gentle hollow and one flatter side. Only
 * + - * /, Math.sqrt and the hash: the boxes below come from it on every side.
 */
export const rockOf = (s: number, R: number, H: number) => {
  const h = (k: number) => hash(s, k, 131);
  const flat = (k: number) => {
    const [a, b] = [2 * h(k) - 1, 2 * h(k + 1) - 1];
    const l = Math.sqrt(a * a + b * b) || 1;
    return [a / l, b / l];
  };
  const [cx, sx] = flat(1);
  const [a, b] = [R * (0.9 + 0.25 * h(3)), R * (0.68 + 0.22 * h(4))];
  const lean = 0.3 * h(9) - 0.15;
  const [hx, hz] = flat(5);
  const [fx, fz] = flat(7);
  const swell = (u: V3) => {
    const n =
      0.8 +
      0.28 * noise(1.1 * u[0] + s, 1.1 * u[2] + 0.9 * u[1], s) +
      0.1 * noise(2.3 * u[0] - s, 2.3 * u[2] + 1.7 * u[1], s + 1);
    const hollow = c1((0.8 * (u[0] * hx + u[2] * hz) + 0.6 * u[1] - 0.55) / 0.45);
    const side = c1((0.954 * (u[0] * fx + u[2] * fz) + 0.3 * u[1] - 0.4) / 0.6);
    return n * (1 - 0.14 * hollow * hollow) * (1 - 0.16 * side * side);
  };
  const cu = (H - rockMid(H)) / swell([0, 1, 0]);
  const deep = rockMid(H) + 0.7 * H;
  const reach = (u: V3): number => {
    if (u[1] < 0) {
      // Under its middle it goes straight down, as wide as at its middle on that bearing, to a flat bottom under the ground.
      const l = Math.sqrt(u[0] * u[0] + u[2] * u[2]);
      return l < 1e-6 ? deep : Math.min(reach([u[0] / l, 0, u[2] / l]) / l, deep / -u[1]);
    }
    // Over it, it leans a little one way.
    const x = (u[0] * cx + u[2] * sx - lean * u[1]) / a;
    const z = (u[2] * cx - u[0] * sx - (0.15 - lean) * u[1]) / b;
    const q = (u[1] * u[1]) / (cu * cu);
    // Two parts of an ellipse and one of a squarer solid: (A + 0.65 q) T + 0.35 (q T)^2 = 1, T the square of the reach.
    const [D, E] = [x * x + z * z + 0.65 * q, 0.35 * q * q];
    const T = E < 1e-12 ? 1 / D : (Math.sqrt(D * D + 4 * E) - D) / (2 * E);
    return Math.sqrt(T) * swell(u);
  };
  return { reach };
};

/**
 * The boxes a boulder collides with, x0, y0, z0, x1, y1, z1 round its middle: what stops a body is
 * where the rock is drawn. From `lo` (the ground round it) to its top it is cut in layers: up to
 * `band` (a body's height over the ground) a layer ends where the rock has moved in or out by
 * FIT[0] on a bearing, or at 0.9 m; over it by FIT[1], or at 1.5 m; none thinner than 0.25 m. In
 * each a grid of points says where the rock is at the layer's foot and top (a box may stand 7 cm
 * out of it), and boxes are picked on it one after the other: the largest first, then the one
 * that brings the most of the outline within FIT[2] (FIT[3] over the band) of a box, overlapping
 * one already there, until the whole outline is. No crack between them.
 */
/** How far over the ground a rock's first layer of boxes goes: more than a body steps up, from ground a little higher. */
const WALL = STEP_H + 0.2;
const FIT = [0.16, 0.3, 0.16, 0.3];
const fitted = (
  { reach }: ReturnType<typeof rockOf>,
  R: number,
  lo: number,
  band: number,
  foot: number,
) => {
  /**
   * The rock's outline at a height: how far it goes from its axis on 8 m bearings, m to each side
   * of a square round it (no Math.cos), 7 cm out of it; then whether a point is in that outline.
   */
  const outline = (y: number, m: number) => {
    const o = new Float64Array(8 * m);
    const u: V3 = [0, 0, 0];
    for (let k = 0; k < 8 * m; k++) {
      const t = ((k % (2 * m)) + 0.5) / m - 1;
      const side = Math.floor(k / (2 * m));
      const l = Math.sqrt(1 + t * t) * (side > 1 ? -1 : 1);
      const dx = (side % 2 ? -t : 1) / l;
      const dz = (side % 2 ? 1 : t) / l;
      let p = 0;
      let q = 1.6 * R;
      for (let it = 0; it < 8; it++) {
        const r = (p + q) / 2;
        const d = Math.sqrt(r * r + y * y);
        u[0] = (r * dx) / d;
        u[1] = y / d;
        u[2] = (r * dz) / d;
        if (d <= reach(u) + 0.07) {
          p = r;
        } else {
          q = r;
        }
      }
      o[k] = p;
    }
    return o;
  };
  const within = (o: Float64Array, x: number, z: number) => {
    const m = o.length / 8;
    const wide = Math.abs(x) >= Math.abs(z);
    if (Math.abs(x) + Math.abs(z) < 1e-9) {
      return true;
    }
    const side = wide ? (x > 0 ? 0 : 2) : z > 0 ? 1 : 3;
    const t = wide ? z / x : -x / z;
    // Between the two bearings it lies between, along the square's side.
    const f = (t + 1) * m - 0.5 + side * 2 * m;
    const k = Math.floor(f);
    const r = o[(k + 8 * m) % (8 * m)] * (1 - (f - k)) + o[(k + 1) % (8 * m)] * (f - k);
    return x * x + z * z <= r * r;
  };
  const top = reach([0, 1, 0]) - 0.1;
  const c = Math.max(0.07, Math.min(0.12, R / 12));
  const out: number[][] = [];
  // The layers' heights, then the outline at each. The first goes WALL over the highest ground round the rock: a body or a
  // rover's is stopped by it and steps onto nothing. A rock no higher than that is walked over, up its layers.
  const wall = band - PLAYER_H + WALL;
  const cuts = [lo];
  for (let a = lo; a < top - 1e-9;) {
    const shift = a < band - 1e-9 ? FIT[0] : FIT[1];
    const base = outline(a + 0.03, 2);
    let b = Math.min(a === lo && wall < top - 0.3 ? wall : a + 0.25, top);
    while (
      b < top &&
      b - a < 0.9 &&
      outline(Math.min(b + 0.1, top), 2).every((r, k) => Math.abs(r - base[k]) <= shift)
    ) {
      b = Math.min(b + 0.1, top);
    }
    a = top - b < 0.15 ? top : b;
    cuts.push(a);
  }
  const lines = cuts.map((y, k) => outline(k ? y : y + 0.03, 8));
  for (let l = 0; l + 1 < cuts.length; l++) {
    const [a, b] = [cuts[l], cuts[l + 1]];
    const near = a < band - 1e-9 ? FIT[2] : FIT[3];
    // The grid: as wide as the rock is in this layer.
    const n = Math.ceil(Math.min(Math.max(...lines[l]), Math.max(...lines[l + 1])) / c) + 1;
    const N = 2 * n + 1;
    const inl = new Uint8Array(N * N);
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const [x, z] = [(i - n) * c, (j - n) * c];
        inl[i + j * N] = within(lines[l], x, z) && within(lines[l + 1], x, z) ? 1 : 0;
      }
    }
    const NEAR = Math.max(1, Math.round(near / c));
    const on = (i: number, j: number) => i >= 0 && i < N && j >= 0 && j < N && inl[i + j * N] > 0;
    // The outline: points in the rock with a neighbour out of it. `left` counts those no box is near yet, summed from the corner.
    const edge = new Uint8Array(N * N);
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        edge[i + j * N] =
          on(i, j) && !(on(i - 1, j) && on(i + 1, j) && on(i, j - 1) && on(i, j + 1)) ? 1 : 0;
      }
    }
    // Every box on the grid that is in the rock and no wider box holds: between two columns, each run of points in all of them.
    const rects: number[][] = [];
    const all = new Uint8Array(N);
    // Between every other column on a wide grid.
    const hop = N > 48 ? 2 : 1;
    for (let i0 = 0; i0 < N; i0 += hop) {
      all.fill(1);
      for (let i1 = i0; i1 < N; i1++) {
        let any = false;
        for (let j = 0, from = 0; j <= N; j++) {
          all[j] = j < N && all[j] && inl[i1 + j * N] ? 1 : 0;
          if (!all[j]) {
            if (j - 1 - from >= 2 && i1 - i0 >= 2 && (i1 - i0) % hop === 0) {
              rects.push([i0, from, i1, j - 1]);
            }
            any ||= j - 1 > from;
            from = j + 1;
          }
        }
        if (!any) {
          break;
        }
      }
    }
    const sum = new Int32Array((N + 1) * (N + 1));
    const count = (i0: number, j0: number, i1: number, j1: number) => {
      const [a0, b0, a1, b1] = [
        Math.max(i0, 0),
        Math.max(j0, 0),
        Math.min(i1, N - 1) + 1,
        Math.min(j1, N - 1) + 1,
      ];
      return (
        sum[a1 + b1 * (N + 1)] -
        sum[a0 + b1 * (N + 1)] -
        sum[a1 + b0 * (N + 1)] +
        sum[a0 + b0 * (N + 1)]
      );
    };
    const picked: number[][] = [];
    for (let k = 0; k < 40 && rects.length; k++) {
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          sum[i + 1 + (j + 1) * (N + 1)] =
            edge[i + j * N] +
            sum[i + (j + 1) * (N + 1)] +
            sum[i + 1 + j * (N + 1)] -
            sum[i + j * (N + 1)];
        }
      }
      let [best, score] = [-1, 0];
      for (let m = 0; m < rects.length; m++) {
        const q = rects[m];
        if (k && !picked.some(p => q[0] < p[2] && p[0] < q[2] && q[1] < p[3] && p[1] < q[3])) {
          continue;
        }
        const area = (q[2] - q[0]) * (q[3] - q[1]);
        const gain = k ? count(q[0] - NEAR, q[1] - NEAR, q[2] + NEAR, q[3] + NEAR) : 2;
        const v = k ? gain * 1e6 + area : area;
        if (gain >= 2 && v > score) {
          [best, score] = [m, v];
        }
      }
      if (best < 0) {
        break;
      }
      const [i0, j0, i1, j1] = rects[best];
      picked.push(rects[best]);
      for (let i = Math.max(i0 - NEAR, 0); i <= Math.min(i1 + NEAR, N - 1); i++) {
        for (let j = Math.max(j0 - NEAR, 0); j <= Math.min(j1 + NEAR, N - 1); j++) {
          edge[i + j * N] = 0;
        }
      }
      out.push([(i0 - n) * c, l ? a : foot, (j0 - n) * c, (i1 - n) * c, b, (j1 - n) * c]);
    }
  }
  return out;
};

/** The ground as it is walked on: at()'s 4 m lattice, each square two triangles, as ground() in relief.ts reads it. */
const walked = (x: number, z: number) => {
  const [i, j] = [Math.floor(x / 4), Math.floor(z / 4)];
  const [fu, fv] = [x / 4 - i, z / 4 - j];
  const h = (u: number, v: number) => at(4 * (i + u), 4 * (j + v));
  const [a, d] = [h(0, 0), h(1, 1)];
  return fu >= fv
    ? a + (h(1, 0) - a) * fu + (d - h(1, 0)) * fv
    : a + (h(0, 1) - a) * fv + (d - h(0, 1)) * fu;
};
/** A rock of the map: where its middle is over the ground (x, the ground's height, z), its radius, height and seed, and the boxes it collides with (x0, y0, z0, x1, y1, z1), inside what rockOf() draws. */
const crag = (x: number, z: number, R: number, H: number, s: number) => {
  const g = walked(x, z);
  const y = g + rockMid(H);
  // The ground round it: a body meets the rock from the lowest of it to its height over the highest.
  const span = [-3, -2, -1, 0, 1, 2, 3].map(k => 0.4 * R * k);
  const round = span.map(u => span.map(v => walked(x + u, z + v)));
  // Not under the rock itself, which goes two thirds of its height under its middle's ground.
  const lo = Math.max(Math.min(...round.flat()), g - 0.55 * H);
  const band = Math.max(...round.flat()) + PLAYER_H;
  return {
    at: [x, g, z],
    R,
    H,
    s,
    parts: fitted(rockOf(s, R, H), R, lo - y, band - y, lo - 0.5 - y).map(
      ([x0, y0, z0, x1, y1, z1]) => [x + x0, y + y0, z + z0, x + x1, y + y1, z + z1],
    ),
  };
};
/**
 * The few boulders left, red's (x, z, radius, height, seed): four in the arena's field, cover
 * between the base and the rille (the third stands where a sprint aslant would clear the rille by
 * the bridge's east end); two where the boulder field was; one by the west lane, one by the east.
 * None under 1.8 m: a low one would be walked over, and the pebbles do that.
 */
const ROCKS = [
  [36, 156.5, 3.1, 3.45, 62],
  [72, 159.5, 1.86, 1.84, 63],
  [100, 167, 2.79, 2.99, 64],
  [128, 177.5, 3.41, 3.68, 65],
  [-50, 330, 3.6, 2.9, 100],
  [-64, 336, 2.4, 1.9, 101],
  [-14, 204, 2.4, 1.9, 110],
  [176, 212, 2.8, 2.3, 111],
];
/** Red's boulders, each with the boxes it collides with; blue's are their mirrors. */
const CRAGS = ROCKS.map(([x, z, R, H, s]) => crag(x, z, R, H, s));
const ghosts = (l: { parts: number[][] }[]): Brush[] =>
  l
    .flatMap(c => c.parts)
    .map(([x0, y0, z0, x1, y1, z1]) => ({ ...box(x0, y0, z0, x1, y1, z1, STONE), ghost: true }));

/** The ghost under a drawn rock or mast: a box of half side s from under the ground to h above it. */
const lump = (x: number, z: number, s: number, h: number): Brush => ({
  ...box(x - s, at(x, z) - 6, z - s, x + s, at(x, z) + h, z + s, STONE),
  ghost: true,
});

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
      [-12, -10, -8, -6, -4, 4, 6, 8, 10]
        .map(a => [a, a + (a === -4 ? 8 : 2)])
        .map(([a, b]) => [
          x + a,
          x + b,
          MOUND * Math.min(across(x, x + a), across(x, x + b)) * (1 - 0.5 / RISE) - 0.12,
        ])
        .filter(r => r[2] > 0.3)
        .map(([a, b, y]) => box(a, 0, 148, b, y, 148.5, STONE)),
    ),
  ].map(b => ({ ...b, ghost: true })),
  // The base: the dome's ghosts, the modules, the tubes and their stairs.
  ...BASE,
  // The flag's dais in the hall, four tiers up to 2 m, ghosts as all in the hall, drawn by
  // client/moonbase/dais.ts.
  ...DAIS.flatMap((_, i) => tier(DOME[0], FLAG, i, RED)).map(b => ({ ...b, ghost: true })),
  // The landing pads, their spaceships' (ship.ts: a solid body, not a brush), and masts by the tubes.
  ...PADS.map(([x, z, r]) => box(x - r, 0, z - r, x + r, 0.25, z + r, METAL)),
  ...MASTS.map(([x, z]) => box(x - 0.2, 0, z - 0.2, x + 0.2, 10, z + 0.2, STEEL)),
  // The west long jump: a spur of the lip into the rille, orange.
  box(12, -30, 148 - (16 - WEST_GAP) / 2, 24, 0, 148, PAINT, STONE, [1, 0.42, 0.08]),
  // The few boulders: each some forty boxes that follow its outline, drawn as one rock by the scenery.
  ...ghosts(CRAGS),
  ...DISHES.map(([x, z]) => lump(x, z, 0.4, 6)),
];

/** What stands on the centre line, symmetric as written: the bridge, the stones, the rille's plugs and the wreck. */
const centre: Brush[] = [
  // The bridge: a deck level with the floor and a low wall on each side.
  box(74, -1.5, 132, 86, 0, 148, METAL, STEEL),
  box(74, 0, 132, 74.4, 1.1, 148, CONCRETE),
  box(85.6, 0, 132, 86, 1.1, 148, CONCRETE),
  // The east stones, 1.2 m, 2.4 m, 1.2 m high: ghosts, the scenery draws a rock pillar round each.
  ...PILLARS.map(([x0, z0, x1, z1, y]) => ({ ...box(x0, -30, z0, x1, y, z1, STONE), ghost: true })),
  // The two spires with the power-ups, drawn as the stones are.
  ...SPIRES.map(([x0, z0, x1, z1, y]) => ({ ...box(x0, -30, z0, x1, y, z1, STONE), ghost: true })),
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

/** Red's spawns behind the dome facing blue (yaw 0 looks toward -z): five in a row, three in front. */
const SPAWNS: Spawn[] = [
  ...[56, 68, 80, 92, 104].map((x): Spawn => [x, 0, 271, 0]),
  ...[62, 80, 98].map((x): Spawn => [x, 0, 267, 0]),
];
const team = (z: number, s: Spawn[]) => {
  const side = (p: Vec3) => (z > ZED / 2 ? p : flipPoint(p));
  return {
    base: [80, DAIS.length * DAIS_STEP, z] as Vec3,
    spawns: s,
    rack: side([66, 0, 262]),
    blade: side([94, 0, 262]),
    rifle: side([145, 0, 191]),
    rail: side([43, 0, 158]),
  };
};

/** The orbital station (station.ts): over the rille, between the edge of space and the ceiling. */
const [STATION_BRUSHES, STATION_DEF, STATION_DOOR] = station(80, 600, ZED / 2);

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
