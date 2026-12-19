// A generated Landfall (the user, 2026-12-16): a simplified variant for the conquest's lesser
// territories. The camps, their spawns and flags, the headlands, the forest with its bunker, and
// the lagoon's two spires with the power-ups stay as the hand-made map has them; the sand between
// the camps (ground.ts), what stands on it and the islets (field.ts) are drawn, red's half written
// and mirrored across z = 125 as the hand-made map is. No wreck, no volcano: the crash's debris
// lies strewn on the sand. A plain seed parks the hand-made map's buggies (the user, 2026-12-19). It plays every mode the hand-made map does. A forest seed (two
// in three since 2026-12-18, the user: the game played in the forest) moves the flags, the spawns
// and the racks into a home clearing among the trees (forest/). No DOM, no Node API.
import { BEACH } from '../../beach';
import { box, both, flip, ghost, on, pieceOf, type Piece } from '../../beach/boxes';
import { CAMP_PIECES, PROPS, SCRAP, shelter, DAIS } from '../../beach/camp';
import { STONE, WOOD, ZED, type Vec3 } from '../../beach/constants';
import type { Cove } from '../../beach/cove';
import { FOREST_SOLID, off as offWalked } from '../../beach/forest';
import { EDGE } from '../../beach/frame';
import { CELL, NODE } from '../../beach/ground';
import { isletOf, isletParts, SPIRE_PARTS, SPIRES, STEPS } from '../../beach/islets';
import { BUNKER_BRUSHES, BUNKER_DEF } from '../../beach/level';
import { FOOT } from '../../beach/bunker';
import { CRAGS, TRUNKS, massed } from '../../beach/rocks';
import { ground, raise, type ReliefDef } from '../../relief';
import { mirror } from '../../routes/legs';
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
import { FOREST_CHANCE } from './forest/data';
import { forestOf } from './forest';
import { groundOf } from './ground';
import { roadsOf } from './roads';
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

/** Whether a first palm stands on a forest seed's path (or within a metre of it): it is left out there. */
const kept = (x: number, z: number, walked: [number, number, number, number][]) =>
  offWalked(x, z, walked) < 1 || offWalked(x, ZED - z, walked) < 1;

/** Whether a field has its floor: enough rocks and pieces, and a score of FEATURE_FLOOR. */
const full = (f: Field) =>
  f.rocks.length >= LEAST.rocks && f.pieces.length >= LEAST.pieces && fullness(f) >= FEATURE_FLOOR;

/**
 * The sand and the field drawn, FIELDS times at most, the fullest kept; a sand whose field misses
 * its floor is drawn again, SANDS times at most, the fullest of all kept; none when no field finds
 * dry lanes. A forest seed (forest/) draws its layout on each sand and keeps only a full field,
 * its routes leaving the field less room; one that fits on none of its sands stays a beach.
 */
const lay = (seed: number) => {
  const d = draws(seed);
  const drawn = d.pick(PALETTES);
  const wood = d.chance(FOREST_CHANCE);
  let kept: ReturnType<typeof drawnOn> | undefined;
  for (let a = 0; a < (wood ? 2 : 1) * SANDS; a++) {
    const forest = wood && a < SANDS;
    const laid = drawnOn(d, forest);
    if (laid && laid.f && full(laid.f)) {
      return { drawn, ...laid, f: laid.f };
    }
    kept = !forest && laid?.f && (!kept?.f || fullness(laid.f) > fullness(kept.f)) ? laid : kept;
  }
  return kept?.f && { drawn, ...kept, f: kept.f };
};

