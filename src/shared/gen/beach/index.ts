// A generated Landfall (the user, 2026-12-16): a simplified variant for the conquest's lesser
// territories. The camps, their spawns and flags, the headlands, the forest with its bunker, and
// the lagoon's two spires with the power-ups stay as the hand-made map has them; the sand between
// the camps (ground.ts), what stands on it and the islets (field.ts) are drawn, red's half written
// and mirrored across z = 125 as the hand-made map is. No wreck, no buggy, no volcano: the crash's
// debris lies strewn on the sand. It plays every mode the hand-made map does. No DOM, no Node API.
import { BEACH } from '../../beach';
import { box, both, flip, ghost, on, pieceOf, type Piece } from '../../beach/boxes';
import { CAMP_PIECES, PROPS, SCRAP, shelter, DAIS } from '../../beach/camp';
import { STONE, WOOD, ZED, type Vec3 } from '../../beach/constants';
import type { Cove } from '../../beach/cove';
import { FOREST_SOLID } from '../../beach/forest';
import { EDGE } from '../../beach/frame';
import { CELL, NODE } from '../../beach/ground';
import { isletOf, isletParts, SPIRE_PARTS, SPIRES, STEPS } from '../../beach/islets';
import { BUNKER_BRUSHES, BUNKER_DEF } from '../../beach/level';
import { FOOT } from '../../beach/bunker';
import { CRAGS, TRUNKS, massed } from '../../beach/rocks';
import { ground, raise, type ReliefDef } from '../../relief';
import type { Brush, World, WorldDef } from '../../world';
import { draws, type Draw } from '../random';
import {
  BERM,
  DUNE_FROM,
  DUNE_HIGH,
  DUNE_WIDE,
  FEATURE_FLOOR,
  FIELDS,
  SANDS,
  INLET,
  INLETS,
  LEAST,
  PALETTES,
} from './data';
import { field, fullness } from './field';
import { groundOf } from './ground';
import { routes } from './routes';
import type { Field, Sand } from './types';

/** A box of rock (x0, y0, z0, x1, y1, z1), drawn by the scenery round it. */
const brushOf = ([x0, y0, z0, x1, y1, z1]: number[]) => ghost(box(x0, y0, z0, x1, y1, z1, STONE));
const flipPiece = ({ kind, min, max }: Piece): Piece => ({
  kind,
  min: [min[0], min[1], ZED - max[2]],
  max: [max[0], max[1], ZED - min[2]],
});

/** The camp as the hand-made map has it: the flag's step, the tarpaulins, the hearth's props and the two crates. */
const SHELTERS = [...shelter(49, 221), ...shelter(71, 221)];
const CAMP_PARTS = [DAIS, ...SHELTERS, ...SCRAP.camp];
const CAMP_DRAWN: Piece[] = [
  ...CAMP_PIECES.filter(p => PROPS.includes(p.kind)),
  ...CAMP_PARTS.map(pieceOf),
];
/** The headlands, the wall in each and the columns up to the spires, red's (beach/level.ts). */
const HEADLAND: Brush[] = [
  ...CRAGS.flatMap(c => c.parts).map(brushOf),
  {
    ...ghost(box(-60, -10, ZED - EDGE.cape, EDGE.east + 2, 40, ZED - EDGE.cape + 2, STONE)),
    slick: true,
    sheer: true,
  },
  ...STEPS.flatMap(isletParts).map(brushOf),
];

/** The sand drawn: its dunes, maybe a ridge, and the inlets. */
const sandOf = (d: Draw): Sand => ({
  dunes: [d.step(DUNE_HIGH, 0.05), d.step(DUNE_WIDE), d.step(DUNE_FROM), d.int([0, 300])],
  ...(d.chance(BERM.chance)
    ? {
        berm: [d.step(BERM.x), d.step(BERM.wide), d.step(BERM.high, 0.05)] as [
          number,
          number,
          number,
        ],
      }
    : {}),
  inlets: Array.from({ length: d.int(INLETS) }, () => [
    d.step(INLET.z),
    d.step(INLET.half),
    d.step(INLET.x),
  ]),
  floor: INLET.floor,
});

/** Whether a field has its floor: enough rocks and pieces, and a score of FEATURE_FLOOR. */
const full = (f: Field) =>
  f.rocks.length >= LEAST.rocks && f.pieces.length >= LEAST.pieces && fullness(f) >= FEATURE_FLOOR;

/**
 * The sand and the field drawn, FIELDS times at most, the fullest kept; a sand on which no field
 * finds dry lanes is drawn again, SANDS times at most; none when none does.
 */
