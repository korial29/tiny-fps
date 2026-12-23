// The bunkers' laser machine gun as drawn (issue #963, docs/ASSAULT.md): metres in the gun's frame,
// the pivot (BunkerDef.gun, the slit's inner face, GUN_UP over the floor) at the origin, x to its
// right, y up, the barrels along -z. The casemate's sill is SILL under the pivot, its inner face the
// plane z = 0 (the room at z > 0). The mount (socket and brackets) is bolted there and keeps the
// seat's yaw; the yoke turns with the aim's yaw; the cradle (receiver, barrels, shield, grips) with
// its yaw and pitch.
import type { Vec3 } from '../../mesh';

/** Colours: gunmetal, its dark fittings, the olive armour, the rubber of the grips, worn bright steel. */
export const METAL = [0.25, 0.26, 0.28];
export const DARK = [0.1, 0.1, 0.11];
export const OLIVE = [0.27, 0.3, 0.2];
export const RUBBER = [0.06, 0.06, 0.06];
export const BRIGHT = [0.5, 0.5, 0.52];
/** The emitters' and the vents' glow colour (layer -2, scaled by the heat in gunpost.ts). */
export const EMBER = [1, 0.36, 0.14];

/** The sill's top under the pivot (CASEMATE.sill under GUN.up), and how far the bracket reaches over it. */
export const SILL = -1;

/** The socket the pintle turns in: [radius, length] profile, upward from its foot on the sill. */
export const SOCKET: [number, number][] = [
  [0, 0],
  [0.075, 0],
  [0.075, 0.025],
  [0.052, 0.04],
  [0.05, 0.2],
  [0.064, 0.215],
  [0.064, 0.25],
  [0.05, 0.262],
  [0, 0.262],
];
/**
 * The bracket's two plates, bevelled slabs: one along the sill's top (z from `top[0]` back over the
 * inner edge to `top[1]`), one down the inner face to `wall`; `half` across, `thick`. Four bolt
 * heads on each, `bolt` round, `bolts` apart.
 */
export const BRACKET = {
  top: [-0.3, 0.07],
  wall: -1.33,
  half: 0.14,
  thick: 0.028,
  bolt: 0.017,
  bolts: [0.09, 0.2],
};

/**
 * A nest's tripod in place of the sill and its bracket: the socket's hub `hub` round and `deep` under it, its
 * three legs to pads `reach` out on the ground (GUN_UP under the pivot, sunk `sunk` for a slope), at
 * `turns` radians from ahead, `leg` thick.
 */
export const STAND = {
  hub: 0.07,
  deep: 0.12,
  reach: 0.55,
  sunk: 0.05,
  turns: [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3],
  leg: 0.026,
  pad: 0.06,
};

/** The yoke: a U of rounded section under the trunnions, its cheeks `cheek` apart either side, its bottom `low` under the pivot. */
export const YOKE = { cheek: 0.175, low: -0.2, sec: [0.032, 0.024] as [number, number], pin: 0.03 };

/**
 * The receiver: rounded sections (superellipse `e`) from its back (`back`) to its front (`front`),
 * `half` across and `high` over and under its middle `y`; its top cover crowned `crown`.
 */
export const RECEIVER = {
  back: 0.12,
  front: -0.26,
  half: 0.1,
  // Slim and low, under the eye's view (the user, 2026-12-23): 0.075 and 0.02 before.
  high: 0.065,
  y: 0,
  e: 0.32,
  crown: 0.02,
};

/** The barrels, left and right, from the receiver's front to the muzzle (GUN_MUZZLE ahead). */
export const BARRELS: Vec3[] = [
  [-0.052, 0, 0],
  [0.052, 0, 0],
];
export const BARREL_R = 0.02;
/**
 * Sides round a barrel, its jacket, vents and crown alike, by level of detail: round to the gunner's eye
 * 0.2 m over them (the user, 2026-12-23: "more circular, add polygons").
 */
export const BARREL_SIDES = [10, 16, 24];
export const MUZZLE = 1.1;
/**
 * The cooling jacket over each barrel: its fins from `from` to `to` (ahead of the pivot, along -z),
 * `fins` of them, `outer` round over a core `core`; the vents between them glow with the heat.
 */