/** A sand drawn, a forest's layout on it when `forest` (none when it fits not), and its fullest field. */
const drawnOn = (d: Draw, forest: boolean) => {
  const sand = sandOf(d);
  /** The relief on this sand, level on `flats` too, and its ground. */
  const make = (flats: number[][]) => {
    const relief: ReliefDef = {
      ...BEACH.relief!,
      hole: FOOT,
      cell: CELL,
      origin: [0, NODE],
      at: groundOf(sand, flats),
    };
    const w = { relief: raise(relief) } as World;
    return { relief, gy: (x: number, z: number) => ground(w, x, z) };
  };
  const wild = forest ? forestOf(d, flats => make(flats).gy) : undefined;
  if (forest && !wild) {
    return undefined;
  }
  const { relief, gy } = make(wild?.flats ?? []);
  let best: Field | undefined;
  for (let k = 0; k < FIELDS && !(best && full(best)); k++) {
    const f = field(d, gy, wild?.forest.lanes, wild?.forest.out);
    best = f && (!best || fullness(f) > fullness(best)) ? f : best;
  }
  return { relief, gy, f: best, wild };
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
  const { drawn, relief, gy, f: drawnField, wild } = laid;
  const forest = wild?.forest;
  // A forest seed's palms and boulders in its clearings join the field's; its first palms off its paths.
  const walked = forest?.walked;
  // The set piece joins the field: its pieces and boulders red's, mirrored, its heap or wing once.
  const f = {
    ...drawnField,
    rocks: [...drawnField.rocks, ...drawnField.set.rocks, ...(forest?.rocks ?? [])],
    pieces: [...drawnField.pieces, ...drawnField.set.pieces],
    centre: [...drawnField.centre, ...drawnField.set.centre],
    smokes: [...drawnField.smokes, ...drawnField.set.smokes],
    palms: [...drawnField.palms, ...(forest?.palms ?? [])],
  };
  const stone = ([x0, y0, z0, x1, y1, z1]: number[]) => ghost(box(x0, y0, z0, x1, y1, z1, STONE));
  const flipBlock = ([x0, y0, z0, x1, y1, z1]: number[]) => [x0, y0, ZED - z1, x1, y1, ZED - z0];
  const palette = look === undefined ? drawn : PALETTES[look];
  const trunk = ([x, z, r]: number[]) => {
    const y = gy(x, z);
    return ghost(box(x - r, y - 1, z - r, x + r, y + 9, z + r, WOOD));
  };
  const half: Brush[] = [
    ...CAMP_PARTS.map(p => p.brush),
    ...(walked ? TRUNKS.filter(([x, z]) => !kept(x, z, walked)) : TRUNKS).map(trunk),
    ...(forest?.ruins ?? []).map(stone),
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
    ...(forest
      ? {
          walked: forest.walked,
          plaza: forest.plaza,
          courts: [
            [forest.base[0], forest.base[2]],
            [forest.base[0], ZED - forest.base[2]],
          ],
          ruins: [...forest.temple, ...forest.ruins, ...forest.ruins.map(flipBlock)],
          terraces: [...forest.terraces.flat(), ...forest.terraces.flat().map(flipBlock)],
        }
      : {}),
  };
  const ground3 = ([x, z]: number[]): Vec3 => [x, gy(x, z), z];
  /** A point of red's as team k has it: blue's across the centre line. */
  const side = (k: number, [x, y, z]: Vec3): Vec3 => (k ? [x, y, ZED - z] : [x, y, z]);
  // The pick-ups on the lanes' points, clear of everything by the lanes' own room: by lane, its near turn and its far one.
  const [near, far, line] = [-3, -2, -1].map(k => f.lanes.map(l => ground3(l.at(k)!)));
  const woods = (forest?.packs ?? []).map(p => ground3(p));
  // Armour on top of a container of the field, or at the middle lane's far turn.
  const crate = f.pieces.find(p => p.kind === 'container');
  const s = Math.hypot(...palette.sun.dir);
  const brushes = [
    ...half,
    ...half.map(flip),
    ...f.centre.map(p => p.brush),
    ...(forest?.temple ?? []).map(stone),
    ...BUNKER_BRUSHES,
    ...(wild?.solid ?? FOREST_SOLID),
    ...SPIRE_PARTS.map(brushOf),
  ];
  // A plain seed's roads, along a lane clear of the field (roads.ts); none on a forest seed.
  const drives = forest ? undefined : roadsOf(drawnField.lanes, brushes, gy);
  return {
    ...BEACH,
    lore: undefined,
    // A buggy a camp on a plain seed, in every mode (the user, 2026-12-19: "le buggy partout"): its
    // camp, level sand and racks are the hand-made map's, so is the spot by the east crate (BEACH.rovers,
    // 8 m and more from every spawn, rack and pick-up). A forest seed's game is in its clearings: none.
    // The bots drive it along its road (roads.ts); a seed with no clear road parks none, so that
    // no buggy stands where no bot drives it.
    rovers: drives && BEACH.rovers,
    drives,
    look: `${forest ? 'forest' : 'plain'}:${PALETTES.indexOf(palette)}`,
    // Its bots' path search counts their route's cheaper links (nav/path.ts): forest captures 1.29 ->
    // 4.71 a match, plain 2.60 -> 4.60 over 12 bot matches. Not on the other generated maps, where it
    // gained nothing and doubled Tranquility's falls (the user, 2026-12-19; all maps in #934).
    routed: true,
    tag: `${forest ? 'Forest' : 'Beach'} · ${f.set.kind} · ${f.rocks.length} rocks · ${f.pieces.length + f.centre.length} wrecks`,
    brushes,
    tints: BEACH.tints,
    // The rail and rifle racks are left out (the field's lanes and packs pass where they stood); the others stand
    // on the hand-made sand and trees, here on this seed's ground. A ranked room (the conquest, the
    // only one drawing a seed) lays none.
    // A forest seed's flag and spawns in its home clearing (the user, 2026-12-18: the game played
    // in the forest), blue's their mirror, and the racks round them.
    teams: BEACH.teams.map(({ rail: _, rifle: __, ...t }, k) => ({
      ...t,
      ...Object.fromEntries(
        (['flak', 'rocket'] as const).map(k => [k, ground3([t[k]![0], t[k]![2]])]),
      ),
      ...(forest
        ? {
            base: side(k, forest.base),
            spawns: forest.spawns.map(([x, y, z, a]) =>
              k ? [x, y, ZED - z, Math.PI] : [x, y, z, a],
            ),
            rack: side(k, forest.racks[0]),
            blade: side(k, forest.racks[1]),
            flak: side(k, forest.racks[2]),
            rocket: side(k, forest.racks[3]),
          }
        : {}),
    })) as typeof BEACH.teams,
    // Health: the camp's crate, the west and east near turns; ammo: every far turn; cells: the
    // camp's other crate and the middle lane's point on the line; armour: a container's top.
    // A forest seed's: health in its first clearing, ammo at the plaza's far side.
    packs: both([on(SCRAP.camp[0].brush), near[0], near[2], ...woods.slice(0, 1)]),
    ammo: both([...far.filter((_, i) => !(i === 1 && !crate)), ...woods.slice(1)]),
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
    routes: routes([...f.lanes, ...(forest?.lanes ?? [])], gy),
    // A forest seed's terraces' climbs, red's and their mirror.
    jumps: (forest?.climbs ?? []).flatMap(({ from: [x, y, z], legs }) => [
      { from: [x, y, z] as Vec3, legs },
      { from: [x, y, ZED - z] as Vec3, legs: legs.map(l => mirror(l, ZED)) },
    ]),
    cove,
  };
};
