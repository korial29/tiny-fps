// A generated Seraphfall (the user, 2026-12-16): a simplified variant for the conquest's lesser
// territories. The camps (the perch, its rim and ruins, the spawns, the flag and the racks), Hell's
// crust with the river of lava and the frame stay as the hand-made map has them. The three lanes
// between a camp and the centre line are drawn (lane.ts): the high one climbs over feathers to the
// back, the middle one comes down over feathers and bones to the sternum, the low one runs down a
// stair to the chains and leaps to the sword's guard; each with one gated passage (a wall-run, a
// second jump, a dash). Red's half is written and mirrored across z = 100 as the hand-made map is.
// No angel's body to run on, no skull, halo or islets: the lanes hang from Heaven by chains, and
// two bodies a seed lie in the void beside them, drawn only (bodies.ts). A nave
// seed (1 in 3) gives the middle a broad floor with cover (centre.ts). No DOM, no Node API.
import { SERAPH } from '../../seraph';
import { both, box, brushOf, flip, ghost, piece } from '../../seraph/boxes';
import { BASE, PERCH_BOX } from '../../seraph/camp';
import { STONE as STONE_TEX, ZED, MID, type Piece, type Vec3 } from '../../seraph/constants';
import { PERCH_RIM } from '../../seraph/fill';
import { FRAME, LEVEL, PERCH, WING } from '../../seraph/frame';
import { CRAG, CRUST } from '../../seraph/hell';
import { RUIN_PIECES } from '../../seraph/ruins';
import { flight } from '../../seraph/stairs';
import { DEEP, STAIR as STEPS } from '../../seraph/chains';
import { mirror } from '../../routes/legs';
import type { Brush, WorldDef } from '../../world';
import { draws, type Draw } from '../random';
import { bodiesOf, bodyBox } from './bodies';
import { centreOf } from './centre';
import { LAYOUTS, NAVE, PALETTES, SLOTS, STAIR, TRIES, type LaneKind } from './data';
import { gated, lanePieces, layLane } from './lane';
import { routes } from './routes';
import { terracesOf } from './terraces';
import type { Lane, Stone } from './types';

/** How high the walls at the map's edges stand: nobody is over them (seraph/level.ts). */
const SKY = 60;
const slick = (b: Brush): Brush => ({ ...ghost(b), slick: true });

/** The perch as a lane's first stone: the line run at `x`. */
const perchAt = (x: number): Stone => ({
  x,
  y: LEVEL.perch,
  z: [PERCH.z[0], PERCH.z[1]],
  half: 3,
  kind: 'perch',
});

/** Steps in a flight from the perch down to the chains, the landing's drop and the anchor's (chains.ts). */
const FLIGHTS = Math.round((LEVEL.perch - DEEP) / STEPS.rise) - 2;

/**
 * The low lane's stair on x `x`: an upper flight from the perch's edge, a landing, a lower flight
 * to the anchor, the floor at its foot where the crag stair comes up from Hell (on the flank toward
 * the nearer edge of the map). The anchor is the lane's first stone.
 */
const stairOf = (d: Draw, x: number) => {
  const n = d.int(STAIR.upper);
  const side = [x - 2, x + 2];
  const { rise, tread } = STEPS;
  const landTop = LEVEL.perch - (n + 1) * rise;
  const landZ = PERCH.z[0] - n * tread;
  const land = d.step(STAIR.land, 0.25);
  const landing = piece('link', side[0], landTop - 1, landZ - land, side[1], landTop, landZ, 'z');
  const foot = landZ - land - (FLIGHTS - n) * tread;
  const long = d.step(STAIR.anchor, 0.25);
  const anchor: Stone = { x, y: DEEP, z: [foot - long, foot], half: STAIR.half, kind: 'link' };
  const way = x < FRAME.wide / 2 ? -1 : 1;
  const crags = flight(
    'crag',
    'x',
    way,
    x + way * STAIR.half,
    [foot - long + 1, foot - long + 1 + (CRAG.z[1] - CRAG.z[0])],
    DEEP,
    [Math.round((DEEP - LEVEL.crust) / CRAG.rise) - 1, CRAG.rise, CRAG.tread],
    LEVEL.crust,
  );
  const pieces = [
    ...flight('stair', 'z', -1, PERCH.z[0], side, LEVEL.perch, [n, rise, tread]),
    landing,
    ...flight('stair', 'z', -1, landZ - land, side, landTop, [FLIGHTS - n, rise, tread]),
    piece('link', x - STAIR.half, DEEP - 1, anchor.z[0], x + STAIR.half, DEEP, foot, 'z'),
    ...crags,
  ];
  return { anchor, stair: { pieces, foot } };
};