export const JACKET = { from: 0.27, to: 0.78, fins: 9, outer: 0.043, core: 0.032, land: 0.4 };
/** The muzzle's crown, ahead of the jacket: [radius, length] from its back. */
export const CROWN: [number, number][] = [
  [0, 0],
  [0.026, 0],
  [0.03, 0.04],
  [0.036, 0.25],
  [0.034, 0.3],
  [0.024, 0.32],
  [0, 0.32],
];
/**
 * The crowns redden with the heat (the user, 2026-12-23: "the end of the barrel that reddens"): from METAL
 * through `dull` at half heat to `full`, over 1 to read as glowing in the casemate's shade; the crown's
 * back takes `back` of what its mouth does.
 */
export const REDDEN = { dull: [0.75, 0.07, 0.03], full: [3.2, 0.5, 0.12], back: 0.35 };
/** The emitter's lens at each muzzle (a disc) and the ring round it, glowing. */
export const EMITTER = { r: 0.02, ring: [0.028, 0.006] as [number, number] };
/** The bands that tie the two barrels: where along -z, how wide. */
export const BANDS = [0.3, 0.8];
export const BAND_W = 0.022;

/**
 * The shield: two cheeks either side of an open middle, the barrels between them (the user,
 * 2026-12-23: from the gun one sees the barrels' ends and a plate at each edge of the screen; a plate
 * with a sight slot and a ring sight before). Both curve round one upright axis `centre` behind the
 * pivot (radius `r`), from `inner` to `outer` radians off the barrels, `thick`, from `low` to `top`;
 * the outer corners cut by `cut` metres (over, under). Bevelled edges.
 */
export const SHIELD = {
  centre: 0.32,
  r: 0.7,
  inner: 0.325,
  outer: 0.85,
  thick: 0.014,
  low: -0.24,
  top: 0.3,
  cut: [0.1, 0.12],
  bevel: 0.012,
};
/**
 * Each cheek's fittings: the rolled rim down its inner edge (`rim` round), the two ribs across its back
 * (their heights, half as high as `rib`) and their bolts through the front, `bolt` radians in from the edges.
 */
export const CHEEK = { rim: 0.011, ribs: [-0.12, 0.17], rib: 0.014, bolt: 0.09 };
/** The right cheek's arms off the cradle's side, under the eye's view; the left's mirrored. */
export const SHIELD_ARMS: [Vec3, Vec3][] = [
  [
    [0.09, 0.0, -0.2],
    [0.25, -0.12, -0.325],
  ],
  [
    [0.09, -0.02, -0.1],
    [0.36, -0.12, -0.265],
  ],
];

/**
 * The spade grips at the back: each from the receiver's back out to its handle, the handle upright
 * from `low` to `high` at x ±`x`, z `z`; `r` round, ribbed. The trigger bar between them, under
 * the thumbs, at `trigger` (y, z).
 */
export const GRIP = { x: 0.19, z: 0.24, low: -0.17, high: -0.05, r: 0.019, ribs: 4 };
export const TRIGGER = { y: -0.055, z: 0.225, r: 0.009 };

/** Where the gunner's hands close: each handle's middle, left then right. */
export const HANDS: Vec3[] = [
  [-GRIP.x, (GRIP.low + GRIP.high) / 2, GRIP.z],
  [GRIP.x, (GRIP.low + GRIP.high) / 2, GRIP.z],
];

/**
 * The own gunner's eye as drawn, in the gun's frame: over the receiver's front, between the cheeks,
 * the grips and the receiver behind and under it, the muzzles 11° under the crosshair (the user,
 * 2026-12-23: a clear view to aim; [0, 0.11, 0.7], behind a slot, before). The cradle's turn carries it (the
 * camera alone: the shots and the simulation keep the eye where it is).
 */
export const EYE_IN: Vec3 = [0, 0.2, -0.1];

/** How bright the vents and emitters glow cold, and how much more at full heat (GunHeat.heat / GUN_HEAT). */
export const VENT_COLD = 0.05;
export const VENT_HOT = 2.2;

/** From this far off the eye the gun is drawn plain (fewer sides, no bolts, ribs, nor fins), metres. */
export const NEAR = 18;