const lay = (seed: number) => {
  const d = draws(seed);
  const drawn = d.pick(PALETTES);
  for (let a = 0; a < SANDS; a++) {
    const sand = sandOf(d);
    const relief: ReliefDef = {
      ...BEACH.relief!,
      hole: FOOT,
      cell: CELL,
      origin: [0, NODE],
      at: groundOf(sand),
    };
    const w = { relief: raise(relief) } as World;
    const gy = (x: number, z: number) => ground(w, x, z);
    let best: Field | undefined;
    for (let k = 0; k < FIELDS && !(best && full(best)); k++) {
      const f = field(d, gy);
      best = f && (!best || fullness(f) > fullness(best)) ? f : best;
    }
    if (best) {
      return { d, drawn, relief, gy, f: best };
    }
  }
  return undefined;
};

/**
 * The map drawn from `seed`, unchecked (gen/validate.ts); none when its lanes find no dry way.
 * `look` sets the palette (an index in PALETTES) over the one drawn, the layout kept: the shots
 * harness's palette sheet.
 */
export const beachOf = (seed: number, look?: number): WorldDef | undefined => {
  const laid = lay(seed);
  if (!laid) {
    return undefined;
  }
  const { drawn, relief, gy, f: drawnField } = laid;
  // The set piece joins the field: its pieces and boulders red's, mirrored, its heap or wing once.
  const f = {
    ...drawnField,
    rocks: [...drawnField.rocks, ...drawnField.set.rocks],
    pieces: [...drawnField.pieces, ...drawnField.set.pieces],
    centre: [...drawnField.centre, ...drawnField.set.centre],
    smokes: [...drawnField.smokes, ...drawnField.set.smokes],
  };
  const palette = look === undefined ? drawn : PALETTES[look];
  const trunk = ([x, z, r]: number[]) => {
    const y = gy(x, z);
    return ghost(box(x - r, y - 1, z - r, x + r, y + 9, z + r, WOOD));
  };
  const half: Brush[] = [
    ...CAMP_PARTS.map(p => p.brush),
    ...TRUNKS.map(trunk),
    ...f.palms.map(trunk),
    ...HEADLAND,
    ...f.pieces.map(p => p.brush),
    ...f.rocks.flatMap(([x, z, R, H, s]) => massed(x, z, R, H, s, ZED, gy).map(brushOf)),
    ...f.isles.flatMap(isletParts).map(brushOf),
  ];
  const mine: Piece[] = [...CAMP_DRAWN, ...f.pieces.map(pieceOf)];
  const cove: Cove = {
    pieces: [...mine, ...mine.map(flipPiece), ...f.centre.map(pieceOf)],
    rocks: f.rocks,
    isles: f.isles,
    palms: f.palms,
    smokes: f.smokes.flatMap(([x, y, z]) => [
      [x, y, z, 28, 0.9, 4],
      [x, y, ZED - z, 28, 0.9, 4],
    ]),
    sand: palette.sand,
    sea: palette.sea,
  };
  const ground3 = ([x, z]: number[]): Vec3 => [x, gy(x, z), z];
  // The pick-ups on the lanes' points, clear of everything by the lanes' own room: by lane, its near turn and its far one.
  const [near, far] = [f.lanes.map(l => ground3(l[1])), f.lanes.map(l => ground3(l[2]))];
  const line = f.lanes.map(l => ground3(l[3]));
  // Armour on top of a container of the field, or at the middle lane's far turn.
  const crate = f.pieces.find(p => p.kind === 'container');
  const s = Math.hypot(...palette.sun.dir);
  return {
    ...BEACH,
    lore: undefined,
    rovers: undefined,
    drives: undefined,
    tag: `Beach · ${f.set.kind} · ${f.rocks.length} rocks · ${f.pieces.length + f.centre.length} wrecks`,
    brushes: [
      ...half,
      ...half.map(flip),
      ...f.centre.map(p => p.brush),
      ...BUNKER_BRUSHES,
      ...FOREST_SOLID,
      ...SPIRE_PARTS.map(brushOf),
    ],
    tints: BEACH.tints,
    teams: BEACH.teams,
    // Health: the camp's crate, the west and east near turns; ammo: every far turn; cells: the
    // camp's other crate and the middle lane's point on the line; armour: a container's top.
    packs: both([on(SCRAP.camp[0].brush), near[0], near[2]]),
    ammo: both(far.filter((_, i) => !(i === 1 && !crate))),
    cells: both([on(SCRAP.camp[1].brush)], line[1]),
    vests: both([crate ? on(crate.brush) : far[1]]),
    furies: [[SPIRES[0][0], isletOf(SPIRES[0]).top, ZED / 2]],
    plates: [[SPIRES[1][0], isletOf(SPIRES[1]).top, ZED / 2]],
    fires: [],
    relief,
    station: BUNKER_DEF,
    sun: { dir: palette.sun.dir.map(v => v / s) as Vec3, color: palette.sun.color },
    sky: palette.sky,
    fog: palette.fog,
    routes: routes(f.lanes, gy),
    jumps: [],
    cove,
  };
};
