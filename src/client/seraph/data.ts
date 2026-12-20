// Seraphfall's sculpture in numbers (docs/SERAPH.md): the sizes, profiles, stations and colours
// each family's builder reads, by the file that reads them. The colours every family shares and
// ROUND are constants.ts'; the materials' layers are matter.ts'; where the map's pieces stand is
// shared/seraph's. Metres unless said.
import { MID } from '../../shared/seraph/constants';
import { FRAME, LEVEL, WING } from '../../shared/seraph/frame';
import { ARM, LIMB_FLANK } from '../../shared/seraph/limb';
import { lerp } from '../shape/vec';
import type { Vec3 } from '../mesh';
import type { Pen } from '../drawn/stroke';

// --- camp.ts ---

/** How far the top's relief stands over the box: never under its lowest, never over SKIN. */
export const LOW = 0.035;
export const HIGH = 0.13;
/** The team's tips: red embers, blue frost (layer -2, faint). */
export const CAMP_EMBER = [0.85, 0.26, 0.05];
export const FROST = [0.55, 0.72, 0.95];
export const CAMP_SCORCH = [0.32, 0.1, 0.06];
export const RIME = [0.82, 0.88, 1];

// --- curtain.ts ---

/** How far in the sheet is set from the box's faces, metres. */
export const SET = 0.1;
/** The rolled bar of the frame: its radius, a hair over the box's half-thickness. */
export const BAR = 0.55;
/** A relief link: its length, its width, its bar across the wall and along it, metres. */
export const LINK = [6.6, 4.3, 0.11, 0.26];
/** How far down one link's top stands from the last's: they interlock by the rest of their length. */
export const PITCH = 5.2;

// --- chain.ts ---

/** What Hell's glow under the chains warms: the underside of a bar. */
export const CHAIN_EMBER = [0.78, 0.33, 0.13];
/** Worn bright where one link turns in the next. */
export const CHAIN_WORN = [0.5, 0.47, 0.45];
/** Pixels a radian spans 800 px wide, the harness's and a small window's. */
export const PX = 510;
/** Metres between the deck's studs along its long rims. */
export const STUD = 2;

// --- heart.ts ---

/** The layer that glows: no light, no shade (render/shader.ts). */
export const HEART_GLOW = -2;
/** Muscle a shade paler, and the dark of its groove. */
export const RAW = [0.56, 0.2, 0.17];
export const SCAR = [0.16, 0.04, 0.06];
/** The planes across the spine the ribs that end on the rim stand in (rib.ts ARCHES), and where they end: z off the line and y. */
export const ARCH_ENDS = [50.3, 53.1, 55.9];
export const ARCH_END = [7.3, 9.4];

// --- hell.ts ---

/** Basalt on a walked top (ash on it), on a face, and under an islet (scorched). */
export const HELL_ASH: Vec3 = [0.15, 0.13, 0.125];
export const ROCK: Vec3 = [0.1, 0.085, 0.08];
export const HELL_SCORCH: Vec3 = [0.17, 0.085, 0.06];
/** The corners' round of an islet's top: 0.11 m off the box 0.4 m from a corner, under SKIN. */
export const ISLET_CORNER = 0.8;
/**
 * An islet's rings from its top down: how far in from the box's square (metres) or out round it
 * (the lip's circle, by its share `r`), the height under the top (or the share `u` of the way down
 * the cone to its tip), and how hot. The top's edge is rounded within SKIN; under the ledge a
 * runner's hands take, the rock bulges out to the lip, then hangs as a lobed cone.
 */
export const ISLET_RINGS: { in?: number; under?: number; r?: number; u?: number; heat: number }[] =
  [
    { in: 0.12, under: 0, heat: 0.4 },
    { in: 0, under: 0.12, heat: 0.4 },
    { in: 0, under: 0.45, heat: 0.3 },
    { r: 1.04, under: 0.95, heat: 0.45 },
    { r: 0.98, under: 1.6, heat: 0.55 },
    { r: 0.72, u: 0.3, heat: 0.65 },
    { r: 0.46, u: 0.55, heat: 0.75 },
    { r: 0.22, u: 0.78, heat: 0.88 },
    { r: 0.07, u: 0.93, heat: 0.97 },
    { r: 0, u: 1, heat: 1 },
  ];