/** A piece's twin across the centre line (seraph/level.ts LAYOUT's). */
/** The nave's chain curtains (centre.ts cover()): tall boxes of chain. */
const curtain = (p: Piece) => p.kind === 'link' && p.max[1] - p.min[1] > 4;
/** The sword's guard: its flat box. */
const guard = (p: Piece) => p.kind === 'sword' && p.max[1] - p.min[1] <= 2;

const flipPiece = (p: Piece): Piece => ({
  ...p,
  min: [p.min[0], p.min[1], ZED - p.max[2]],
  max: [p.max[0], p.max[1], ZED - p.min[2]],
  ...(p.down && p.along === 'z' ? { down: p.down > 0 ? -1 : 1 } : {}),
});

/** The middle of a stone's top, `dz` toward the perch from its middle. */
const top = (s: Stone, dz = 0): Vec3 => [s.x, s.y, (s.z[0] + s.z[1]) / 2 + dz];

/** A layout drawn from `d`: the lanes' x, the centre line, the three lanes; none when one does not fit. */
const layOut = (d: Draw) => {
  const order = d.shuffle(['low', 'mid', 'high'] as LaneKind[]);
  const xs = Object.fromEntries(order.map((k, i) => [k, d.step(SLOTS[i], 0.25)])) as Record<
    LaneKind,
    number
  >;
  const centre = centreOf(d, xs, d.chance(NAVE.chance));
  const { anchor, stair } = stairOf(d, xs.low);
  const lanes: Lane[] = [];
  for (const kind of ['high', 'mid', 'low'] as LaneKind[]) {
    const from = kind === 'low' ? anchor : perchAt(xs[kind]);
    const lane = layLane(d, kind, xs[kind], from, centre.ends[kind], TRIES);
    if (!lane) {
      return undefined;
    }
    lanes.push(kind === 'low' ? { ...lane, stair } : lane);
  }
  return { centre, lanes };
};

/** How much a layout holds: its gated gaps' kinds, then its stones. */
const fullness = (lanes: Lane[]) =>
  new Set(lanes.flatMap(l => l.gaps.filter(g => gated(g.kind)).map(g => g.kind))).size * 100 +
  lanes.reduce((n, l) => n + l.stones.length, 0);
/** A layout's floor: a wall-run or a second jump besides the sword's dash, and enough stones. */
const FLOOR = 2 * 100 + 14;

/** The layout drawn from `seed`, LAYOUTS times at most, the first full one kept, else the fullest. */
const lay = (d: Draw) => {
  let best: ReturnType<typeof layOut>;
  for (let k = 0; k < LAYOUTS; k++) {
    const l = layOut(d);
    if (l && (!best || fullness(l.lanes) > fullness(best.lanes))) {
      best = l;
    }
    if (best && fullness(best.lanes) >= FLOOR) {
      break;
    }
  }
  return best;
};

/**
 * The map drawn from `seed`, unchecked (gen/validate.ts); none when no layout fits. `look` sets
 * the palette (an index in PALETTES) over the one drawn, the layout kept: the shots harness's
 * palette sheet.
 */
