// The flak shotgun's tuned numbers (sizes, timings, colours), read by its builders; where its parts are stays in constants.ts.
import type { Vec3 } from '../../mesh';
/** Seconds it lasts, its radius (metres) for one barrel and for both, its points. */
export const BLAZE = { life: 0.09, r: [0.05, 0.085], points: 11 };
/** Its colours, the edge and the heart: over 1, so that the bloom softens it. */
export const [EDGE, HEART] = [
  [2.6, 1.25, 0.25],
  [6, 5, 3],
];

/** The receiver's crown: a smooth hump between the bosses that runs down and back into the tang over the stock. */
export const CROWN = [
  [0.001, 0.021, 0.0125, 0.081],
  [-0.014, 0.0242, 0.0135, 0.0815],
  [-0.03, 0.0225, 0.013, 0.0803],
  [-0.045, 0.0172, 0.0125, 0.0768],
  [-0.058, 0.012, 0.0115, 0.0735],
  [-0.078, 0.01, 0.0095, 0.07],
  [-0.112, 0.006, 0.005, 0.0655],
];
/** The way the pivot's face runs back: down by 9 degrees. */
export const PIVOT: Vec3 = [0, 0.156, -0.988];

/**
 * How deep the strip is, back and front: 1.2 mm under the rims' faces to 1.6 mm, their thickness,
 * so that it lies in the groove before them as a real clip does and the rims show where it crosses
 * them. It never stands out of the heads: chambered, it lies in the breech face's rim recess, clear
 * of the action's face as the gun shuts over it.
 */
export const CLIP_Z: [number, number] = [-0.0012, -0.0016];
/** Dark blued steel, lit plainly (layer -1): not to catch the eye beside the brass. */
export const DARK = [0.07, 0.075, 0.085];
/**
 * How far the long edges' normals lean toward the faces: lit as if the strip's edges were
 * rounded off, at no cost in vertices.
 */
export const ROUND = 0.6;

/**
 * How each spent shell is thrown, the left then the right: its speed (m/s) up, to the gun's right
 * and back toward the eye; and its spin about the gun's right and about the way ahead (radians a
 * second). They fly up past the right of the view, the right one first (the user's reference video,
 * 2026-12-04).
 */
export const THROWN = [
  { up: 3.7, right: 0.5, back: 1.3, spin: [-9, 3] },
  { up: 4.1, right: 1.6, back: 1.6, spin: [14, -2] },
];
export const CLIP = { up: 1.2, right: -0.6, back: 0.2, spin: [14, 5] };

/** How wide a line is cut, and how far it stands off the steel so that it never flickers into it. */
export const [WIDE, LIFT] = [0.0005, 0.00018];
/** A piece of line longer than this is a quad; a shorter one, a single triangle (see lines()). */
export const LONG = 0.003;

/** The trigger guard's line, in Blender (y, z), from the action back to the stock. */
export const GUARD = [
  [0, 0.0175],
  [-0.02, 0.0165],
  [-0.031, 0.004],
  [-0.043, -0.017],
  [-0.063, -0.027],
  [-0.086, -0.023],
  [-0.103, -0.009],
  [-0.113, 0.004],
  [-0.12, 0.009],
];
export const TRIGGERS = [
  [
    [-0.046, 0.018],
    [-0.049, 0.007],
    [-0.047, -0.002],
    [-0.042, -0.005],
  ],
  [
    [-0.064, 0.018],
    [-0.067, 0.006],
    [-0.065, -0.004],
    [-0.06, -0.007],
  ],
];

/**
 * The point of the gun that goes in the hollow of the shoulder (shouldered()), in its space. Its
 * stock is a stub that ends 7 cm behind the hand, so it is held out before the chest, both hands
 * on it, not shouldered: the point is 24 cm behind the grip, in the air.
 */
export const FLAK_BUTT: Vec3 = [0, -0.05, 0.24];
/**
 * The own left hand's hold on the fore-end in first person (the user, 2026-12-01: it floated
 * beside it). The fore-end, 7 cm wide as drawn (FLAK_SCALE), is narrower than the palm is long:
 * the hand is rolled `roll` radians about the barrels (less than 0: its fingers rise to the right) and
 * leant forward along them (`tilt`, [sin, cos]), nearly on the forearm's line; its grip
 * point `cup` from the fore-end's middle along the palm's normal (toward the palm), `slide` along
 * the fingers, `right` to the gun's right and `back` toward the breech, metres; the fingers closed by `curl` (0 open, 1 a
 * fist) up its right side; and how far the elbow hangs under the line of the fingers (wield()'s
 * `down`).
 */
export const FLAK_CRADLE = {
  roll: -0.1001,
  cup: 0.0047,
  slide: 0.0053,
  right: 0,
  back: 0.0411,
  curl: 0.2891,
  down: 0.2575,
  tilt: [0.1935, 0.9811],
};

/**
 * How much bigger the gun is drawn than the blockout's metres, about the right hand's grip (the
 * model's origin), along model x (across), y (up) and z (along): the user, 2026-12-01, "plus
 * large, plus imposant". The section grows more than the length. The builders work in the
 * blockout's metres; grow() scales what they made, grown() each place exported from them.
 */
