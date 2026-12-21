// A generated Tranquility (the user, 2026-12-16): a simplified variant for the conquest's lesser
// territories. The bases and their dome stay as the hand-made map has them, and the crater round
// the arena; the rille's crossings (rille.ts) and the field between the lips and the base
// (field.ts) are drawn, red's half written and mirrored across the centre line as the hand-made
// map is. No spaceships and no orbital station: it plays as Tranquility in survival does, in
// every mode. No DOM, no Node API.
import { TEAM_TINT } from '../../map';
import { AROUND, HOME, LAYOUT, MOON_SURVIVAL } from '../../moon';
import { box } from '../../moon/boxes';
import { CONCRETE, METAL, PAINT, STEEL, STONE } from '../../moon/constants';
import type { Crater } from '../../moon/crater';
import { ORANGE } from '../../moon/dome';
import { WEST_GAP } from '../../moon/layout';
import { lipOf, rampsOf, riftOf } from '../../moon/rift';
import type { Rift } from '../../moon/rift';
import { cragOn, ghosts, lump } from '../../moon/rocks';
import { DISHES, SITES } from '../../moon/sites';
import type { Brush, WorldDef } from '../../world';
import { mirror } from '../../routes/legs';
import { draws } from '../random';
import {
  ATTEMPTS,
  BASE_PICKUPS,
  RELIEF_FLOOR,
  FIELDS,
  LIP_CAP,
  LIP_DEEP,
  LIP_WAVE,
  OUTCROP_FLOOR,
  PALETTES,
  SPIRE_TOPS,
} from './data';
import { crackLength, field, hollowOf } from './field';
import { groundOf } from './ground';
import { kickersOf } from './kickers';
import { rille } from './rille';
import type { Field } from './types';
import { routes } from './routes';

type Vec3 = [number, number, number];
const [RED, BLUE] = TEAM_TINT;

/** The twin of a brush across the centre line, red's paint turned blue. */
const flip = (b: Brush): Brush => ({
  ...b,
  min: [b.min[0], b.min[1], 280 - b.max[2]],
  max: [b.max[0], b.max[1], 280 - b.min[2]],
  tint: b.tint === RED ? BLUE : b.tint,
});
const twin = ([x, y, z]: Vec3): Vec3 => [x, y, 280 - z];
const both = (l: Vec3[]) => [...l, ...l.map(twin)];
/** A rock pillar in the rille, a ghost the scenery draws round it. */
const pillar = ([x0, z0, x1, z1, y]: number[]): Brush => ({
  ...box(x0, -30, z0, x1, y, z1, STONE),
  ghost: true,
});

/** A field's relief's score, red's: 4 m a metre of its craters' radii, 1 a metre of its cracks. */
export const relief = (f: Field) =>
  4 * f.bowls.reduce((t, b) => t + b.r, 0) + crackLength(f.cracks);
/**
 * Its score: a field without a crater put last, then one short of RELIEF_FLOOR (the user,
 * 2026-12-16), then one short of OUTCROP_FLOOR rock shelves, the fuller relief first among the
 * others (each shelf weighs 1 000 m of relief, each metre short of the floor 100 shelves).
 */
const fullness = (f: Field) =>
  1e5 * Math.min(relief(f), RELIEF_FLOOR) +
  1000 * Math.min(f.outcrops.length, OUTCROP_FLOOR) +
  relief(f) -
  (f.bowls.length ? 0 : 1e9);
/** The score of a field that has all it should, its relief past the floor aside. */
const FULL = 1e5 * RELIEF_FLOOR + 1000 * OUTCROP_FLOOR + RELIEF_FLOOR;

/** The rille and the field drawn, ATTEMPTS times at most, until the rille finds room. */
const lay = (seed: number) => {
  const d = draws(seed);
  const drawn = d.pick(PALETTES);
  for (let k = 0; k < ATTEMPTS; k++) {
    const r = rille(d);
    if (r) {
      // The lip's meander first: how deep its bays cut sets where the field starts.
      const meander = [d.int([1, 4000]), d.step(LIP_DEEP), d.step(LIP_WAVE), d.step(LIP_CAP, 0.5)];
      const lips = 140 + 8 + meander[3];
      // A full field: drawn again until it has a crater, its relief scores RELIEF_FLOOR and it has
      // OUTCROP_FLOOR rock shelves, the fullest of FIELDS draws kept when none does.
      let f = field(d, r, lips);
      for (let n = 1; fullness(f) < FULL && n < FIELDS; n++) {
        // The second half of the draws with the shelves last, the relief first.
        const g = field(d, r, lips, n < FIELDS / 2);
        f = fullness(g) > fullness(f) ? g : f;
      }
      return { d, drawn, r, f, meander };
    }
  }
  return undefined;
};

/**
 * The map drawn from `seed`, unchecked (gen/validate.ts); none when its rille finds no room. `look`
 * sets the palette (an index in PALETTES) over the one drawn, the layout kept: the shots harness's
 * palette sheet.
 */
