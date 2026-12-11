// Seraphfall's wing, red's (docs/SERAPH.md): the feathers out of the camp, the Quill and the Pinion
// of the Halo route, the Collarbone of the Ribs route. Each is one box a runner touches; a wall
// that is run along is one box, so that its face covers the whole run, and its brushes are raised
// to the vane drawn over it (raise.ts), each from its foot.
import type { Brush } from '../world';
import { brushOf, piece } from './boxes';
import { MID, type Piece } from './constants';
import { KICK, LANE, LEVEL, PERCH, REACH, TORSO } from './frame';
import { raised, WALL_STEPS } from './raise';

const [HX0, HX1] = LANE.halo;
const [RX0, RX1] = LANE.ribs;
const EDGE = PERCH.z[0];

// ---------------------------------------------------------------------------------------------
// Passage 1, the feather steps: two feathers a lane, REACH.jump - 0.2 apart.

/** A feather's length along z, and the gap between two tips: a plain sprint jump. */
export const FEATHER = { long: 6, gap: 4 };
const feather = (x0: number, x1: number, n: number, top: number): Piece => {
  const z1 = EDGE - n * (FEATHER.gap + FEATHER.long) + FEATHER.long;
  return piece('feather', x0, top - 1, z1 - FEATHER.long, x1, top, z1, 'z');
};

/** The Halo's two feathers: the second 2 m lower, under the Quill. */
export const HALO_STEPS = [
  feather(HX0, HX1, 1, LEVEL.perch),
  feather(HX0, HX1, 2, LEVEL.perch - 2),
];
/** The Ribs' two: down 2 m to the second, and 2 m more to the bone. */
export const RIBS_STEPS = [
  feather(RX0, RX1, 1, LEVEL.perch),
  feather(RX0, RX1, 2, LEVEL.perch - 2),
];

// ---------------------------------------------------------------------------------------------
// Passage 3, the Quill: two faces KICK.quill apart, kicked between up to a ledge at LEVEL.high.

/**
 * The Quill's walls stand either side of the lane's middle from the second feather's tip to the
 * ledge: `z` is [far end, near end], `y` their [foot, top]. The foot is under a jumper's knees off
 * the feather, the top over the head of one who grabs the ledge.
 */
export const QUILL = { z: [138, 156], y: [LEVEL.perch - 3, LEVEL.high + 5], thick: 1.5 };
const QM = (HX0 + HX1) / 2;
export const QUILL_WALLS = [-1, 1].map(s => {
  const face = QM + (s * KICK.quill) / 2;
  const [a, b] = [face, face + s * QUILL.thick].sort((p, q) => p - q);
  return piece('feather', a, QUILL.y[0], QUILL.z[0], b, QUILL.y[1], QUILL.z[1], 'z');
});

// ---------------------------------------------------------------------------------------------
// Passage 2, the Pinion: REACH.run metres of nothing from the Quill's ledge to the back, along the
// flank of one feather.

const BACK_EDGE = MID + TORSO.half;
/** The ledge over the Quill, where the Pinion is jumped from: its far end is REACH.run from the back. */
export const PINION = {
  from: BACK_EDGE + REACH.run,
  y: [LEVEL.high - 2, LEVEL.high + 5],
  thick: 1.5,
};
export const QUILL_TOP = piece(
  'feather',
  HX0,
  LEVEL.high - 1,
  PINION.from,
  HX1,
  LEVEL.high,
  QUILL.z[0],
  'z',
);
/** The feather whose flank (its face at x = HX1, looking at the lane) is run along, over the gap and a metre onto the ledge. */
export const PINION_WALL = piece(
  'feather',
  HX1,
  PINION.y[0],
  BACK_EDGE,
  HX1 + PINION.thick,
  PINION.y[1],
  PINION.from + 1,
  'z',
);

// ---------------------------------------------------------------------------------------------
// Passage 4, the Collarbone: a bone at LEVEL.mid, a lintel across it that leaves a slot of
// REACH.slot, and a gap to the shoulder.

/**
 * The bone's [far, near] ends, the lintel's, how far the lintel overhangs the bone either side (no
 * way round it in the air), its top, and the gap to the shoulder.
 */
export const COLLAR = { z: [140, 152], lintel: [142, 145], over: 3, top: LEVEL.mid + 8, gap: 9.5 };
export const BONE_BOX = piece(
  'bone',
  RX0,
  LEVEL.mid - 1,
  COLLAR.z[0],
  RX1,
  LEVEL.mid,
  COLLAR.z[1],
  'z',
);
export const LINTEL = piece(
  'bone',
  RX0 - COLLAR.over,
  LEVEL.mid + REACH.slot,
  COLLAR.lintel[0],
  RX1 + COLLAR.over,
  COLLAR.top,
  COLLAR.lintel[1],
  'x',
);
/** The shoulder: where the gap is landed on and the rib arcade is jumped from. */
export const SHOULDER_Z = [COLLAR.z[0] - COLLAR.gap - 6.5, COLLAR.z[0] - COLLAR.gap];
export const SHOULDER = piece(
  'bone',
  RX0,
  LEVEL.mid - 1,
  SHOULDER_Z[0],
  RX1,
  LEVEL.mid,
  SHOULDER_Z[1],
  'z',
);

/** The wing's pieces, in the order they are written. */
export const WING_PIECES: Piece[] = [
  ...HALO_STEPS,
  ...RIBS_STEPS,
  ...QUILL_WALLS,
  QUILL_TOP,
  PINION_WALL,
  BONE_BOX,
  LINTEL,
  SHOULDER,
];

/** The way across a wall of the Halo's lane from the lane's middle: its blades bend that way. */
const away = (p: Piece) => Math.sign(p.min[0] + p.max[0] - 2 * QM);

export const wing = (): Brush[] =>
  WING_PIECES.flatMap(p =>
    QUILL_WALLS.includes(p)
      ? raised(p, WALL_STEPS.quill, away(p))
      : p === PINION_WALL
        ? raised(p, WALL_STEPS.pinion, away(p))
        : [brushOf(p)],
  );