/** A step's tread, front to back: metres behind its front edge, metres under its top, and its normal (out of the front, up). */
export const TREAD = [
  [0.02, 0.4, -1, 0],
  [0, 0.09, -0.95, 0.3],
  [0.03, 0.02, -0.5, 0.86],
  [0.1, 0, 0, 1],
];
/** How far the plateau runs on past the walls: toward the tail, toward the head (short of the hand that hangs there), past the wing's edge. */
export const PAST = { tail: 22, head: 5, wide: 18, far: 22 };
/** Points round the plateau's outline, and its cone's rings under the lip: their share of the way to its axis and their height. */
export const CRUST_ROUND = 30;
export const CRUST_UNDER = [
  [0, LEVEL.crust - 0.3],
  [-0.03, LEVEL.crust - 1.6],
  [0.1, LEVEL.crust - 7],
  [0.32, LEVEL.crust - 18],
  [0.6, LEVEL.crust - 32],
  [1, LEVEL.crust - 50],
];

// --- plate.ts ---

/** The rows past each end of the box, as a share of the way out to the outline (the outline is the last's: the others only carry the bend): three where the blade is long enough to bend, two on a short one. */
export const CAPS = [0.3, 0.62, 1];
export const SHORT = [0.55, 1];
/** How long a blade past an end has its three rows, metres. */
export const LONG = 2.5;
/** How far the outline stands off the box at its top and foot, and how far the rim bulges past it. */
export const OFF = 0.35;
export const RIM = 0.36;
/**
 * Over a floor, from PLATE_UNDER under its top (a lip seen as its edge, reach.test.ts) to PLATE_HEAD over it (the
 * head of a runner at the top of a second jump), no blade stands past an end.
 */
export const PLATE_UNDER = 1.3;
export const PLATE_HEAD = 4.2;
export const EDGE_PAD = 1.5;
/** Metres between two stations up a flank over the box: a flute every two. */
export const FLUTE = 1;
/** How deep a flute's groove is sunk into the flank (under SKIN), and how far the normals lean up and down across it. */
export const SINK = 0.09;
export const LEAN = 0.34;
/** Stations over the outline above the box and below it. */
export const PLATE_EDGE = 5;
/** The same below the box's foot, which a runner sees less. */
export const KEEL = 3;
/** How far the blade past an end bends away from the lane: metres at a metre out, growing with the square. */
export const BEND = 0.12;

// --- feather.ts ---

/** The radius the corners of a feather walked on are rounded at, seen from over it. */
export const FEATHER_CORNER = 0.85;
/** Metres a barb's band spans on a feather a runner touches. */
export const BARB = 0.5;

// --- slab.ts ---

/** How far under its top a slab is the box's: the ledge a hand takes. */
export const LEDGE = 0.45;
/** Metres a scallop spans along the rim. */
export const SCALLOP = 2.4;

// --- halo.ts ---

/** The ring's gold seen from under it, where Hell's red would turn it orange: paler, greyer. */
export const HALO_UNDER = [0.62, 0.55, 0.42];
/** The glow of the ring's inner face and of its broken ends: unlit, soft (layer -2). */
export const HALO_GLOW = [0.95, 0.74, 0.4];

// --- underwing.ts ---

/** Across a vane's underside, from its trailing edge (-1) to its leading edge (1): close round the shaft. */
export const ACROSS = [-1, -0.58, -0.18, 0, 0.18, 0.58, 1];
/** Across its top, seen only from the routes over the wing: coarser. */
export const OVER = [-1, -0.4, 0.4, 1];

// --- limb.ts ---

/** Half of a section, from the middle of the top round to the middle of the underside: metres off the middle, metres under the top. */
export const LIMB_HALF = [
  [0, -0.03],
  [0.75, 0],
  [1.12, 0.09],
  [LIMB_FLANK, 0.42],
  [1.28, 1.05],
  [0.8, 1.65],
  [0, 1.9],
];
/** How far past each end it goes on, and how much of its section is left there (shared LIMB_END). */
export const LIMB_CAP = [
  [0.45, 0.93],
  [0.85, 0.7],
  [1.1, 0.35],
  [1.15, 0],
];

// --- index.ts ---