export const seraphOf = (seed: number, look?: number): WorldDef | undefined => {
  const d = draws(seed);
  const drawn = d.pick(PALETTES);
  const laid = lay(d);
  if (!laid) {
    return undefined;
  }
  const { centre, lanes } = laid;
  const palette = look === undefined ? drawn : PALETTES[look];
  const [high, mid, low] = lanes;
  const anchor = low.stones[0];
  const placed: Piece[] = [
    PERCH_BOX,
    ...RUIN_PIECES,
    ...lanes.flatMap(lanePieces),
    ...low.stair!.pieces,
    CRUST,
    ...centre.mine,
  ];
  const solid = placed.filter(p => p !== CRUST);
  const bodies = bodiesOf(d, lanes, solid);
  // Drawn after the bodies (2026-12-18), so the seeds kept their bodies where they were.
  const terraces = terracesOf(d, lanes, [...solid, ...centre.pieces, ...bodies.map(bodyBox)]);
  const mine = [...placed, ...terraces.flatMap(t => [t.shelf, t.pillar])];
  const climbs = terraces.map(t => t.climb);
  const curtains = mine.filter(curtain);
  const plain = mine.filter(p => !curtain(p));
  const half: Brush[] = [
    ...mine.map(brushOf),
    ...PERCH_RIM,
    // The wall past the perch: nothing is seen of it, a body thrown that far stops there.
    slick(box(0, LEVEL.hell, WING.edge, FRAME.wide, SKY, ZED, STONE_TEX)),
  ];
  const line: Brush[] = [
    ...centre.pieces.map(brushOf),
    slick(box(-2, LEVEL.hell, 0, 0, SKY, ZED, STONE_TEX)),
    slick(box(FRAME.wide, LEVEL.hell, 0, FRAME.wide + 2, SKY, ZED, STONE_TEX)),
  ];
  const ends = centre.ends;
  const middle = (s: Stone[]) => s[Math.floor(s.length / 2)];
  const s = Math.hypot(...palette.sun.dir);
  const runs = lanes.flatMap(l => l.gaps.filter(g => gated(g.kind)).map(g => g.kind));
  return {
    ...SERAPH,
    lore: undefined,
    look: `${centre.nave ? 'nave' : 'spine'}:${PALETTES.indexOf(palette)}`,
    tag: `${centre.nave ? 'Nave' : 'Spine'} · ${runs.join(', ')} · ${palette.name}`,
    brushes: [...half, ...half.map(flip), ...line],
    // The racks stand on the perch, as on the hand-made map; no forge islet, so no flak shotgun's.
    // A ranked room (the conquest, the only one drawing a seed) lays none.
    teams: SERAPH.teams.map(({ flak: _, ...t }) => t) as unknown as WorldDef['teams'],
    // Health: the camp, the middle lane's first stone, the low lane's anchor; ammo: the camp, the
    // high lane's first stone, the low lane's middle; cells: the high lane's middle; armour on the
    // middle's floor, the double damage on the high lane's, the super armour on the guard.
    packs: both([[25, LEVEL.perch, 189], top(mid.stones[1]), top(anchor, 2)]),
    ammo: both([[55, LEVEL.perch, 189], top(high.stones[1]), top(middle(low.stones))]),
    cells: both([top(middle(high.stones))]),
    vests: both([], [ends.mid.x, ends.mid.y, MID]),
    furies: [[ends.high.x, ends.high.y, MID]],
    plates: [[ends.low.x + 1.75, ends.low.y, MID]],
    rankPlates: both([top(anchor, -2)]),
    fires: [],
    sun: { dir: palette.sun.dir.map(v => v / s) as Vec3, color: palette.sun.color },
    sky: palette.sky,
    fog: palette.fog,
    routes: routes(lanes, BASE),
    // The terraces' climbs, red's then blue's: the bots' mesh links each, the tests fly them.
    jumps: [
      ...climbs,
      ...climbs.map(({ from: [x, y, z], legs }) => ({
        from: [x, y, ZED - z] as Vec3,
        legs: legs.map(l => mirror(l, ZED)),
      })),
    ],
    remains: {
      // The curtains and the guard drawn on their own (Remains), their boxes walked as they are.
      pieces: [...centre.pieces.filter(p => !guard(p)), ...plain, ...plain.map(flipPiece)],
      curtains: [...curtains, ...curtains.map(flipPiece)],
      guard: centre.pieces.find(guard),
      // From the high floor's two flanks, where nothing hangs over them nor runs under them.
      chains: [-1, 1].map((k): Vec3 => [
        ends.high.x + k * (ends.high.half - 0.5),
        ends.high.y - 1,
        MID,
      ]),
      ring: { at: [ends.high.x, LEVEL.halo + 8, MID], r: 9 },
      bodies,
      tint: palette.tint,
    },
  };
};