export const moonOf = (seed: number, look?: number): WorldDef | undefined => {
  const laid = lay(seed);
  if (!laid) {
    return undefined;
  }
  const { d, drawn, r, f, meander } = laid;
  const palette = look === undefined ? drawn : PALETTES[look];
  // The lip meanders along a row of the noise of its own.
  const lip = lipOf(r.straight, ...meander);
  const bare = riftOf({
    lip,
    cracks: f.cracks,
    sinks: f.sinks,
    pylons: [],
    crossings: [],
    kickers: [],
    hollows: f.bowls.map(b => [b.x, b.z, hollowOf(b), Math.ceil(b.deep + 0.5)]),
  });
  // The jump ramps by the cracks, placed once all the rest is: on draws of their own, so that a
  // seed keeps the layout it had before them (the user, 2026-12-21).
  const { kickers, level } = kickersOf(seed, r, f, bare);
  const ramps = rampsOf(kickers);
  const rift: Rift = { ...bare, ...ramps, spec: { ...bare.spec, kickers } };
  const at = groundOf(f, lip, ramps.ramped, [...ramps.kickerRects, ...level]);
  const crag = cragOn(at);
  // None of the hand-made map's boulders out of the arena: over a generated field's lower relief,
  // seen from blue's camp, they stood dark on the skyline.
  const crags = f.rocks.map(k => crag(k.x, k.z, k.r, k.h, k.s));
  const stones = r.crossings
    .filter(c => c.kind === 'stones')
    .flatMap(({ x }) => [
      [x, 143, x + 5, 147, 1.2],
      [x + 4, 138.5, x + 9, 141.5, 2.4],
      [x, 133, x + 5, 137, 1.2],
    ]);
  // The field's rock shelves, red's: rock pillars from under the floor, as the stones are.
  const mesas = f.outcrops.flatMap(o => o.mesas);
  const spires = r.spires.map((x, i) => [x - 0.9, 139.1, x + 0.9, 140.9, SPIRE_TOPS[i]]);
  const half: Brush[] = [
    // The floor over the rift's grid, and behind it out to the rim (moon.ts).
    ...rift.floor(),
    { ...box(0, -30, 216, 160, 0, 280, STONE), ghost: true },
    ...HOME,
    // Each long jump's spur, orange, as the hand-made map's west one.
    ...r.crossings
      .filter(c => c.kind === 'jump')
      .map(({ x }) =>
        box(x - 6, -30, 148 - (16 - WEST_GAP) / 2, x + 6, 0, 148, PAINT, STONE, ORANGE),
      ),
    ...ghosts(crags),
    ...mesas.map(pillar),
    ...DISHES.map(([x, z]) => lump(x, z, 0.4, 6)),
  ];
  const centre: Brush[] = [
    // Each bridge: a deck level with the floor and a low wall on each side.
    ...r.crossings
      .filter(c => c.kind === 'bridge')
      .flatMap(({ x }) => [
        box(x - 6, -1.5, 132, x + 6, 0, 148, METAL, STEEL),
        box(x - 6, 0, 132, x - 5.6, 1.1, 148, CONCRETE),
        box(x + 5.6, 0, 132, x + 6, 1.1, 148, CONCRETE),
      ]),
    ...stones.map(pillar),
    ...spires.map(pillar),
    ...AROUND,
  ];
  const crater: Crater = {
    rift,
    crags,
    // The hand-made map's sites past the field's (its walls' and the old boulder field's), and the field's rocks.
    sites: [...SITES.slice(6), ...f.rocks.map(k => [k.x, k.z, k.r])],
    // The hand-made map's craters out of the arena (the relief there is its), and the field's, both sides.
    bowls: [
      ...LAYOUT.bowls.filter(
        ([x, z, r]) => Math.max(Math.abs(x - 80) - 80, Math.abs(z - 140) - 140) > 0.5 * r,
      ),
      ...f.bowls.flatMap(b => [b.z, 280 - b.z].map(z => [b.x, z, b.r, b.deep / b.r, 1])),
    ],
    pillars: [...stones, ...mesas],
    spires,
    flats: f.flats,
    strips: f.strips,
    regolith: palette.regolith,
    scatter: d.int([1, 4000]),
  };
  const bridges = r.crossings.filter(c => c.kind === 'bridge');
  const stone = r.crossings.find(c => c.kind === 'stones')!;
  const s = Math.hypot(...palette.sun.dir);
  return {
    ...MOON_SURVIVAL,
    look: `moon:${PALETTES.indexOf(palette)}`,
    tag: `Moon · half gravity · ${r.crossings.length} crossings`,
    lore: undefined,
    brushes: [...half, ...half.map(flip), ...centre],
    // Health in the dome and on the module roof, ammo by the pads and on the second module, cells
    // on the tube and by the pads, armour on the module roof (the hand-made map's); in the field,
    // health and ammo by turns on the lanes; on the line a cell on each bridge, armour on the
    // stones' high one.
    packs: both([
      ...BASE_PICKUPS.packs,
      ...f.packs.filter((_, i) => i % 2 === 0).map(([x, z]): Vec3 => [x, 0, z]),
    ]),
    ammo: both([
      ...BASE_PICKUPS.ammo,
      ...f.packs.filter((_, i) => i % 2 === 1).map(([x, z]): Vec3 => [x, 0, z]),
    ]),
    cells: [...both(BASE_PICKUPS.cells), ...bridges.map(({ x }): Vec3 => [x, 0, 140])],
    vests: [...both(BASE_PICKUPS.vests), [stone.x + 6.5, 2.4, 140]],
    furies: [[r.spires[0], SPIRE_TOPS[0], 140]],
    plates: [[r.spires[1], SPIRE_TOPS[1], 140]],
    relief: { ...MOON_SURVIVAL.relief!, pits: rift.voids(), at },
    sun: { dir: palette.sun.dir.map(v => v / s) as Vec3, color: palette.sun.color },
    sky: palette.sky,
    ...(palette.fog ? { fog: palette.fog } : {}),
    // The regolith's tint, first in the shader's palette after white (world.ts tints()).
    tints: [palette.regolith],
    crater,
    routes: routes(r, f),
    // The climbs up the rock shelves, red's and their mirrors: the bots' mesh links them.
    jumps: f.outcrops.flatMap(({ from: [x, z], legs }) => [
      { from: [x, 0, z] as Vec3, legs },
      { from: [x, 0, 280 - z] as Vec3, legs: legs.map(l => mirror(l, 280)) },
    ]),
  };
};
