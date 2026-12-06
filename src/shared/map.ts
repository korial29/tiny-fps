// The maps written as brush lists here: the Rooftops test course and Highline, whose layout
// (highline/layout.ts) and generators (highline/brushes.ts) live in highline/. No DOM, no Node API.
import { box, flip, roof, row, stair, twin } from './highline/brushes';
import { ZED } from './highline/constants';
import { AMMO, BACK, CELLS, centre, DECK, FRONT, half, PACKS } from './highline/layout';
import { TEX } from './types';
import type { WorldDef } from './world';

export { TEAM_TINT } from './highline/constants';

/**
 * A parkour test course, laid out for the moves of step 3 and flown with them by test/lines.ts.
 * Metres, y up, the course runs north (toward -z). A walking jump flies about 4.2 m on the flat, a
 * sprint jump 6.3 m, and reaches a box 1.7 m high; the hands catch a top 1.2 to 2.4 m above the
 * feet, and a fall that reaches a face within about 3.5 m is caught by them.
 *
 * - A: the start roof (10 m), red's base, with its spawns. B: a roof at 10 m, across a 4.2 m gap from A (a
 *   run and a jump: walking off the edge falls).
 * - On B, a platform floating at 12.2 to 12.6 m (an overhang to walk under, a bump for a jump) and
 *   a stair of six 0.4 m steps up to it. 3 m north of it, C (12.4 m): the south face of C above B
 *   is a 2.4 m ledge to grab. Two poles stand by the platform.
 * - E (8 m), 3 m east of C and 4.4 m lower: a long wall (6.5 m high, 26 m long) to run along, ledges
 *   2.0 and 2.2 m high, and a 1.2 m low gap under a lintel to slide under, with a way round it.
 * - G (8 m) is across a 10 m drop from E, reached by a 0.5 m wide beam; it has a 1.6 m ledge.
 * - F (12.4 m) is 13 m north of C: a sprint and a jump fall short of it, and so does a walk with
 *   the dash or the double jump; it takes the sprint and the jump and the dash or the double jump.
 *   F is blue's base, with its spawns: the flags are 90 m and the chasm apart, and the way back is
 *   the same line in reverse, then a drop to B and the A gap jumped south.
 */
export const ROOFTOPS: WorldDef = {
  name: 'Rooftops',
  brushes: [
    roof(4, 57.7, 24, 76, 10),
    roof(4, 36, 24, 53.5, 10, TEX.GLASS),
    roof(4, 20, 24, 36, 12.4),
    roof(4, -5, 24, 7, 12.4, TEX.GLASS),
    roof(27, 20, 47, 50, 8),
    roof(27, 60, 47, 76, 8, TEX.BRICK),
    // The overhang, its stair and two poles.
    box([9, 12.2, 39], [19, 12.6, 47], TEX.STEEL),
    ...stair(53, 10),
    box([5, 10, 42], [5.5, 14, 42.5], TEX.STEEL),
    box([5, 10, 50], [5.5, 14, 50.5], TEX.STEEL),
    // A pipe lying along C: a step of 0.45 m.
    box([8, 12.4, 24], [20, 12.85, 24.45], TEX.STEEL),
    // The long wall (teal), the ledges (white, orange), the lintel (blue) and the beam.
    box([36, 8, 22], [37, 14.5, 48], TEX.PAINT, TEX.PAINT, [0.15, 0.72, 0.62]),
    box([30, 8, 28], [34, 10, 32], TEX.CONCRETE),
    box([40, 8, 30], [44, 10.2, 34], TEX.PAINT, TEX.PAINT, [1, 0.3, 0.06]),
    box([28, 9.2, 44], [35, 12, 46], TEX.STEEL, TEX.PAINT, [0.2, 0.42, 1]),
    box([41.5, 7.6, 50], [42, 8, 60], TEX.STEEL),
    box([30, 8, 64], [34, 9.6, 68], TEX.PAINT, TEX.PAINT, [0.2, 0.8, 0.3]),
  ],
  teams: [
    // Red holds A, side by side facing north (yaw 0 looks toward -z), its flag 4.8 m from the gap.
    {
      base: [14, 10, 62.5],
      spawns: [
        [6, 10, 72, 0],
        [10, 10, 72, 0],
        [14, 10, 72, 0],
        [18, 10, 72, 0],
        [22, 10, 72, 0],
        [8, 10, 66, 0],
        [14, 10, 66, 0],
        [20, 10, 66, 0],
      ],
      // Behind the spawn rows, 3 m from the nearest.
      rack: [11, 10, 69],
      // 2.5 m from the gun rack, between the two rows of spawns.
      blade: [13.5, 10, 69],
      rail: [16, 10, 69],
      rifle: [18.5, 10, 69],
      // The flak shotgun's (the user, 2026-12-01), 2.5 m further along the row.
      flak: [21, 10, 69],
      // The rocket launcher's, at the other end of the row.
      rocket: [8.5, 10, 69],
    },
    // Blue holds F across the chasm, facing south, its flag 4.8 m from the chasm's edge.
    {
      base: [14, 12.4, 2.2],
      spawns: [
        [6, 12.4, -3, Math.PI],
        [10, 12.4, -3, Math.PI],
        [14, 12.4, -3, Math.PI],
        [18, 12.4, -3, Math.PI],
        [22, 12.4, -3, Math.PI],
        [8, 12.4, 0.5, Math.PI],
        [14, 12.4, 0.5, Math.PI],
        [20, 12.4, 0.5, Math.PI],
      ],
      rack: [17, 12.4, -1.2],
      blade: [14.5, 12.4, -1.2],
      rail: [12, 12.4, -1.2],
      rifle: [9.5, 12.4, -1.2],
      flak: [7, 12.4, -1.2],
      rocket: [19.5, 12.4, -1.2],
    },
  ],
  // One on each of the roofs B, C and E, away from the edges.
  packs: [
    [20, 10, 51],
    [18, 12.4, 29],
    [42, 8, 24],
  ],
  // One on each of the roofs B, C and E, elsewhere on them.
  ammo: [
    [8, 10, 40.5],
    [8, 12.4, 33],
    [41, 8, 44],
  ],
  // One on each of the roofs B, C and E, between their packs.
  cells: [
    [14, 10, 46],
    [13, 12.4, 31],
    [41.5, 8, 34.5],
  ],
  // One on D, the brick roof across from red's base.
  vests: [[42, 8, 70]],
  floor: -25,
  // A warm bright sun, low in the east: long sharp shadows across the roofs.
  sun: { dir: [0.6, 0.64, 0.48], color: [2.6, 2.3, 1.8] },
  // A deep blue zenith over a pale cyan horizon.
  sky: [
    [0.04, 0.2, 0.72],
    [0.72, 0.86, 0.98],
  ],
  // A haze the colour of the horizon, thick enough to sink the far towers.
  fog: [0.72, 0.86, 0.98, 0.0055],
};

