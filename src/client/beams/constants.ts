// The tracer's timings, counts, sizes and colours.

/** Seconds a muzzle flash, a splash and a spark last. */
export const FLASH = 0.06;
/** A bunker's gun's flash, times a pistol's size, and its light on what is round it (the user, 2026-12-23: a green flash at each shot; 2026-12-24: more feedback, 1.8 before). */
export const GUN_FLASH = 2.6;
export const GUN_LIGHT: [number, number, number] = [0.3, 1.8, 0.45];
/** The flash's share of that light: at 12 a second, all of it strobed the casemate's ceiling green. */
export const GUN_GLIMMER = 0.12;
export const SPLASH = 0.16;
export const SPARK = 0.22;
/** Seconds a grenade's fireball lasts, and its embers; the embers thrown. */
export const BOOM = 0.45;
/** Seconds the rail gun's ring of lightning lasts. */
export const TESLA = 0.5;
export const EMBER = 0.7;
/**
 * The harpoon bolt's impact (the user, 2026-11-24: a shock, not a blue laser splash): seconds it
 * lasts, the seconds of its white-hot flash, its puffs of dust and their colour, and the sparks of
 * steel it throws.
 */
export const IMPACT = 0.35;
export const IMPACT_FLASH = 0.05;
export const DUST_PUFFS = 9;
export const DUST = [0.5, 0.46, 0.4];
export const STEEL_SPARKS = 16;
/** A flak shard's glow and its white-hot core (radius in metres, colour), drawn small; a pellet's streak is a quarter as wide. */
export const FLAK_GLOW: [number, number[]][] = [
  [0.05, [1.5, 0.45, 0.08]],
  [0.018, [3.4, 2.6, 1.5]],
];
/** The bolt of energy of the ninja's crossbow (the user, 2026-12-31), over its solid model: the halo and the core of its glow (radius in metres, colour), and the most metres of its trail: long, a streak over a third of the way it goes in a frame at 1000 m/s, or it would not be seen on its way. */
export const QUARREL_GLOW: [number, number[]][] = [
  [0.055, [1.7, 0.62, 0.1]],
  [0.02, [3.2, 2, 0.6]],
];
export const QUARREL_TRAIL = 6;
/** Seconds a pellet's streak stays after it burst, fading (the user, 2026-12-01: the double blast's cone seen). */
export const STREAK = 0.18;
/** A flak shard's sparks off a brush it bounces on, and off one it bursts on (the user, 2026-12-01). */
export const RICOCHET_SPARKS = [4, 2];
/** Seconds a drop of blood flies, and its colour (the user, 2026-11-16: blood as the xeno eats). */
export const GORE = 0.6;
export const BLOOD = [0.55, 0.02, 0.015];
/** A xeno's blood, acid: unlit and over 1 in green, so that it glows (survival/acid.ts's pools). */
export const ACID = [0.7, 1.3, 0.1];
export const EMBERS = 40;
/** The fireball's radius at its widest, as a share of NADE_R, its puffs, and its colours from the outside in. */
export const FIRE = 0.35;
export const PUFFS = 6;
export const BLAZE = [
  [1.3, 0.16, 0.02],
  [2.2, 0.62, 0.08],
  [3.2, 2.2, 1],
];
/** Sparks to a burst, and kept at most. */
export const SPARKS = 12;
export const MAX = 16;
/**
 * A pistol's or a laser rifle's burst (the user, 2026-11-28: finer, leaving a mark of molten
 * metal, melt/): its splash's widest radius as a share of the ball's halo [pistol, rifle] (the
 * user, 2026-11-28: the rifle's red ball 40 % of the pistol's; a quarter was a little too fine;
 * 2026-11-29: both half as wide again, they were too small), and its sparks and their speed [pistol, rifle].
 */
