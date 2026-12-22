// The weapon in the own view as numbers (aim.ts holds it): metres in the camera's space (right, up,
// forward), radians and tangents unless said.

/** How much further a sprint swings the held weapon than a run. */
export const SPRINT_SWAY = 0.5;
/** How far the long guns sit nearer the middle (of the pistol's place across) and nearer the eye. */
export const RIFLE = [0.45, 0.14];
/**
 * The flak shotgun in first person (the user, 2026-12-01): its grip this far right, up and out
 * (metres) of the rifle's, so that it reads whole in the lower right, both hands on it.
 */
export const FLAK_HOLD = [-0.017, -0.012, -0.15];
/** What turns its bores along the look (tangents): pointed() works from the pistol's muzzle, not from them. */
export const FLAK_NOSE = [0.015, -0.026];
/**
 * A shot's kick of the flak shotgun held close (the user, 2026-12-01: after a clip they showed):
 * metres it goes back and up and the tangent its nose goes up, a kick's unit each (a double
 * kicks 5.75; it counts up to 5).
 * Held 11 cm from the eye, the rifle's 5 cm a unit took its grip behind the eye.
 */
export const FLAK_RECOIL = { back: 0.018, nose: 0.1, lift: 0.006 };
/** The kicks a held weapon goes back for at most: the flak shotgun's, the others'. */
export const FLAK_KICKS = 5;
export const KICKS = 3;
/** The pistol's and the rail gun's kick back and up its nose, a kick's unit each. */
export const KICK_BACK = 0.05;
export const KICK_NOSE = 0.1;
/**
 * The rocket launcher in first person (the user, 2026-12-04: Unreal Tournament's framing): its grip
 * this far right, up and out (metres) of the rail gun's, so that the gun is large in the lower right,
 * pointing up to the crosshair, the player looking down on its plate and its screen. The grip moved
 * 13 cm up the gun (the user, 2026-12-22): the hand went as far along it, the gun kept its place.
 */
export const ROCKET_HOLD = [0.015, -0.055, 0.005];
/** Its nose turned this much left and up of the crosshair (tangents): more of the drum shows beside the collar. */
export const ROCKET_NOSE = [-0.07, 0.045];
/** A volley's kick, as FLAK_RECOIL; a rocket rammed home pushes the gun ahead and down (metres), and the drum's turn rolls it (radians). */
export const ROCKET_RECOIL = { back: 0.02, nose: 0.045, lift: 0.006 };
export const ROCKET_LOADS = { ahead: 0.007, down: 0.003, roll: 0.022 };
/**
 * A charge past a tap shakes the gun like the rail gun's bolt (the user, 2026-11-09): 1.5 mm at
 * once, 6 mm at the full charge, and kicks it 8 times a second, harder as it grows. The rail gun's
 * bolt kicks it at each pulse of the arc, 7 a second, and shakes it, harder as it heats (1.2 mm
 * cold, 5.2 hot); overheated it trembles 2 mm (the user, 2026-11-08). Each pulse's kick, its rate
 * and how sharp it is.
 */