/** Where the seven chains lead: the Gate, the opening of light the sky draws far over the heart. */
export const GATE: Vec3 = [FRAME.chest, 400, MID];
/** The height a chain is drawn up to, metres: it thins into the haze well before the Gate. */
export const RISE = 120;

// --- rib.ts ---

/** The lintel's stations past each end of its box, as a share of LINTEL_HEAD: how wide and how deep the bone is there, as a share of the box's. */
export const NECK = [
  [0.15, 0.9, 0.95],
  [0.35, 0.98, 1.2],
  [0.55, 1.16, 1.5],
  [0.72, 1.22, 1.6],
  [0.85, 1.08, 1.42],
  [0.94, 0.78, 1],
  [1, 0, 0],
];
/** Metres the lintel's bone runs on past each end of its box to the tip of its head: short at the far end, a feather's flank is there. */
export const LINTEL_HEAD = [4.5, 3.8];
/**
 * Metres the first rib's blade runs on past its end toward the second rib (the other blades, 3.2):
 * a run along it goes on under its blade, and a longer one carried a single run to the sternum
 * (the user, 2026-12-11: the first rib's blade shortened so the arcade still asks for the kick).
 */
export const FIRST_RIB_BLADE = 1.2;
/** Bone worn pale where hands and feet go. */
export const RIB_WORN = [0.86, 0.8, 0.68];
/** The planes across the spine the arches stand in (x), and where each ends: z off the centre line and y. */
export const ARCHES: number[][] = [
  [30.5, 5, 10.5],
  [47.2, 4.5, 11.4],
  [50.3, 7.3, 9.4],
  [53.1, 7.3, 9.4],
  [55.9, 7.3, 9.4],
];

// --- sword.ts ---

/** How far past the box each edge of the blade stands, along the guard: the faces across are the box's. */
export const SWORD_EDGE = 1.3;

// --- wing.ts ---

/**
 * Where the arm leaves the body, under its first boxes: the arm before the head hangs from it too.
 * Its ball stays under the arm's top by more than a lip (reach.test.ts): the drop from the arm's
 * root to the basin's rim goes over it.
 */
export const SHOULDER: Vec3 = [62.4, 11, 110.2];
export const HOLD: Vec3 = [30.5, 19.5, WING.root + 7.5];

// --- stair.ts ---

/** A step's outline, front to back: metres behind its front edge, metres under its top, and its normal (out of the front, up). */
export const FACE = [
  [0.03, 0.46, -1, 0],
  [0.03, 0.14, -1, 0],
  [0, 0.08, -0.95, 0.3],
  [0.03, 0.015, -0.55, 0.83],
  [0.1, 0, 0, 1],
];

// --- skull.ts ---

/** How far each face looks up from level, and how far it turns from its wing toward the back (radians). */
export const TILT = (40 * Math.PI) / 180;
export const TURN = (20 * Math.PI) / 180;
/** The embers' glow in the sockets (layer -2): faint, a coal rather than a lamp. */
export const SKULL_EMBER = [0.95, 0.32, 0.07];
/** A hollow's dark. */
export const HOLLOW = [0.16, 0.1, 0.08];

// --- drawn.ts and glsl.ts: strokes on the ruins' stone and the iron ---
//
// The user, 2026-12-19 (Highline's hand-drawn detail, #937, Tranquility's, #941, and Landfall's,
// #942, carried to Seraphfall after a painted-comic reference; its stone and iron are drawn per
// pixel, so the strokes are baked at load into a tile of their own that the stone's and the
// iron's branches of mt() read once, the user agreeing to the shader change and its GPU run): the
// ruins' ashlar (STONY) gets inked joints between its blocks, a few cracks, chipped corners and
// worn carved lines (a drafted margin, a mason's mark); the laid and loose blocks (BLOCKY, still
// bone's material) hairline cracks, chips and worn tool marks, their joints being the gaps between
// them; the iron (IRONY: the chains, the stair, the sword) bright scratches and rust running down. Bone,
// feathers, flesh, horn, gold, basalt and lava stay bare. Colour only: the relief stays. Texels of
// the tile unless said.