export const SPLASH_WIDE = [0.675, 0.675 / 2.5];
export const BURST_SPARKS = [5, 7];
export const BURST_SPEED = [2.2, 2.8];
/** The sparks a pistol's ball throws off a body, over its splash's, and their speed (m/s): the splash stays small, so it hides no foe. */
export const JOLT_SPARKS: [number, number][] = [
  [14, 5],
  [5, 4],
];
/** Seconds a bolt lasts, bolts kept at most, and the sparks of a shock. */
export const BOLT = 0.05;
export const BOLTS = 96;
export const SHOCK_SPARKS = 10;
/** The rail gun's lightning: [halo, core] half widths and colours, and its metres per kink. */
export const ZAP: [number, number[]][] = [
  [0.035, [0.45, 0.3, 1.5]],
  [0.009, [1.6, 1.3, 3]],
];
/** How much thicker it is at the full strength of its hold on a target. */
export const ZAP_GRIP = 2;
/** The metres from the muzzle at which the own bolt is half as thick, as seen by its shooter. */
export const ZAP_FAR = 3;
export const KINK = 0.6;
/** Balls that light what they pass, the nearest first. */
export const LIT = 4;
/**
 * A strike's lasers: seconds they last, how many come down on one player, from how high and how far
 * aside up there with no muzzle, how far round the muzzle, and their [halo, core] half widths and colours.
 */
export const [RAY, RAYS, SKY, SPREAD, BORE] = [1.4, 4, 380, 70, 2.2];
/**
 * The shoulder cannon's shot (the user, 2026-11-23: a laser like the pistol's): a red ball the
 * pistol's size that flies from the muzzle at RIFLE_SPEED (the pistol's old speed, kept when it
 * grew to 1000 m/s, the user 2026-12-10), its trail growing to TRAIL, and bursts
 * where it ends. The host has already dealt its hit; this only shows it.
 */
export const CANNON_TRAIL = 1.2;
/** The thrown disc's trail: times the ball's trail, and its [halo, core] half widths and blues. */
export const DISC_TRAIL = 2.5;
export const DISC_GLOW: [number, number[]][] = [
  [0.09, [0.12, 0.35, 2.2]],
  [0.03, [0.7, 1.4, 3.2]],
];
/** The disc's turns a second, in radians, and its bank into its flight. */
export const DISC_SPIN = 30;
export const DISC_BANK = 0.35;
export const LASER: [number, number[]][] = [
  [0.3, [1.9, 0.22, 0.1]],
  [0.09, [3.6, 1.7, 1.2]],
];

/** The katana's bolts: [halo, core] widths in metres and colours, and the lift of the core. */
export const RIBBONS: [number, number[], number][] = [
  [0.022, [0.4, 0.15, 1.3], 0],
  [0.007, [0.7, 1.7, 2.2], 0.02],
];
/** A ball's halo and core: radius, colour, lift toward the eye; its trail is as wide as each at the head. */
export const BALL: [number, number[], number][] = [
  [0.22, [0.2, 0.45, 1.6], 0],
  [0.08, [2, 2.6, 3.6], 0.04],
];
/** The same in red, for the laser rifle's balls (power 0) and their flash (hot below 0). */
export const RED = [
  [1.6, 0.12, 0.08],
  [2.8, 0.9, 0.6],
];
/** The same in green, for a rover's laser bolts (power BOLT). */
export const GREEN = [
  [0.1, 1.5, 0.22],
  [0.9, 3.2, 1.2],
];
/** The same in yellow, for the Hunter's pistol's balls and their flashes (the user, 2026-11-28). */
export const YELLOW = [
  [1.5, 1.1, 0.08],
  [3.2, 2.8, 0.9],
];
/** The same in orange, for a charged ball, a charged flash and a charging muzzle. */
export const HOT = [
  [1.1, 0.26, 0.04],
  [1.5, 0.42, 0.06],
];
/** Ball's colour `k` of the way (0 to 1) from cyan to orange. */
export const tint = (rgb: number[], i: number, k: number) =>
  rgb.map((c, j) => c + (HOT[i][j] - c) * k);

/**
 * The shoulder cannon's ball striking (the user, 2026-11-29: the shock lights the foe up): the
 * seconds of its flash, its widest radius in metres, and its light's range and strength.
 */
export const FLARE = 0.3;
export const FLARE_R = 1.3;
export const [FLARE_RANGE, FLARE_LIGHT] = [9, 9];
/** The flash's colours, outside in: a cold violet halo, an electric blue, a white core. */
export const FLARE_RGB = [
  [1.2, 0.9, 2.6],
  [2.2, 2.6, 4],
  [6, 6, 6],
];

// What the shots leave on the world (marks/, the user, 2026-12-28).
/** Seconds between two burns of a Tesla gun's bolt on the wall it plays on. */
export const SEAR = 0.12;
/** The soot of a grenade, metres round it; a vehicle's or a missile's times its size. */
export const SOOT_R = 2.2;
/** The shoulder cannon's burn, times a laser rifle's. */
export const CANNON_MARK = 1.6;