export const ZAP_KICK = 0.6;
export const ZAP_HZ = 7;
export const CHARGE_KICK = 0.35;
export const CHARGE_HZ = 8;
export const PULSE_SHARP = 6;
export const CHARGE_SHAKE = 0.0015;
export const CHARGE_SHAKE_FULL = 0.0045;
export const ZAP_SHAKE = 0.0012;
export const ZAP_SHAKE_HOT = 0.004;
export const HOT_SHAKE = 0.002;
/** The shake's two rates across and up (radians a second). */
export const SHAKE_X = 53;
export const SHAKE_Y = 61;
/** A swap: the share of it over which the gun tips over, and from which it comes back into aim (the user, 2026-11-09: tipped over from the start, back after the slap). */
export const TIP_IN = 0.12;
export const TIP_OUT = 0.8;
/** How fast the gun's breath fades as the body gets going: fully past a quarter of a run's swing. */
export const STILLED = 4;
/** How far a swap rolls the gun to show its battery or its capsule: the rifle's, the rail gun's, the pistol's. */
export const TIP_RIFLE = -1.1;
export const TIP_RAIL = 0.35;
export const TIP_PISTOL = -1.25;
/** How far the harpoon rolls as it is drawn. */
export const DRAW_ROLL = 0.78;
/** The pistol's place: across (at most, and of the screen's width), up, ahead; how far it sinks being taken. */
export const HOLD_X_MAX = 0.22;
export const HOLD_X = 0.18;
export const HOLD_Y = -0.25;
export const HOLD_Z = 0.4;
export const TAKE_DROP = 0.3;
/** The run's sway of the weapon across and up, metres at a run's swing. */
export const SWAY_X = 0.012;
export const SWAY_Y = 0.018;
/** The rifle further out and higher than the rail gun, its counter in the lower view: right, up, ahead. */
export const RIFLE_OUT = [0.02, 0.045, 0.02];
/** The harpoon being drawn: right and down. */
export const DRAW_OUT = [0.085, -0.045];
/** A swap's tip: in toward the middle (a long gun's, the rail gun's, the pistol's), a long gun's up and ahead, up (the rail gun's, the pistol's). */
export const TIP_IN_RIFLE = 0.1;
export const TIP_IN_RAIL = 0.04;
export const TIP_IN_PISTOL = 0.12;
export const TIP_UP_RIFLE = 0.03;
export const TIP_AHEAD_RIFLE = 0.1;
export const TIP_UP_RAIL = 0.03;
export const TIP_UP_PISTOL = 0.17;
/** The flak shotgun's breath's channels' first (drift()): the roll's, then the place's. */
export const BREATH_ROLL = 9;
export const BREATH_AT = 6;
/**
 * The slap home jolts the gun or the rifle (the user, 2026-11-09: a slight shock): how long after
 * the tap it peaks, over how long, how far up and back (metres) and its nose up.
 */
export const JOLT_AT = 0.02;
export const JOLT_SPAN = 0.04;
export const JOLT_UP = 0.015;
export const JOLT_BACK = 0.01;
export const JOLT_NOSE = 0.06;
/** A swap lifts the pistol's nose. */
export const TIP_NOSE = 0.2;
/**
 * How far a one-handed gun's nose tips down, radians a metre of a slide's raise (overLying()):
 * raised to the eye's height, the pistol's black screen faced the bright horizon and went white
 * (the user, 2026-12-08: the weapon stays in hand, clear of the chest, through a slide). A long
 * gun keeps its line: tipped, its stock came up at the eye.
 */
export const RAISED_NOSE = 2.2;
/**
 * And how far it tips down in a slide, whatever the raise (radians): side-on, the eye low behind
 * the gun, its screen faced the sky and stayed white through the slide (2026-12-08).
 */
export const SLIDE_NOSE = 0.5;
/**
 * Where a one-handed gun goes in a slide, from its usual hold (metres right, up, ahead in the
 * view): down to the lower right by the lead knee, as the reference's right hand (the user,
 * 2026-12-08, a slide).
 */
export const SLIDE_HOLD = [0.02, -0.04, 0.02];
/**
 * The slide's weight over which that tip goes in and out, start and width: in a few frames. Eased
 * with the weight, the screen passed the glare's angle on the way and went white for a fifth of a
 * second on the way out (2026-12-08).
 */
export const NOSE_SNAP = [0.1, 0.05];
/** The disc's hold: how far its fingers tip ahead going to the hip, how far the hand sinks empty, and how long and how far the disc caught back knocks it. */
export const DISC_DIP = 1.4;
export const DISC_EMPTY = 0.035;
export const CAUGHT_FOR = 0.25;
export const CAUGHT_DOWN = 0.03;
export const CAUGHT_BACK = 0.05;
/** The disc's throw: how far its fingers drop under the arc. */
export const THROW_DIP = -0.15;
/** A look at the side of a gun in one hand (idle()): in, up, its nose turned left and its top rolled right. */
export const LOOK_IN = 0.03;
export const LOOK_UP = 0.025;
export const LOOK_NOSE = 0.3;
export const LOOK_ROLL = 0.35;
/** The katana's guard: how far it sinks being drawn. */
export const BLADE_DROP = 0.35;