/** The ink's tile: texels a side (red: the ashlar's ink, green: the iron's scratches, blue: its rust, alpha: the blocks' weathering). */
export const INK_TILE = 1024;
/** The stone's part of the tile: this many of the ashlar's blocks along it and courses up it (ruins/data.ts ASHLAR), so no wall shows it twice (17.6 m by 16 m). */
export const INK_BLOCKS = 16;
export const INK_COURSES = 32;
/** The iron's part: metres the tile spans (128 texels a metre); the blocks' (alpha), 64 texels a metre. */
export const INK_IRON = 8;
export const INK_BLOCK = 16;
/** A joint: about 3.5 cm wide, swaying by under a texel and a half, its weight dropping, lifting off now and then. */
export const JOINT: Pen = { width: 2.2, weight: 0.45, wobble: 0.7, wave: 26, gap: 0.16 };
/** A drafted margin or a mason's mark, cut faint and worn: thin, lifting often. */
export const CARVED: Pen = { width: 1.2, weight: 0.5, wobble: 0.4, wave: 14, gap: 0.35 };
/** A scratch in the iron: a texel wide (under a centimetre), a little wavy, never lifting. */
export const SCRATCH: Pen = { width: 1.1, weight: 0.4, wobble: 0.3, wave: 10, gap: 0 };
/** Rust's drips down the iron: 3 cm wide, wavy (stroke.ts streak()). */
export const RUST_DRIP: Pen = { width: 3.5, weight: 0, wobble: 0.6, wave: 16, gap: 0 };
/**
 * A block's chances: of a crack (from its bed or its top, up to `crack` texels long), of a chip on
 * each corner, of a drafted margin `margin` texels in from its edges, of a mason's mark.
 */
export const ASHLAR_MARKS = {
  cracks: 0.2,
  crack: 22,
  chips: 0.22,
  margins: 0.18,
  margin: 5,
  marks: 0.03,
};
/**
 * The blocks' weathering a tile (256 square metres, a face's in the world's metres): hairline
 * cracks (each up to `crack` texels), chips knocked out, and the claw chisel's worn tool marks,
 * groups of short parallel strokes.
 */
export const BLOCK_MARKS = { cracks: 300, crack: 48, chips: 360, tools: 260 };
/** A block's crack: bolder than a hairline (4 cm at its root), to show at a few metres in the pixel mode's grain; its kinks are crack()'s. */
export const BLOCK_CRACK: Pen = { width: 2.6, weight: 0.3, wobble: 0, wave: 12, gap: 0 };
/** The iron tile's scratches and rust streaks (each up to RUST_LONG texels down, RUST_ACROSS across). */
export const IRON_MARKS = { scratches: 900, rust: 260 };
export const [RUST_LONG, RUST_ACROSS] = [44, 7];
/**
 * How far the strokes mix toward their ink where they are full: the stone's ink, the blocks', the iron's
 * scratches (toward SCRATCH_LIFT), its rust toward RUST_INK; how much of the surface's own colour (scaled by the shade)
 * the ink takes, so it reads as drawn on what it lies on.
 */
export const DRAWN_INK = { stone: 0.7, block: 0.85, scratch: 0.6, rust: 0.7 };
export const [DRAWN_TINT, DRAWN_SHADE] = [0.3, 0.35];
/**
 * A scratch through the iron's dark and its rust shows the bare metal: its colour times the first,
 * plus the second (brown ink would not show on it).
 */
export const SCRATCH_LIFT = [1.9, 0.07];
/** Rust's colour, linear 0-1: an orange-brown. */
export const RUST_INK = [0.36, 0.16, 0.07];

/** The point of a limb's top at z, along its path. */
export const along2 = (path: Vec3[], z: number): Vec3 => {
  const k = Math.max(
    1,
    path.findIndex(p => p[2] >= z),
  );
  const [a, b] = [path[k - 1], path[k]];
  const t = (z - a[2]) / (b[2] - a[2]);
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), z];
};

/**
 * Where red's three chains to the Gate take the body: the arm past its wrist and past its elbow,
 * each through the great link round it (a runner goes through the link too), and the shoulder
 * blade, on the rib arch on the tail's side of the arcade (out of the routes' lines of sight).
 * Here since the Seraphfall lot (2026-12-20), with along2(): the tactics' dropship keeps clear of
 * them (demo/rts/dropship/seraph.ts) without the wing's meshes.
 */
export const RINGS: Vec3[] = [167, 138].map(z => {
  const [x, top] = along2(ARM, z);
  return [x, top - 2.5, z];
});