export const FLAK_SCALE: Vec3 = [1.4, 1.4, 1.3];

/** The shell's profile from its brass head to its crimped nose ([radius, length], -z forward): as fat as the chambers (CHAMBER_R). */
export const BASE: [number, number][] = [
  [0, 0],
  [0.0156, 0],
];
/** The struck primer in its middle, a hair proud. */
export const PRIMER: [number, number][] = [
  [0, -0.0003],
  [0.0046, -0.0003],
];
export const HEAD: [number, number][] = [
  [0.0156, 0],
  [0.0156, 0.0016],
  [0.0143, 0.002],
  [0.0143, 0.016],
];
export const HULL: [number, number][] = [
  [0.0142, 0.016],
  [0.0139, 0.06],
  [0.008, 0.066],
  [0, 0.066],
];
/** The hull's red plastic and the head's polished brass. */
export const [RED, BRASS] = [
  [0.8, 0.09, 0.05],
  [0.85, 0.6, 0.22],
];

/** How far the barrels tip open to reload, radians: the chambers up out of the action, their mouths to the eye. */
export const FLAK_OPEN = (56 * Math.PI) / 180;
/**
 * The moments of a reload, as shares of it (FLAK_RELOAD). It starts as the last shell is fired, so
 * its first quarter is the shot's recoil; a reload asked for with R spends it on the top lever. Then
 * the barrels drop (`drop`) wide open (`open`), the spent shells are thrown out on the way
 * (`eject`), the left hand is in the pouch (`pouch`), leaves it with two new shells (`taken`), has
 * them behind the chambers (`brought`), pushes them home (`home`), the gun is flicked up (`flick`)
 * and snaps shut (`shut`), and the hand is back on the fore-end (`back`).
 */
export const FLAK_STEPS = {
  drop: 0.225,
  open: 0.295,
  eject: 0.268,
  pouch: 0.32,
  taken: 0.36,
  brought: 0.55,
  home: 0.635,
  flick: 0.705,
  shut: 0.76,
  back: 0.86,
};
/** The same for the hand at the pouch (fetched()): off the fore-end, at the pouch, out of it, at the breech. */
export const FLAK_FETCH: [number, number, number, number] = [
  FLAK_STEPS.drop + 0.015,
  FLAK_STEPS.pouch,
  FLAK_STEPS.taken,
  FLAK_STEPS.brought,
];
/** The reload's sounds, as shares of it: the lever and the break open, the shells pushed home, the snap shut. */
export const FLAK_CUES = [FLAK_STEPS.drop, FLAK_STEPS.home - 0.01, FLAK_STEPS.shut - 0.01];
/** How far the barrels swing back off their stop as they drop open on it (a share of FLAK_OPEN). */
export const BOUNCE = 0.09;

/** The stock's side, in Blender (y, z): its top line from the wrist back to the butt, its bottom line, and the butt pad's two edges. */
export const TOP = [
  [-0.044, 0.079],
  [-0.068, 0.0785],
  [-0.09, 0.0745],
  [-0.115, 0.068],
  [-0.1429, 0.0497],
  [-0.165, 0.0311],
  [-0.1871, 0.0125],
  [-0.203, -0.001],
];
export const BOTTOM = [
  [-0.076, 0.02],
  [-0.1, 0.0185],
  [-0.112, 0.0135],
  [-0.125, 0.007],
  [-0.1334, -0.0039],
  [-0.1511, -0.0187],
  [-0.1688, -0.0335],
  [-0.183, -0.0452],
  [-0.1903, -0.0444],
];
/** The stock's half width, and how square its section is (1 an ellipse): its edges well rounded. */
export const [STOCK_W, STOCK_E] = [0.019, 0.84];
/** How much wider the stock is at its front, where it meets the bosses. */
export const FLARE = 0.011;
/** The radius the butt pad's edge is rounded to, and so how thick the pad stands off the wood. */
export const BUTT_R = 0.007;
/**
 * The steel tongues of the action over the wood's front: on each side of the top a blade that lies
 * on the stock and runs back to a point (the user's reference video, 2026-12-04), rubbed bright at
 * its edge. `TONGUE`: the share of the stock it runs over, the angle of its middle round the section
 * (0 to the right, a quarter turn the top), half its width there at the front, and how far it stands
 * off the wood.
 */
export const TONGUE = { to: 0.26, mid: 1.12, half: 0.2, off: 0.0024 };

export const BORE_R = 0.0142;

/**
 * How far under the fore-end's middle the left hand's hold is, metres: the palm under its walnut,
 * the fingers up its sides short of the barrels (the user, 2026-12-01: they went into them).
 */
export const FORE_CUP = 0.027 * FLAK_SCALE[1];

/** When the chambers smoke, as shares of a reload. */
export const SMOKING = [FLAK_STEPS.eject + 0.01, FLAK_STEPS.brought - 0.08];

/** The bores, near black. */
export const BORE = [0.008, 0.008, 0.01];