// ---------------------------------------------------------------------------------------------
// HIGHLINE: the CTF map. One half is written (red's, z 120 to 240) and flipped across the line
// z = 120 for the other; what stands on the line is written once, symmetric by hand.
// ---------------------------------------------------------------------------------------------

export const HIGHLINE: WorldDef = {
  // The user, 2026-11-10: the moon's armour here too, in the team's colour, no helmet.
  armor: true,
  name: 'Highline',
  tag: 'Rooftops · 94 × 240 m',
  lore: 'The towers of an old business district, closed for years, far above streets that still have traffic. Two crews of runners have taken the roofs. Three routes cross between them, and a fall takes you back to your tower.',
  brushes: [...half, ...half.map(flip), ...centre],
  teams: [
    // The basic weapons are by the base; the rifle and rail reward runs into contested territory.
    {
      base: [32, 26, 224],
      spawns: row(FRONT, BACK, DECK, 0, 236, 231),
      rack: [30.75, 26, 217],
      blade: [38, 26, 217],
      rail: [18, 26, 137],
      rifle: [48, 19, 156],
      // The flak shotgun's (the user, 2026-12-01) on the third route, the Lowline, past its sign.
      flak: [84, 14.5, 166],
      // The rocket launcher's on the plaza, where the three routes meet, on its own side of the dais.
      rocket: [45, 15, 131],
    },
    {
      base: [32, 26, ZED - 224],
      spawns: row(FRONT, BACK, DECK, Math.PI, ZED - 236, ZED - 231),
      rack: [30.75, 26, ZED - 217],
      blade: [38, 26, ZED - 217],
      rail: [18, 26, ZED - 137],
      rifle: [48, 19, ZED - 156],
      flak: [84, 14.5, ZED - 166],
      rocket: [45, 15, ZED - 131],
    },
  ],
  packs: [...PACKS, ...PACKS.map(twin), [24, 15, 112], [24, 15, 128]],
  ammo: [...AMMO, ...AMMO.map(twin), [12, 15, 116], [12, 15, 124]],
  cells: [...CELLS, ...CELLS.map(twin), [28, 15, ZED / 2]],
  // The armours: one on the dais in the middle of the plaza, beside its orange pad, and one
  // in each half at the end of the Spine, off its line, for the runners who made the viaduct.
  vests: [
    [36, 17.2, ZED / 2],
    [23, 26, 136],
    [23, 26, ZED - 136],
  ],
  // The power-ups (the user, 2026-11-28), in sight of the plaza and hard to reach: the double
  // damage half way along the Spine's beam over it, the super armour on its glass canopy, a long
  // jump down from the platforms over Midtown's ladder.
  furies: [[15.6, 26, ZED / 2]],
  plates: [[43.4, 21.9, ZED / 2]],
  floor: -25,
  // A warm sun low in the east, along the roofs' short side: the same light for both teams.
  sun: { dir: [0.8, 0.6, 0], color: [2.6, 2.3, 1.8] },
  sky: [
    [0.04, 0.2, 0.72],
    [0.72, 0.86, 0.98],
  ],
  fog: [0.72, 0.86, 0.98, 0.0035],
};
